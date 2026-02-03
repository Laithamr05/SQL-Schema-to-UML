import { Column, ForeignKey, Schema, Table } from "./types";

const CONSTRAINT_KEYWORDS = [
  "primary",
  "not",
  "null",
  "unique",
  "references",
  "constraint",
  "check",
  "default",
  "foreign",
];

export function parseSqlToSchema(sql: string): Schema {
  const cleaned = stripComments(sql);
  const statements = splitStatements(cleaned);

  const tables = new Map<string, Table>();
  const pendingAlterConstraints: {
    tableName: string;
    constraint: string;
  }[] = [];

  for (const statement of statements) {
    const trimmed = statement.trim();
    if (!trimmed) continue;

    if (/^create\s+table/i.test(trimmed)) {
      const table = parseCreateTable(trimmed);
      tables.set(table.name, mergeTable(tables.get(table.name), table));
      continue;
    }

    if (/^alter\s+table/i.test(trimmed)) {
      const parsed = parseAlterTable(trimmed);
      if (parsed) {
        pendingAlterConstraints.push(parsed);
      }
    }
  }

  for (const pending of pendingAlterConstraints) {
    const table = tables.get(pending.tableName) ??
      createEmptyTable(pending.tableName);
    applyTableConstraint(table, pending.constraint);
    tables.set(table.name, table);
  }

  const normalizedTables = Array.from(tables.values()).map((table) =>
    normalizeTable(table)
  );

  return { tables: normalizedTables };
}

function stripComments(sql: string): string {
  return sql
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/--.*$/gm, "");
}

function splitStatements(sql: string): string[] {
  const statements: string[] = [];
  let current = "";
  let depth = 0;
  let inSingle = false;
  let inDouble = false;

  for (let i = 0; i < sql.length; i += 1) {
    const char = sql[i];
    const prev = sql[i - 1];

    if (char === "'" && prev !== "\\" && !inDouble) {
      inSingle = !inSingle;
    } else if (char === '"' && prev !== "\\" && !inSingle) {
      inDouble = !inDouble;
    } else if (!inSingle && !inDouble) {
      if (char === "(") depth += 1;
      if (char === ")") depth = Math.max(0, depth - 1);
    }

    if (char === ";" && !inSingle && !inDouble && depth === 0) {
      statements.push(current);
      current = "";
      continue;
    }

    current += char;
  }

  if (current.trim()) statements.push(current);
  return statements;
}

function parseCreateTable(statement: string): Table {
  const nameMatch = statement.match(
    /create\s+table\s+(if\s+not\s+exists\s+)?([^\s(]+)/i
  );
  if (!nameMatch) {
    throw new Error("Unable to find table name.");
  }

  const tableName = normalizeIdentifier(nameMatch[2]);
  const block = extractParenBlock(statement);
  const entries = splitCommaSeparated(block);

  const table = createEmptyTable(tableName);

  for (const entry of entries) {
    const trimmed = entry.trim();
    if (!trimmed) continue;

    const constraintApplied = applyTableConstraint(table, trimmed);
    if (constraintApplied) continue;

    const column = parseColumn(trimmed);
    table.columns.push(column);

    if (column.primaryKey) {
      table.primaryKey.push(column.name);
    }

    if (column.unique) {
      table.uniqueConstraints.push([column.name]);
    }
  }

  return table;
}

function parseAlterTable(statement: string): { tableName: string; constraint: string } | null {
  const nameMatch = statement.match(/alter\s+table\s+([^\s]+)/i);
  if (!nameMatch) return null;
  const tableName = normalizeIdentifier(nameMatch[1]);

  const constraintMatch = statement.match(/add\s+(.*)$/i);
  if (!constraintMatch) return null;

  return { tableName, constraint: constraintMatch[1].trim() };
}

function applyTableConstraint(table: Table, entry: string): boolean {
  let working = entry.trim();
  let constraintName: string | undefined;

  if (/^constraint\s+/i.test(working)) {
    const parts = working.split(/\s+/);
    constraintName = normalizeIdentifier(parts[1]);
    working = working.replace(/^constraint\s+[^\s]+\s+/i, "");
  }

  if (/^primary\s+key/i.test(working)) {
    const columns = extractColumnList(working);
    if (columns.length) {
      table.primaryKey = columns;
      table.uniqueConstraints.push(columns);
      return true;
    }
  }

  if (/^unique/i.test(working)) {
    const columns = extractColumnList(working);
    if (columns.length) {
      table.uniqueConstraints.push(columns);
      return true;
    }
  }

  if (/^foreign\s+key/i.test(working)) {
    const foreignKey = parseForeignKeyConstraint(working);
    if (foreignKey) {
      foreignKey.name = constraintName;
      table.foreignKeys.push(foreignKey);
      return true;
    }
  }

  return false;
}

function parseColumn(entry: string): Column {
  const nameMatch = entry.match(/^([^\s]+)/);
  if (!nameMatch) {
    throw new Error(`Unable to parse column from: ${entry}`);
  }

  const name = normalizeIdentifier(nameMatch[1]);
  const rest = entry.slice(nameMatch[0].length).trim();
  const constraintIndex = findConstraintIndex(rest);
  const type = (constraintIndex === -1 ? rest : rest.slice(0, constraintIndex))
    .trim() || "UNKNOWN";

  const notNull = /not\s+null/i.test(rest) || /primary\s+key/i.test(rest);
  const primaryKey = /primary\s+key/i.test(rest);
  const unique = /\bunique\b/i.test(rest);

  const referencesMatch = rest.match(
    /references\s+([^\s(]+)\s*\(([^)]+)\)/i
  );

  const references = referencesMatch
    ? {
        table: normalizeIdentifier(referencesMatch[1]),
        columns: splitIdentifiers(referencesMatch[2]),
      }
    : undefined;

  return {
    name,
    type,
    notNull,
    primaryKey,
    unique,
    references,
  };
}

function parseForeignKeyConstraint(entry: string): ForeignKey | null {
  const match = entry.match(
    /foreign\s+key\s*\(([^)]+)\)\s*references\s+([^\s(]+)\s*\(([^)]+)\)/i
  );
  if (!match) return null;

  return {
    columns: splitIdentifiers(match[1]),
    refTable: normalizeIdentifier(match[2]),
    refColumns: splitIdentifiers(match[3]),
    nullable: true,
    unique: false,
  };
}

