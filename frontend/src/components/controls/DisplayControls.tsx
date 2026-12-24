import { Fragment } from "react";

const displayModes = ["Solid", "Wireframe", "X-Ray"] as const;

export type DisplayMode = (typeof displayModes)[number];

const toggles = [
  { label: "Scalp", key: "showScalp" },
  { label: "Scalp heatmap", key: "heatmap" },
  { label: "Voltage colours", key: "voltageColors" },
  { label: "3D electrodes", key: "showElectrodes" },
  { label: "Hover labels", key: "showElectrodeLabels" },
  { label: "Bounds", key: "showBounds" },
  { label: "Axis Gizmo", key: "showGizmo" },
] as const;

export interface DisplaySettings {
  mode: DisplayMode;
  heatmap: boolean;
  voltageColors: boolean;
  clip: "Off" | "Coronal" | "Sagittal" | "Axial";
  offset: number;
  flip: boolean;
  opacity: number;
  showScalp: boolean;
  scalpOpacity: number;
  showElectrodes: boolean;
  showElectrodeLabels: boolean;
  showBounds: boolean;
  showGizmo: boolean;
}

interface DisplayControlsProps {
  display: DisplaySettings;
  onDisplayChange: (value: DisplaySettings) => void;
}

interface OpacitySliderProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
}

function OpacitySlider({ label, value, onChange }: OpacitySliderProps) {
  const percent = Math.round(value * 100);

  return (
    <label className="flex items-center gap-3 text-sm text-zinc-300">
      <span>{label}</span>
      <input
        type="range"
        aria-label={label}
        min={0}
        max={100}
        step={1}
        value={percent}
        onChange={(event) => onChange(event.target.valueAsNumber / 100)}
        className="h-1 min-w-0 flex-1 cursor-pointer accent-blue-500"
      />
      <span className="w-10 text-right text-xs tabular-nums">{percent}%</span>
    </label>
  );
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

      <OpacitySlider
        label="Brain opacity"
        value={display.opacity}
        onChange={(opacity) => onDisplayChange({ ...display, opacity })}
      />

      {toggles.map(({ label, key }) => (
        <Fragment key={key}>
          <div className="flex items-center justify-between">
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
                  ...(key === "heatmap" && !display.heatmap
                    ? { showScalp: true }
                    : {}),
                  ...(key === "showScalp" && display.showScalp
                    ? { heatmap: false }
                    : {}),
                  ...(key === "showElectrodes" && display.showElectrodes
                    ? { voltageColors: false }
                    : {}),
                  ...(key === "voltageColors" && !display.voltageColors
                    ? { showElectrodes: true }
                    : {}),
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
          {key === "showScalp" && display.showScalp && (
            <OpacitySlider
              label="Scalp opacity"
              value={display.scalpOpacity}
              onChange={(scalpOpacity) =>
                onDisplayChange({ ...display, scalpOpacity })
              }
            />
          )}
        </Fragment>
      ))}
      <label className="flex justify-between text-sm">
        Clip anatomy
        <select
          className="rounded bg-zinc-800 px-2"
          value={display.clip}
          onChange={(e) =>
            onDisplayChange({
              ...display,
              clip: e.target.value as DisplaySettings["clip"],
              offset: e.target.value === "Axial" ? 50 : 0,
            })
          }
        >
          {["Off", "Sagittal", "Coronal", "Axial"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
      {display.clip !== "Off" && (
        <>
          <label className="flex items-center justify-between gap-2 text-xs">
            Offset
            <input
              className="min-w-0 flex-1 accent-blue-500"
              type="range"
              min={-120}
              max={150}
              value={display.offset}
              onChange={(e) =>
                onDisplayChange({ ...display, offset: e.target.valueAsNumber })
              }
            />
            {display.offset} mm
          </label>
          <label className="flex justify-between text-sm">
            Flip cut
            <input
              type="checkbox"
              className="accent-blue-500"
              checked={display.flip}
              onChange={() =>
                onDisplayChange({ ...display, flip: !display.flip })
              }
            />
          </label>
        </>
      )}
    </div>
  );
}

export default DisplayControls;
