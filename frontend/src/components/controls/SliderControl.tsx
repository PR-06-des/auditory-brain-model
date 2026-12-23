interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (value: number) => void;
}

function SliderControl({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}: SliderControlProps) {
  return (
    <label className="flex items-center justify-between">
      <span className="text-sm text-zinc-300">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(e.currentTarget.valueAsNumber)}
        className="w-24 cursor-pointer accent-blue-500"
      />
      <span className="w-16 text-right text-xs tabular-nums text-zinc-300">
        {value.toFixed(step === 0.1 ? 1 : 0)} {unit}
      </span>
    </label>
  );
}

export default SliderControl;