function normalizeTable(table: Table): Table {
  const columnLookup = new Map<string, Column>();
  for (const column of table.columns) {
    columnLookup.set(column.name, column);
  }

  for (const column of table.columns) {
    if (column.references) {
      table.foreignKeys.push({
        columns: [column.name],
        refTable: column.references.table,
        refColumns: column.references.columns,
        nullable: !column.notNull,
        unique: false,
      });
    }
  }

  if (table.primaryKey.length) {
    const already = table.uniqueConstraints.some((constraint) =>
      sameColumnSet(constraint, table.primaryKey)
    );
    if (!already) {
      table.uniqueConstraints.push(table.primaryKey);
    }
  }

  for (const fk of table.foreignKeys) {
    fk.nullable = fk.columns.some((columnName) => {
      const column = columnLookup.get(columnName);
      return column ? !column.notNull : true;
    });
    fk.unique = table.uniqueConstraints.some((constraint) =>
      sameColumnSet(constraint, fk.columns)
    );
  }

  return table;
}

function mergeTable(existing: Table | undefined, incoming: Table): Table {
  if (!existing) return incoming;

  return {
    name: existing.name,
    columns: [...existing.columns, ...incoming.columns],
    primaryKey: incoming.primaryKey.length ? incoming.primaryKey : existing.primaryKey,
    uniqueConstraints: [...existing.uniqueConstraints, ...incoming.uniqueConstraints],
    foreignKeys: [...existing.foreignKeys, ...incoming.foreignKeys],
  };
}

function createEmptyTable(name: string): Table {
  return {
    name,
    columns: [],
    primaryKey: [],
    uniqueConstraints: [],
    foreignKeys: [],
  };
}

function extractParenBlock(statement: string): string {
  const start = statement.indexOf("(");
  if (start === -1) return "";

  let depth = 0;
  for (let i = start; i < statement.length; i += 1) {
    const char = statement[i];
    if (char === "(") depth += 1;
    if (char === ")") depth -= 1;
    if (depth === 0) {
      return statement.slice(start + 1, i);
    }
  }

  return statement.slice(start + 1);
}

function splitCommaSeparated(block: string): string[] {
  const parts: string[] = [];
  let current = "";
  let depth = 0;
  let inSingle = false;
  let inDouble = false;

  for (let i = 0; i < block.length; i += 1) {
    const char = block[i];
    const prev = block[i - 1];

    if (char === "'" && prev !== "\\" && !inDouble) {
      inSingle = !inSingle;
    } else if (char === '"' && prev !== "\\" && !inSingle) {
      inDouble = !inDouble;
    } else if (!inSingle && !inDouble) {
      if (char === "(") depth += 1;
      if (char === ")") depth = Math.max(0, depth - 1);
    }

    if (char === "," && !inSingle && !inDouble && depth === 0) {
      parts.push(current);
      current = "";
      continue;
    }

    current += char;
  }

  if (current.trim()) parts.push(current);
  return parts;
}

function extractColumnList(entry: string): string[] {
  const match = entry.match(/\(([^)]+)\)/);
  if (!match) return [];
  return splitIdentifiers(match[1]);
}

function splitIdentifiers(list: string): string[] {
  return list
    .split(",")
    .map((part) => normalizeIdentifier(part.trim()))
    .filter(Boolean);
}

function normalizeIdentifier(raw: string): string {
  const trimmed = raw.trim();
  const withoutQuotes = trimmed.replace(/^[`\"']|[`\"']$/g, "");
  if (withoutQuotes.includes(".")) {
    const parts = withoutQuotes.split(".");
    return parts[parts.length - 1];
  }
  return withoutQuotes;
}

function findConstraintIndex(rest: string): number {
  let minIndex = -1;
  for (const keyword of CONSTRAINT_KEYWORDS) {
    const index = rest.toLowerCase().indexOf(keyword);
    if (index !== -1 && (minIndex === -1 || index < minIndex)) {
      minIndex = index;
    }
  }
  return minIndex;
}

function sameColumnSet(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const sortedA = [...a].sort();
  const sortedB = [...b].sort();
  return sortedA.every((value, index) => value === sortedB[index]);
}
