import SliderControl from "./SliderControl";

export interface TimingParameters {
  onset: number;
  /** Delay from stimulus onset to the positive peak, in milliseconds. */
  peak: number;
  width: number;
}

export interface TimingControlsProps {
  timing: TimingParameters;
  onTimingChange: (value: TimingParameters) => void;
}

function TimingControls({ timing, onTimingChange }: TimingControlsProps) {
  return (
    <div className="flex flex-col gap-4">
      <SliderControl
        label="Onset"
        value={timing.onset}
        min={0}
        max={100}
        step={1}
        unit="ms"
        onChange={(value) => onTimingChange({ ...timing, onset: value })}
      />
      <SliderControl
        label="Peak"
        value={timing.peak}
        min={50}
        max={200}
        step={1}
        unit="ms"
        onChange={(value) => onTimingChange({ ...timing, peak: value })}
      />
      <SliderControl
        label="Width"
        value={timing.width}
        min={5}
        max={50}
        step={1}
        unit="ms"
        onChange={(value) => onTimingChange({ ...timing, width: value })}
      />
    </div>
  );
}

export default TimingControls;
