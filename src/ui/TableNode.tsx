import { Handle, Position } from "reactflow";
import type { TableNodeData } from "../core/diagram";

export function TableNode({ data }: { data: TableNodeData }) {
  return (
    <div className="table-node">
      <Handle type="target" position={Position.Left} />
      <div className="table-node__title">{data.name}</div>
      <div className="table-node__head">
        <span>Key</span>
        <span>Column</span>
        <span>Type</span>
      </div>
      <div className="table-node__columns">
        {data.columns.map((column) => (
          <div key={column.name} className="table-node__row">
            <span className="table-node__key">
              {column.flags.includes("PK") && column.flags.includes("FK")
                ? "PK/FK"
                : column.flags.includes("PK")
                  ? "PK"
                  : column.flags.includes("FK")
                    ? "FK"
                    : ""}
            </span>
            <span className="table-node__name">{column.name}</span>
            <span className="table-node__type">{column.type}</span>
          </div>
        ))}
      </div>
      <Handle type="source" position={Position.Right} />
    </div>
  );
}
