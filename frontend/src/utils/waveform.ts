import type { TimingParameters } from "../components/controls/TimingControls";

// Generate time axis
export const times = Array.from({ length: 401 }, (_, index) => index - 100);

// Gaussian pulse
export function gaussian(time: number, center: number, width: number): number {
  return Math.exp(-0.5 * ((time - center) / width) ** 2);
}

// Generate normalized auditory response
export function generateWaveform(timing: TimingParameters): number[] {
  const { onset, peak, width } = timing;

  const waveform = times.map((time) => {
    if (time < onset) return 0;

    const positive = gaussian(time, onset + peak, width);

    const negative = gaussian(time, onset + peak + 80, 25);

    return positive - 0.6 * negative;
  });

  const maxAmplitude = Math.max(...waveform);

  return waveform.map((value) => value / maxAmplitude);
}
