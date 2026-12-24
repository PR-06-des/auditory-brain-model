import { Activity, Box, Crosshair, SlidersHorizontal } from "lucide-react";

const tools = [
  { id: "activity", label: "EEG simulation", icon: Activity },
  { id: "box", label: "Anatomical view", icon: Box },
  { id: "crosshair", label: "Source selection", icon: Crosshair },
  { id: "settings", label: "Simulation settings", icon: SlidersHorizontal },
] as const;

export type ToolId = (typeof tools)[number]["id"];

function Toolbar({
  activeTool,
  setActiveTool,
}: {
  activeTool: ToolId;
  setActiveTool: (id: ToolId) => void;
}) {
  return (
    <aside className="col-start-1 row-start-2 row-span-2 flex flex-col items-center gap-5 border-r border-zinc-800 bg-zinc-900 py-5">
      {tools.map((tool) => {
        const Icon = tool.icon;
        const isActive = activeTool === tool.id;

        return (
          <button
            key={tool.id}
            type="button"
            aria-label={tool.label}
            aria-pressed={isActive}
            title={tool.label}
            onClick={() => setActiveTool(tool.id)}
            className={`cursor-pointer transition-colors ${
              isActive ? "text-blue-500" : "text-zinc-400 hover:text-white"
            }`}
          >
            <Icon size={22} strokeWidth={1.5} />
          </button>
        );
      })}
    </aside>
  );
}

export default Toolbar;
