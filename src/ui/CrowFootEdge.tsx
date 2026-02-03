import type { EdgeProps } from "reactflow";
import type { CrowFootEdgeData } from "../core/diagram";

export function CrowFootEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  style,
  data,
}: EdgeProps<CrowFootEdgeData>) {
  const midX = sourceX + (targetX - sourceX) * 0.5;
  const midY = sourceY + (targetY - sourceY) * 0.5;
  const pathPoints = [
    { x: sourceX, y: sourceY },
    { x: midX, y: sourceY },
    { x: midX, y: targetY },
    { x: targetX, y: targetY },
  ];
  const edgePath = `M ${pathPoints[0].x} ${pathPoints[0].y} L ${pathPoints[1].x} ${pathPoints[1].y} L ${pathPoints[2].x} ${pathPoints[2].y} L ${pathPoints[3].x} ${pathPoints[3].y}`;

  const stroke =
    typeof style?.stroke === "string" ? style.stroke : "#2b2f33";
  const strokeWidth =
    typeof style?.strokeWidth === "number" ? style.strokeWidth : 1.2;

  const sourceMarker = data?.sourceMarker ?? "many";
  const targetOptional = data?.targetOptional ?? false;

  const sourceDir = directionVector(pathPoints[0], pathPoints[1]);
  const targetDir = directionVector(pathPoints[2], pathPoints[3]);

  return (
    <g>
      <path
        id={id}
        className="react-flow__edge-path"
        d={edgePath}
        style={style}
      />
      {renderSourceMarker({
        point: pathPoints[0],
        dir: sourceDir,
        type: sourceMarker,
        stroke,
        strokeWidth,
      })}
      {renderTargetMarker({
        point: pathPoints[3],
        dir: targetDir,
        optional: targetOptional,
        stroke,
        strokeWidth,
      })}
    </g>
  );
}

type Point = { x: number; y: number };
type Vector = { x: number; y: number };

function directionVector(from: Point, to: Point): Vector {
  const dx = Math.sign(to.x - from.x);
  const dy = Math.sign(to.y - from.y);
  if (dx !== 0) return { x: dx, y: 0 };
  return { x: 0, y: dy || 1 };
}

function renderSourceMarker({
  point,
  dir,
  type,
  stroke,
  strokeWidth,
}: {
  point: Point;
  dir: Vector;
  type: "one" | "many";
  stroke: string;
  strokeWidth: number;
}) {
  if (type === "one") {
    return renderBar(point, dir, stroke, strokeWidth);
  }
  return renderCrowFoot(point, dir, stroke, strokeWidth);
}

function renderTargetMarker({
  point,
  dir,
  optional,
  stroke,
  strokeWidth,
}: {
  point: Point;
  dir: Vector;
  optional: boolean;
  stroke: string;
  strokeWidth: number;
}) {
  const elements = [];
  if (optional) {
    const center = offset(point, scale(negate(dir), 10));
    elements.push(
      <circle
        key="circle"
        cx={center.x}
        cy={center.y}
        r={3}
        stroke={stroke}
        strokeWidth={strokeWidth}
        fill="none"
      />
    );
  }
  elements.push(renderBar(point, dir, stroke, strokeWidth, optional ? 16 : 10));
  return <g>{elements}</g>;
}

function renderBar(
  point: Point,
  dir: Vector,
  stroke: string,
  strokeWidth: number,
  offsetDistance = 10
) {
  const perp = perpendicular(dir);
  const center = offset(point, scale(negate(dir), offsetDistance));
  const half = 6;
  return (
    <line
      key="bar"
      x1={center.x - perp.x * half}
      y1={center.y - perp.y * half}
      x2={center.x + perp.x * half}
      y2={center.y + perp.y * half}
      stroke={stroke}
      strokeWidth={strokeWidth}
    />
  );
}

function renderCrowFoot(
  point: Point,
  dir: Vector,
  stroke: string,
  strokeWidth: number
) {
  const perp = perpendicular(dir);
  const base = offset(point, scale(negate(dir), 6));
  const length = 10;
  const spread = 6;

  const end1 = offset(base, add(scale(negate(dir), length), scale(perp, spread)));
  const end2 = offset(base, add(scale(negate(dir), length), scale(perp, 0)));
  const end3 = offset(base, add(scale(negate(dir), length), scale(perp, -spread)));

  return (
    <g>
      <line
        x1={base.x}
        y1={base.y}
        x2={end1.x}
        y2={end1.y}
        stroke={stroke}
        strokeWidth={strokeWidth}
      />
      <line
        x1={base.x}
        y1={base.y}
        x2={end2.x}
        y2={end2.y}
        stroke={stroke}
        strokeWidth={strokeWidth}
      />
      <line
        x1={base.x}
        y1={base.y}
        x2={end3.x}
        y2={end3.y}
        stroke={stroke}
        strokeWidth={strokeWidth}
      />
    </g>
  );
}

function perpendicular(dir: Vector): Vector {
  return { x: -dir.y, y: dir.x };
}

function negate(dir: Vector): Vector {
  return { x: -dir.x, y: -dir.y };
}

function scale(dir: Vector, value: number): Vector {
  return { x: dir.x * value, y: dir.y * value };
}

function add(a: Vector, b: Vector): Vector {
  return { x: a.x + b.x, y: a.y + b.y };
}

function offset(point: Point, dir: Vector): Point {
  return { x: point.x + dir.x, y: point.y + dir.y };
}
