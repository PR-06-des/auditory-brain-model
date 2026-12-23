const displayModes = ["Solid", "Wireframe", "X-Ray"] as const;

export type DisplayMode = (typeof displayModes)[number];

const toggles = [
  { label: "Bounds", key: "showBounds" },
  { label: "Axis Gizmo", key: "showGizmo" },
] as const;

export interface DisplaySettings {
  mode: DisplayMode;
  opacity: number;
  showBounds: boolean;
  showGizmo: boolean;
}

interface DisplayControlsProps {
  display: DisplaySettings;
  onDisplayChange: (value: DisplaySettings) => void;
}

function DisplayControls({ display, onDisplayChange }: DisplayControlsProps) {
  return (
    <div className="flex flex-col gap-4">
      {/* Display mode selector */}
      <div className="flex items-center justify-between">
        <span className="text-sm text-zinc-300">Surface</span>

        <div className="flex gap-1">
          {displayModes.map((mode) => {
            const isActive = display.mode === mode;

            return (
              <button
                key={mode}
                type="button"
                aria-pressed={isActive}
                onClick={() => onDisplayChange({ ...display, mode })}
                className={`cursor-pointer border-b-2 px-2 py-1 text-sm transition-colors ${
                  isActive
                    ? "border-blue-500 text-blue-500"
                    : "border-transparent text-zinc-400 hover:text-white"
                }`}
              >
                {mode}
              </button>
            );
          })}
        </div>
      </div>

      {/* Opacity slider */}
      <div className="flex items-center justify-between gap-4">
        <span className="text-sm text-zinc-300">Opacity</span>

        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={Math.round(display.opacity * 100)}
          onChange={(event) =>
            onDisplayChange({
              ...display,
              opacity: Number(event.target.value) / 100,
            })
          }
          className="h-1 flex-1 cursor-pointer accent-blue-500"
        />

        <span className="w-12 text-right text-xs text-zinc-300">
          {Math.round(display.opacity * 100)}%
        </span>
      </div>

      {toggles.map(({ label, key }) => (
        <div key={key} className="flex items-center justify-between">
          <span className="text-sm text-zinc-300">{label}</span>

          <button
            type="button"
            role="switch"
            aria-label={label}
            aria-checked={display[key]}
            onClick={() =>
              onDisplayChange({
                ...display,
                [key]: !display[key],
              })
            }
            className={`relative h-5 w-9 cursor-pointer rounded-full transition-colors ${
              display[key] ? "bg-blue-500" : "bg-zinc-600"
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white transition-transform ${
                display[key] ? "translate-x-4" : "translate-x-0"
              }`}
            />
          </button>
        </div>
      ))}
    </div>
  );
}

export default DisplayControls;
