"""Compare the actual TypeScript simulation to the saved MNE free-orientation model."""
import json
import subprocess
from pathlib import Path

import mne
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
FRONTEND = ROOT / "frontend"
fwd = mne.read_forward_solution(
    ROOT / "models/fsaverage-biosemi64-oct6-fwd.fif", verbose=False
)
assert not fwd["surf_ori"] and fwd["nsource"] == 8196
model = json.loads((FRONTEND / "public/models/auditory_dipoles.json").read_text())
columns = []
for h, side in enumerate(["left", "right"]):
    vertex = model[side]["vertex"]
    idx = list(fwd["src"][h]["vertno"]).index(vertex)
    if h:
        idx += fwd["src"][0]["nuse"]
    np.testing.assert_allclose(fwd["source_rr"][idx], model[side]["position"], atol=1e-7)
    columns.extend(range(3 * idx, 3 * idx + 3))

# Node 24 runs the app's TypeScript directly, with no second JS implementation.
runner = """
import {simulate,defaults,toCSV} from './src/utils/simulation.ts';
import {channels,gain} from './src/utils/eeg.ts';
import assert from 'node:assert/strict';
const mixed={...defaults,linked:false,
  left:{orientation:"X",amplitude:2,timing:{onset:5,peak:80,width:10}},
  right:{orientation:"Z",amplitude:3,timing:{onset:36,peak:135,width:22}}};
const cases=[defaults,mixed,{...mixed,hemisphere:"Left"},{...mixed,hemisphere:"Right"}];
const clean=simulate(mixed).traces;
const config={...mixed,noise:true,snr:15};
const noisy=simulate(config).traces;
assert.deepEqual(noisy,simulate(config).traces);
assert.notDeepEqual(noisy,simulate({...config,seed:2}).traces);
const rows=toCSV(noisy).split(/\\r?\\n/).map(row=>row.split(","));
assert.equal(rows.length,402);
assert.deepEqual(rows[0],["time_ms",...channels.map(c=>c+"_uV")]);
for(let t=0;t<401;t++)assert.deepEqual(rows[t+1].map(Number),[t-100,...noisy.map(row=>row[t])]);
console.log(JSON.stringify({channels,gain,noisy,cases:cases.map(c=>[c,simulate(c).traces])}));
"""
result = json.loads(subprocess.check_output(
    ["node", "--input-type=module", "-e", runner], cwd=FRONTEND, text=True
))
assert result["channels"] == fwd["sol"]["row_names"]
matrix = fwd["sol"]["data"][:, columns].astype(float)
np.testing.assert_allclose(matrix, np.hstack(result["gain"]), atol=1e-9, rtol=0)
times = np.arange(-100, 301)
worst = 0
for config, actual in result["cases"]:
    moments = np.zeros((6, len(times)))
    for h, side in enumerate(["left", "right"]):
        if config["hemisphere"] not in ("Both", side.title()):
            continue
        source = config[side]
        timing = source["timing"]
        delay = times - timing["onset"] - timing["peak"]
        wave = np.exp(-0.5 * (delay / timing["width"]) ** 2)
        wave -= 0.6 * np.exp(-0.5 * ((delay - 80) / 25) ** 2)
        wave[times < timing["onset"]] = 0
        axis = "XYZ".index(source["orientation"])
        moments[3*h + axis] = source["amplitude"] * wave / wave.max() * 1e-9
    expected = (matrix @ moments) * 1e6
    np.testing.assert_allclose(actual, expected, atol=1e-10, rtol=0)
    worst = max(worst, np.max(np.abs(actual - expected)))
clean = np.asarray(result["cases"][1][1])
noise = np.asarray(result["noisy"]) - clean
snr = 20 * np.log10(np.linalg.norm(clean) / np.linalg.norm(noise))
np.testing.assert_allclose(snr, 15, atol=1e-9, rtol=0)
print(f"PASS: 384 gains, 4 x 64 x 401 samples, max error {worst:.3g} uV")
print(f"PASS: deterministic noise ({snr:.2f} dB), CSV header and all samples")
