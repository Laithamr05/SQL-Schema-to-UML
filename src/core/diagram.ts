import type { Edge, Node } from "reactflow";
import type { Table } from "./types";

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
  return tables.map((table, index) => {
    const position = layout.positions[index] ?? { x: 0, y: 0 };
    const fkColumns = new Set(
      table.foreignKeys.flatMap((foreignKey) => foreignKey.columns)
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

  for (const table of tables) {
    for (const fk of table.foreignKeys) {
      if (!tableNames.has(fk.refTable)) continue;
      const sourceMarker = fk.unique ? "one" : "many";
      edges.push({
        id: `${table.name}-${fk.refTable}-${fk.columns.join("-")}`,
        source: table.name,
        target: fk.refTable,
        type: "crowfoot",
        data: {
          sourceMarker,
          targetOptional: fk.nullable,
        },
        style: { strokeWidth: 1.2, stroke: "#2b2f33" },
      });
    }
  }

  return edges;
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
