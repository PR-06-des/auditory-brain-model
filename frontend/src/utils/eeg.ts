import type {
  Hemisphere,
  Orientation,
} from "../components/controls/SourceControls";

import leadfield from "../data/auditory_leadfield.json";

// Extract electrode names and gain matrix from the JSON file
export const channels = leadfield.channels;
export const gain = leadfield.gain;

// Find electrode indices
const t7 = channels.indexOf("T7");
const t8 = channels.indexOf("T8");

// Extract X-oriented sensitivity coefficients
const leftSensitivity = gain[0][t7][0];
const rightSensitivity = gain[1][t8][0];

// Verify imported data
console.log("Electrodes:", channels);
console.log("Gain matrix:", gain);

console.log("Number of sources:", gain.length);
console.log("Number of electrodes:", gain[0].length);
console.log("Number of orientations:", gain[0][0].length);

console.log("Left T7 sensitivity:", leftSensitivity);
console.log("Right T8 sensitivity:", rightSensitivity);

// Single-electrode forward model calculation
const amplitude = 2;

const voltage = leftSensitivity * amplitude * 1e-3;

console.log("T7 voltage:", voltage, "µV");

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

// Test bilateral activation with a Y-oriented dipole
const potentials = calculateScalpPotentials(1, "Y", "Both");

console.log("Scalp potentials:", potentials);
console.log("Number of electrodes:", potentials.length);
console.log("T7 voltage:", potentials[t7], "µV");
console.log("T8 voltage:", potentials[t8], "µV");
