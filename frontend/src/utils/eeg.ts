import type {
  Hemisphere,
  Orientation,
} from "../components/controls/SourceControls";

import leadfield from "../data/auditory_leadfield.json" with { type: "json" };

// Extract electrode names and gain matrix from the JSON file
export const channels = leadfield.channels;
export const gain = leadfield.gain;

// Map dipole orientations to gain matrix indices
const orientationIndex: Record<Orientation, number> = {
  X: 0,
  Y: 1,
  Z: 2,
};

/**
 * Calculate scalp potentials across all 64 EEG electrodes.
 *
 * @param amplitude Dipole amplitude per active source in nA·m.
 * @param orientation Dipole orientation (X, Y, Z).
 * @param hemisphere Active hemisphere (Left, Right, Both).
 * @returns Array of 64 scalp potentials in microvolts.
 */
export function calculateScalpPotentials(
  amplitude: number,
  orientation: Orientation,
  hemisphere: Hemisphere,
): number[] {
  // Retrieve the corresponding orientation index
  const axis = orientationIndex[orientation];

  return channels.map((_, index) => {
    // Extract sensitivity from each auditory source
    const left = gain[0][index][axis];
    const right = gain[1][index][axis];

    let sensitivity: number;

    // Determine which neural sources are active
    if (hemisphere === "Left") {
      sensitivity = left;
    } else if (hemisphere === "Right") {
      sensitivity = right;
    } else {
      // Apply linear superposition
      sensitivity = left + right;
    }

    // Convert from nA·m to A·m and volts to microvolts
    return sensitivity * amplitude * 1e-3;
  });
}
