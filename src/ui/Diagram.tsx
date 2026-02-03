import { useEffect, useRef, useState } from "react";
import ReactFlow, { MiniMap, useReactFlow } from "reactflow";
import "reactflow/dist/style.css";
import type { Edge, Node } from "reactflow";
import { TableNode } from "./TableNode";
import type { TableNodeData } from "../core/diagram";
import { CrowFootEdge } from "./CrowFootEdge";
import { DiagramControls } from "./DiagramControls";

const nodeTypes = { table: TableNode };
const edgeTypes = { crowfoot: CrowFootEdge };

type DiagramProps = {
  nodes: Node<TableNodeData>[];
  edges: Edge[];
};

export function Diagram({ nodes, edges }: DiagramProps) {
  const [locked, setLocked] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleFullscreen = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFullscreen);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreen);
    };
  }, []);

  const toggleFullscreen = async () => {
    const element = containerRef.current;
    if (!element) return;

    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }

    if (element.requestFullscreen) {
      await element.requestFullscreen();
    }
  };

  if (nodes.length === 0) {
    return (
      <div className="empty">
        <h3>No tables yet</h3>
        <p>Paste or type SQL DDL to generate a diagram.</p>
      </div>
    );
  }

  return (
    <div
      ref={(node) => {
        containerRef.current = node;
        setContainer(node);
      }}
      className="diagram-shell"
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        minZoom={0.2}
        maxZoom={2}
        defaultZoom={1}
        defaultViewport={{ x: 0, y: 0, zoom: 1 }}
        onMove={(_, view) => setZoom(view.zoom)}
        zoomOnScroll={false}
        zoomOnPinch={false}
        zoomOnDoubleClick={!locked}
        nodesDraggable={!locked}
        nodesConnectable={false}
        elementsSelectable={!locked}
        panOnDrag={!locked}
        panOnScroll={!locked}
        selectionOnDrag={!locked}
      >
        <MiniMap pannable zoomable />
        <WheelZoomHandler
          container={container}
          enabled={!locked}
          zoom={zoom}
          minZoom={0.2}
          maxZoom={2}
        />
        <DiagramControls
          locked={locked}
          isFullscreen={isFullscreen}
          zoom={zoom}
          onToggleLock={() => setLocked((value) => !value)}
          onToggleFullscreen={toggleFullscreen}
        />
      </ReactFlow>
    </div>
  );
}

type WheelZoomHandlerProps = {
  container: HTMLDivElement | null;
  enabled: boolean;
  zoom: number;
  minZoom: number;
  maxZoom: number;
};

function WheelZoomHandler({
  container,
  enabled,
  zoom,
  minZoom,
  maxZoom,
}: WheelZoomHandlerProps) {
  const { zoomTo } = useReactFlow();
  const zoomRef = useRef(zoom);

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  useEffect(() => {
    if (!container || !enabled) return;

    let raf = 0;
    let pendingDelta = 0;

    const handler = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      pendingDelta += event.deltaY;

      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        const direction = Math.sign(pendingDelta);
        const magnitude = Math.min(1, Math.abs(pendingDelta) / 200);
        const step = 0.04 + magnitude * 0.04;
        const nextZoom = clamp(
          zoomRef.current - direction * step,
          minZoom,
          maxZoom
        );
        zoomRef.current = nextZoom;
        zoomTo(nextZoom, { duration: 0 });
        pendingDelta = 0;
        raf = 0;
      });
    };

    container.addEventListener("wheel", handler, { passive: false });
    return () => {
      container.removeEventListener("wheel", handler);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [container, enabled, minZoom, maxZoom, zoomTo]);

  return null;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
