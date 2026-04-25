import { Handle, Position } from "reactflow";
import type { TableNodeData } from "../core/diagram";

const handlePositions = [
  { id: "left", position: Position.Left },
  { id: "right", position: Position.Right },
  { id: "top", position: Position.Top },
  { id: "bottom", position: Position.Bottom },
];

export function TableNode({ data }: { data: TableNodeData }) {
  return (
    <div className="table-node">
      {handlePositions.map((handle) => (
        <Handle
          key={`target-${handle.id}`}
          id={`target-${handle.id}`}
          type="target"
          position={handle.position}
          className="table-node__handle"
        />
      ))}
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
      {handlePositions.map((handle) => (
        <Handle
          key={`source-${handle.id}`}
          id={`source-${handle.id}`}
          type="source"
          position={handle.position}
          className="table-node__handle"
        />
      ))}
    </div>
  );
}
