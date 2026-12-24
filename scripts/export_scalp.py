from pathlib import Path
import mne
import numpy as np
from mne.io.constants import FIFF

root = Path(__file__).resolve().parents[1]
models = root / "models"
out = root / "frontend" / "public" / "models"
surfaces = mne.read_bem_surfaces(models / "fsaverage-bem-sol.fif", verbose=False)
skin = next(s for s in surfaces if s["id"] == FIFF.FIFFV_BEM_SURF_ID_HEAD)
fwd = mne.read_forward_solution(models / "fsaverage-biosemi64-oct6-fwd.fif", verbose=False)
transform = fwd["mri_head_t"]
assert skin["coord_frame"] == transform["from"] == FIFF.FIFFV_COORD_MRI
assert transform["to"] == FIFF.FIFFV_COORD_HEAD

# BEM coordinates are already in metres, unlike FreeSurfer surface files.
positions = mne.transforms.apply_trans(transform, skin["rr"]).astype("<f4")
indices = skin["tris"].astype("<u4")
assert np.isfinite(positions).all() and indices.max() < len(positions)

out.mkdir(parents=True, exist_ok=True)
for name, data in [("positions", positions), ("indices", indices)]:
    path = out / f"scalp_{name}.bin"
    data.tofile(path)
    np.testing.assert_array_equal(np.fromfile(path, dtype=data.dtype), data.ravel())
    print(f"Verified {path.name}: {data.shape}")
