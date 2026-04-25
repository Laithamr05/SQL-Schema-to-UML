import type { Edge, Node } from "reactflow";
import type { ForeignKey, Table } from "./types";

export type TableNodeData = {
  name: string;
  columns: {
    name: string;
    type: string;
    flags: string[];
  }[];
};

export type CrowFootEdgeData = {
  sourceMarker: "one" | "many";
  targetOptional: boolean;
};

export function makeNodes(tables: Table[]): Node<TableNodeData>[] {
  const layout = layoutTables(tables);
  const relationships = collectForeignKeys(tables);
  return tables.map((table, index) => {
    const position = layout.positions[index] ?? { x: 0, y: 0 };
    const fkColumns = new Set(
      (relationships.get(table.name) ?? []).flatMap(
        (foreignKey) => foreignKey.columns
      )
    );
    return {
      id: table.name,
      type: "table",
      position,
      style: { width: layout.nodeWidth },
      data: {
        name: table.name,
        columns: table.columns.map((column) => {
          const flags: string[] = [];
          if (column.primaryKey) flags.push("PK");
          if (fkColumns.has(column.name)) flags.push("FK");
          return { name: column.name, type: column.type, flags };
        }),
      },
    };
  });
}

export function inferEdges(tables: Table[]): Edge<CrowFootEdgeData>[] {
  const edges: Edge<CrowFootEdgeData>[] = [];
  const tableNames = new Set(tables.map((table) => table.name));
  const relationships = collectForeignKeys(tables);
  const layout = layoutTables(tables);
  const centers = new Map(
    tables.map((table, index) => {
      const position = layout.positions[index] ?? { x: 0, y: 0 };
      return [
        table.name,
        {
          x: position.x + layout.nodeWidth / 2,
          y: position.y + estimateNodeHeight(table) / 2,
        },
      ];
    })
  );

  for (const table of tables) {
    for (const fk of relationships.get(table.name) ?? []) {
      if (!tableNames.has(fk.refTable)) continue;
      const sourceMarker = fk.unique ? "one" : "many";
      const handles = chooseHandles(
        centers.get(table.name),
        centers.get(fk.refTable)
      );
      edges.push({
        id: `${table.name}-${fk.refTable}-${fk.columns.join("-")}`,
        source: table.name,
        target: fk.refTable,
        sourceHandle: `source-${handles.source}`,
        targetHandle: `target-${handles.target}`,
        type: "crowfoot",
        data: {
          sourceMarker,
          targetOptional: fk.nullable,
        },
        style: { strokeWidth: 1.6, stroke: "#7b8086" },
      });
    }
  }

  return edges;
}

function collectForeignKeys(tables: Table[]): Map<string, ForeignKey[]> {
  const relationships = new Map<string, ForeignKey[]>();

  for (const table of tables) {
    const explicit = [...table.foreignKeys];
    const explicitColumns = new Set(explicit.flatMap((fk) => fk.columns));
    const inferred: ForeignKey[] = [];

    for (const column of table.columns) {
      if (explicitColumns.has(column.name) || column.primaryKey) continue;
      if (!column.name.toLowerCase().endsWith("_id")) continue;

      const target = findImplicitTarget(column.name, table.name, tables);
      if (!target) continue;

      const refColumns = target.primaryKey.length
        ? target.primaryKey
        : [column.name];
      inferred.push({
        columns: [column.name],
        refTable: target.name,
        refColumns,
        nullable: !column.notNull,
        unique: isUniqueColumn(table, column.name),
      });
    }

    relationships.set(table.name, [...explicit, ...inferred]);
  }

  return relationships;
}

function findImplicitTarget(
  columnName: string,
  sourceTableName: string,
  tables: Table[]
): Table | null {
  const primaryKeyMatches = tables.filter(
    (table) =>
      table.name !== sourceTableName &&
      table.primaryKey.length === 1 &&
      table.primaryKey[0] === columnName
  );
  if (primaryKeyMatches.length === 1) return primaryKeyMatches[0];

  const stem = columnName.slice(0, -3);
  const possibleNames = new Set([
    stem,
    `${stem}s`,
    stem.endsWith("y") ? `${stem.slice(0, -1)}ies` : "",
  ]);

  return (
    tables.find(
      (table) => table.name !== sourceTableName && possibleNames.has(table.name)
    ) ?? null
  );
}

function isUniqueColumn(table: Table, columnName: string): boolean {
  return table.uniqueConstraints.some(
    (constraint) => constraint.length === 1 && constraint[0] === columnName
  );
}

type HandleSide = "left" | "right" | "top" | "bottom";

function chooseHandles(
  sourceCenter: { x: number; y: number } | undefined,
  targetCenter: { x: number; y: number } | undefined
): { source: HandleSide; target: HandleSide } {
  if (!sourceCenter || !targetCenter) {
    return { source: "right", target: "left" };
  }

  const dx = targetCenter.x - sourceCenter.x;
  const dy = targetCenter.y - sourceCenter.y;

  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0
      ? { source: "right", target: "left" }
      : { source: "left", target: "right" };
  }

  return dy >= 0
    ? { source: "bottom", target: "top" }
    : { source: "top", target: "bottom" };
}

function simpleGridLayout(count: number): { x: number; y: number }[] {
  const columns = Math.min(3, Math.max(1, Math.ceil(Math.sqrt(count))));
  const xGap = 320;
  const yGap = 240;
  const positions: { x: number; y: number }[] = [];

  for (let i = 0; i < count; i += 1) {
    const row = Math.floor(i / columns);
    const col = i % columns;
    positions.push({ x: col * xGap, y: row * yGap });
  }

  return positions;
}

function layoutTables(tables: Table[]): {
  positions: { x: number; y: number }[];
  nodeWidth: number;
} {
  const nodeWidth = 280;
  const colGap = 140;
  const rowGap = 140;
  const columns = Math.min(
    6,
    Math.max(1, Math.ceil(Math.sqrt(Math.max(1, tables.length))))
  );
  const positions: { x: number; y: number }[] = [];
  const sizes = tables.map((table) => estimateNodeHeight(table));

  let y = 0;
  for (let row = 0; row * columns < tables.length; row += 1) {
    const start = row * columns;
    const end = Math.min(start + columns, tables.length);
    let rowHeight = 0;
    for (let i = start; i < end; i += 1) {
      rowHeight = Math.max(rowHeight, sizes[i]);
    }

    for (let col = 0; col < columns; col += 1) {
      const index = start + col;
      if (index >= tables.length) break;
      positions[index] = { x: col * (nodeWidth + colGap), y };
    }

    y += rowHeight + rowGap;
  }

  return { positions, nodeWidth };
}

function estimateNodeHeight(table: Table): number {
  const titleHeight = 36;
  const headHeight = 26;
  const rowHeight = 30;
  const padding = 12;
  return titleHeight + headHeight + table.columns.length * rowHeight + padding;
}
