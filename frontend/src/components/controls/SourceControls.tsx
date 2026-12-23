import SliderControl from "./SliderControl";

const hemispheres = ["Left", "Right", "Both"] as const;
const orientations = ["X", "Y", "Z"] as const;

export type Hemisphere = (typeof hemispheres)[number];
export type Orientation = (typeof orientations)[number];

interface SourceControlsProps {
  hemisphere: Hemisphere;
  onHemisphereChange: (value: Hemisphere) => void;
  orientation: Orientation;
  onOrientationChange: (value: Orientation) => void;
  amplitude: number;
  onAmplitudeChange: (value: number) => void;
}

function SourceControls({
  hemisphere,
  onHemisphereChange,
  orientation,
  onOrientationChange,
  amplitude,
  onAmplitudeChange,
}: SourceControlsProps) {
  return (
    <div className="flex flex-col gap-4">
      {/* Hemisphere selector */}
      <div className="flex items-center justify-between">
        <span className="text-sm text-zinc-300">Hemisphere</span>

        <div className="grid w-44 grid-cols-3 gap-1">
          {hemispheres.map((option) => {
            const isActive = hemisphere === option;

            return (
              <button
                key={option}
                type="button"
                aria-pressed={isActive}
                onClick={() => onHemisphereChange(option)}
                className={`cursor-pointer border-b-2 px-1 py-1 text-center text-sm transition-colors ${
                  isActive
                    ? "border-blue-500 text-blue-500"
                    : "border-transparent text-zinc-400 hover:text-white"
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>
      </div>

      {/* Orientation selector */}
      <div className="flex items-center justify-between">
        <span className="text-sm text-zinc-300">Orientation</span>

        <div className="grid w-44 grid-cols-3 gap-1">
          {orientations.map((option) => {
            const isActive = orientation === option;

            return (
              <button
                key={option}
                type="button"
                aria-pressed={isActive}
                onClick={() => onOrientationChange(option)}
                className={`cursor-pointer border-b-2 px-1 py-1 text-center text-sm transition-colors ${
                  isActive
                    ? "border-blue-500 text-blue-500"
                    : "border-transparent text-zinc-400 hover:text-white"
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>
      </div>

      <SliderControl
        label="Amplitude"
        value={amplitude}
        min={0}
        max={5}
        step={0.1}
        unit="nA·m"
        onChange={onAmplitudeChange}
      />
    </div>
  );
}

export default SourceControls;
