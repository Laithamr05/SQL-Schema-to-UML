import { useReactFlow } from "reactflow";

type DiagramControlsProps = {
  locked: boolean;
  isFullscreen: boolean;
  zoom: number;
  onToggleLock: () => void;
  onToggleFullscreen: () => void;
};

export function DiagramControls({
  locked,
  isFullscreen,
  zoom,
  onToggleLock,
  onToggleFullscreen,
}: DiagramControlsProps) {
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const zoomStep = 0.12;

  return (
    <div className="diagram-controls">
      <button
        type="button"
        className="diagram-controls__btn"
        onClick={() => zoomIn({ duration: 150, zoomStep })}
        title="Zoom in"
        aria-label="Zoom in"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 5v14M5 12h14"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      </button>
      <button
        type="button"
        className="diagram-controls__btn"
        onClick={() => zoomOut({ duration: 150, zoomStep })}
        title="Zoom out"
        aria-label="Zoom out"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M5 12h14"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      </button>
      <button
        type="button"
        className="diagram-controls__btn"
        onClick={() => fitView({ duration: 200, padding: 0.2 })}
        title="Fit view"
        aria-label="Fit view"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect
            x="4"
            y="4"
            width="16"
            height="16"
            rx="2"
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
          />
          <path
            d="M12 8v8M8 12h8"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      </button>
      <button
        type="button"
        className={`diagram-controls__btn${locked ? " is-active" : ""}`}
        onClick={onToggleLock}
        title={locked ? "Unlock canvas" : "Lock canvas"}
        aria-label={locked ? "Unlock canvas" : "Lock canvas"}
      >
        {locked ? (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect
              x="4"
              y="11"
              width="16"
              height="9"
              rx="2"
              stroke="currentColor"
              strokeWidth="2"
              fill="none"
            />
            <path
              d="M7 11V8a5 5 0 0 1 10 0v3"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect
              x="4"
              y="11"
              width="16"
              height="9"
              rx="2"
              stroke="currentColor"
              strokeWidth="2"
              fill="none"
            />
            <path
              d="M9 11V8a4 4 0 0 1 8 0"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
        )}
      </button>
      <button
        type="button"
        className={`diagram-controls__btn${isFullscreen ? " is-active" : ""}`}
        onClick={onToggleFullscreen}
        title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
        aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
      >
        {isFullscreen ? (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
        )}
      </button>
    </div>
  );
}
