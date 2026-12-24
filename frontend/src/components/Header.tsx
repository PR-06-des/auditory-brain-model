import { useState } from "react";
import { Download } from "lucide-react";
import { toCSV } from "../utils/simulation";
function download(file: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "cortex-lab-" + file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
export default function Header({
  traces,
  settings,
}: {
  traces: number[][];
  settings: object;
}) {
  const [error, setError] = useState(false);
  function save(format: string) {
    setError(false);
    if (format === "csv")
      download("signals.csv", new Blob([toCSV(traces)], { type: "text/csv" }));
    if (format === "json")
      download(
        "settings.json",
        new Blob([JSON.stringify(settings, null, 2)], {
          type: "application/json",
        }),
      );
    if (format === "png") {
      const canvas =
        document.querySelector<HTMLCanvasElement>("#viewport canvas");
      if (!canvas) return setError(true);
      canvas.toBlob((blob) =>
        blob ? download("viewport.png", blob) : setError(true),
      );
    }
  }
  return (
    <header className="col-span-3 flex items-center justify-between border-b border-zinc-800 bg-zinc-900 px-5">
      <h1 className="text-xl font-semibold tracking-tight">Cortex Lab</h1>
      <div className="flex items-center gap-2 text-sm">
        {error && <span role="alert">Viewport capture failed</span>}
        <Download size={15} />
        <select
          aria-label="Export"
          className="bg-zinc-900 text-zinc-200"
          value=""
          onChange={(e) => save(e.target.value)}
        >
          <option disabled value="">
            Export
          </option>
          <option value="csv">All channels · CSV</option>
          <option value="json">Simulation settings · JSON</option>
          <option value="png">3D viewport · PNG</option>
        </select>
      </div>
    </header>
  );
}
