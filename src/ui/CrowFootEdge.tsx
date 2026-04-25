import { Position } from "reactflow";
import type { EdgeProps } from "reactflow";
import type { CrowFootEdgeData } from "../core/diagram";

export function CrowFootEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style,
  data,
}: EdgeProps<CrowFootEdgeData>) {
  const stroke =
    typeof style?.stroke === "string" ? style.stroke : "#7b8086";
  const strokeWidth =
    typeof style?.strokeWidth === "number" ? style.strokeWidth : 1.6;

  const sourceMarker = data?.sourceMarker ?? "many";
  const targetOptional = data?.targetOptional ?? false;
  const sourceDir = positionVector(sourcePosition);
  const targetDir = positionVector(targetPosition);
  const pathPoints = makeOrthogonalPath(
    { x: sourceX, y: sourceY },
    { x: targetX, y: targetY },
    sourceDir,
    targetDir
  );
  const edgePath = pathPoints
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");

  return (
    <g className="crowfoot-edge">
      <path
        id={id}
        className="react-flow__edge-path"
        d={edgePath}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeWidth}
      />
      {renderSourceMarker({
        point: { x: sourceX, y: sourceY },
        dir: sourceDir,
        type: sourceMarker,
        stroke,
        strokeWidth,
      })}
      {renderTargetMarker({
        point: { x: targetX, y: targetY },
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

function positionVector(position?: Position): Vector {
  if (position === Position.Left) return { x: -1, y: 0 };
  if (position === Position.Top) return { x: 0, y: -1 };
  if (position === Position.Bottom) return { x: 0, y: 1 };
  return { x: 1, y: 0 };
}

function makeOrthogonalPath(
  source: Point,
  target: Point,
  sourceDir: Vector,
  targetDir: Vector
): Point[] {
  const lead = 34;
  const sourceLead = offset(source, scale(sourceDir, lead));
  const targetLead = offset(target, scale(targetDir, lead));
  const points = [source, sourceLead];

  if (sourceDir.x !== 0 && targetDir.x !== 0) {
    const midX = sourceLead.x + (targetLead.x - sourceLead.x) * 0.5;
    points.push({ x: midX, y: sourceLead.y }, { x: midX, y: targetLead.y });
  } else if (sourceDir.y !== 0 && targetDir.y !== 0) {
    const midY = sourceLead.y + (targetLead.y - sourceLead.y) * 0.5;
    points.push({ x: sourceLead.x, y: midY }, { x: targetLead.x, y: midY });
  } else {
    points.push({ x: targetLead.x, y: sourceLead.y });
  }

  points.push(targetLead, target);
  return removeDuplicatePoints(points);
}

function removeDuplicatePoints(points: Point[]): Point[] {
  return points.filter((point, index) => {
    const previous = points[index - 1];
    return !previous || previous.x !== point.x || previous.y !== point.y;
  });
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
    return renderBar(point, dir, stroke, strokeWidth, 10);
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
    const center = offset(point, scale(dir, 10));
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
  elements.push(renderBar(point, dir, stroke, strokeWidth, optional ? 18 : 10));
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
  const center = offset(point, scale(dir, offsetDistance));
  const half = 7;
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
  const base = offset(point, scale(dir, 6));
  const length = 13;
  const spread = 7;

  const end1 = offset(base, add(scale(dir, length), scale(perp, spread)));
  const end2 = offset(base, add(scale(dir, length), scale(perp, 0)));
  const end3 = offset(base, add(scale(dir, length), scale(perp, -spread)));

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

function scale(dir: Vector, value: number): Vector {
  return { x: dir.x * value, y: dir.y * value };
}

function add(a: Vector, b: Vector): Vector {
  return { x: a.x + b.x, y: a.y + b.y };
}

function offset(point: Point, dir: Vector): Point {
  return { x: point.x + dir.x, y: point.y + dir.y };
}
