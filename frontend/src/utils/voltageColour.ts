export const voltageLimit = 0.5;

export function voltageFade(voltage: number, limit = voltageLimit): number {
  // Normalize voltage between -1 and 1
  const normalized = Math.max(-1, Math.min(1, voltage / limit));

  // Calculate colour intensity
  const intensity = Math.abs(normalized);

  // Calculate fading RGB channels
  return Math.round(255 * (1 - intensity));
}

export function voltageToColor(voltage: number, limit = voltageLimit): string {
  const fade = voltageFade(voltage, limit);

  // Positive potentials appear red
  if (voltage >= 0) {
    return `rgb(255, ${fade}, ${fade})`;
  } else {
    // Negative potentials appear blue
    return `rgb(${fade}, ${fade}, 255)`;
  }
}
