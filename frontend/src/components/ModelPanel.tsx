import { useEffect, useState } from "react";
import { channels } from "../utils/eeg";
type Dipoles = Record<"left" | "right", { vertex: number; position: number[] }>;
export default function ModelPanel() {
  const [data, setData] = useState<Dipoles | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/models/auditory_dipoles.json", { signal: controller.signal })
      .then((r) => r.json())
      .then(setData)
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, []);
  return (
    <div className="space-y-3 text-xs leading-5 text-zinc-300">
      <p>
        fsaverage · BioSemi {channels.length} · 1,000 Hz
        <br />
        Oct6 · 2 of 8,196 sources · XYZ
      </p>
      <div>
        Three-layer BEM · S/m
        {Object.entries({ Brain: 0.3, Skull: 0.006, Scalp: 0.3 }).map(
          ([k, v]) => (
            <div key={k} className="flex justify-between">
              <span>{k}</span>
              <span className="font-mono">{v}</span>
            </div>
          ),
        )}
      </div>
      <p>Heschl’s gyrus · head XYZ (mm)</p>
      {data
        ? (["left", "right"] as const).map((side) => (
            <p key={side} className="capitalize">
              {side} · vertex {data[side].vertex}
              <br />
              <span className="font-mono text-blue-300">
                {data[side].position
                  .map((v) => (1000 * v).toFixed(2))
                  .join("  /  ")}
              </span>
            </p>
          ))
        : failed
          ? "Coordinates unavailable"
          : "Loading coordinates…"}
      <p className="text-zinc-400">Simulated responses · template anatomy</p>
    </div>
  );
}
