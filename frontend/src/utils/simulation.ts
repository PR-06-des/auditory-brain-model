import type {
  Hemisphere,
  Orientation,
} from "../components/controls/SourceControls";
import type { TimingParameters } from "../components/controls/TimingControls";
import { channels, calculateScalpPotentials } from "./eeg.ts";
import { times, generateWaveform } from "./waveform.ts";

export interface Source {
  orientation: Orientation;
  amplitude: number;
  timing: TimingParameters;
}
export interface Experiment {
  hemisphere: Hemisphere;
  left: Source;
  right: Source;
  linked: boolean;
  noise: boolean;
  snr: number;
  seed: number;
}
const source: Source = {
  orientation: "Y",
  amplitude: 1,
  timing: { onset: 0, peak: 100, width: 15 },
};
export const defaults: Experiment = {
  hemisphere: "Both",
  left: source,
  right: source,
  linked: true,
  noise: false,
  snr: 20,
  seed: 1,
};

// Repeatable Gaussian samples. Scale by measured RMS over all sensors and times.
function addNoise(traces: number[][], snr: number, seed: number) {
  let state = seed >>> 0;
  function uniform() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return (state + 0.5) / 4294967296;
  }
  let power = 0,
    noisePower = 0;
  const draws = traces.map((row) =>
    row.map((value) => {
      const z =
        Math.sqrt(-2 * Math.log(uniform())) * Math.cos(2 * Math.PI * uniform());
      power += value * value;
      noisePower += z * z;
      return z;
    }),
  );
  const scale = Math.sqrt(power / noisePower) * 10 ** (-snr / 20);
  traces.forEach((row, c) =>
    row.forEach((v, t) => {
      row[t] = v + draws[c][t] * scale;
    }),
  );
}

export function simulate(config: Experiment) {
  const { left, right, hemisphere } = config;
  function response(s: Source, side: "Left" | "Right") {
    const active = hemisphere === "Both" || hemisphere === side;
    const moments = generateWaveform(s.timing).map((v) =>
      active ? v * s.amplitude : 0,
    );
    const gains = calculateScalpPotentials(1, s.orientation, side);
    return { moments, gains };
  }
  const l = response(left, "Left"),
    r = response(right, "Right");
  const traces = channels.map((_, c) =>
    times.map((_, t) => l.gains[c] * l.moments[t] + r.gains[c] * r.moments[t]),
  );
  if (config.noise) addNoise(traces, config.snr, config.seed);
  const onsets = [
    ...(hemisphere !== "Right" ? [left.timing.onset] : []),
    ...(hemisphere !== "Left" ? [right.timing.onset] : []),
  ];
  return {
    traces,
    left: l.moments,
    right: r.moments,
    onsets: [...new Set(onsets)],
  };
}

export function toCSV(traces: number[][]) {
  return [
    ["time_ms", ...channels.map((name) => name + "_uV")].join(","),
    ...times.map((t, i) => [t, ...traces.map((row) => row[i])].join(",")),
  ].join("\r\n");
}
