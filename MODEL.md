# Cortex Lab model and developer notes

[User guide](README.md)

## Data flow

The notebooks progress from anatomy (01) and cortical source space (02) to head modelling (03), the forward operator (04), source activity (05), simulated EEG (06) and browser geometry (07).

| File | Purpose |
| --- | --- |
| `models/fsaverage-biosemi64-oct6-fwd.fif` | Saved MNE free-orientation forward solution for validation |
| `models/fsaverage-bem-sol.fif` | Three-layer BEM solution generated locally in notebook 03. Excluded from Git due to size |
| `frontend/src/data/auditory_leadfield.json` | Reduced gain tensor indexed by source, channel and Cartesian axis |
| `frontend/src/data/electrode_positions.json` | Projected coordinates for the top-down map |
| `frontend/public/models/` | Cortical and scalp buffers, region indices, head-space electrode coordinates and dipole positions |
| `frontend/src/utils/simulation.ts` | Signed moments, channel traces, noise and CSV serialization |
| `frontend/src/App.tsx` | Experiment state, playback and cursor sample shared across views |

The browser reads exported assets locally. To regenerate the outer skin, run `python scripts/export_scalp.py` from the repository root after creating the BEM and forward files. It transforms MRI coordinates in metres into the forward model’s head frame and verifies the two binary files after writing them. Positions are little-endian float32 XYZ triples. Triangles are little-endian uint32 vertex-index triples.

## Forward model

The fsaverage oct6 solution has 8,196 candidate locations. This app exposes two fixed source vertices labelled as Heschl’s gyrus. Vertex IDs are hemisphere-specific surface identifiers. Resolve their offsets using the source space’s active vertex list before indexing the gain matrix.

| Side | Vertex | Head X, Y, Z in mm |
| --- | ---: | --- |
| Left | 3094 | −45.59, 8.51, 42.86 |
| Right | 88650 | 44.74, 12.01, 43.57 |

Conductivities used by the saved model are 0.3 S/m for brain, 0.006 S/m for skull and 0.3 S/m for scalp. The panel displays these fixed values. Changing conductivity requires regenerating the forward solution, gain export and panel metadata.

The gain array has shape 2 × 64 × 3. For each channel c and time t, the application evaluates

```text
V[c,t] = 0.001 × (G[left,c,axisL] × qL[t] + G[right,c,axisR] × qR[t]) + noise[c,t]
```

G is in V/(A·m), q is in nA·m and V is in µV. The factor converts nanoampere-metres to ampere-metres and volts to microvolts. Each disabled source has zero moment. The reference convention follows the stored lead field without additional browser re-referencing.

## Time course and noise

There are 401 samples from −100 through 300 ms inclusive. For each source, let d be time minus onset minus the Peak delay. Width is the standard deviation of the first Gaussian in ms.

```text
w = exp(−0.5 × (d / width)²) − 0.6 × exp(−0.5 × ((d − 80) / 25)²)
```

Samples before onset are zero. Divide by the maximum positive value in the window and multiply by the amplitude to obtain the signed moment. The Peak control positions the first Gaussian. Overlap can shift the maximum slightly, and late responses can extend past the window. This synthetic response makes no prediction from a particular audio stimulus.

Noise uses a seeded sequence of Gaussian draws scaled to a single RMS ratio across every channel and time sample. SNR in dB equals 20 log10 of clean RMS divided by noise RMS. A silent experiment stays silent. Playback and scrubbing reuse the same realization. Measurement noise affects sensor displays and CSV, while the arrows show the clean source moments.

## Interpreting the maps

The 2D field uses inverse squared distance in projected coordinates. The 3D field caches inverse squared distance weights between each outer-skin vertex and the 64 electrode positions in head space. Both use normalized weights. The two maps have different geometry and can differ between sensors. The lower face has sparse sensor coverage and its colour is extrapolated. Interpolation does not solve for additional sensors or localize activity.

The template montage is displayed at its original coordinates. The median absolute distance to the exported scalp triangles was about 4.7 mm, with Fpz about 25 mm inside. Some markers can disappear behind opaque surfaces. Lower the scalp opacity to inspect them. Clipping and opacity only change rendering.

## Reproduce the numerical comparison

Run `python scripts/validate_simulation.py` from the project root using Node 24 on PATH and a Python environment with NumPy and MNE. The script invokes the actual TypeScript engine using Node and independently constructs the time courses in NumPy. It checks channel order, dipole coordinates, the six gain columns, and four noiseless conditions against the saved MNE matrix.

- Default bilateral Y
- Left X at 2 nA·m and right Z at 3 nA·m with independent onset, peak and width
- Each of those asymmetric sources in isolation

The local run checked 384 gains and 102,656 channel-time values. Maximum absolute difference was 1.11 × 10⁻¹⁶ µV against a tolerance of 10⁻¹⁰ µV. The script also checked seeded repeatability, a changed seed, 15 dB aggregate SNR and every noisy CSV value. The comparison tests numerical implementation against the same forward model. It does not independently establish anatomical accuracy, validate the interpolated surfaces, or compare the waveform with recorded EEG.
