export interface Electrode {
  x: number;
  y: number;
  voltage: number;
}

export function interpolateVoltage(
  x: number,
  y: number,
  electrodes: Electrode[],
): number {
  let weightedSum = 0;
  let totalWeight = 0;

  for (const electrode of electrodes) {
    const dx = x - electrode.x;
    const dy = y - electrode.y;

    const distanceSquared = dx * dx + dy * dy;

    if (distanceSquared === 0) {
      return electrode.voltage;
    }

    const weight = 1 / distanceSquared;

    weightedSum += weight * electrode.voltage;
    totalWeight += weight;
  }

  return weightedSum / totalWeight;
}
