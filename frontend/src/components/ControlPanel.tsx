import { useState } from "react";
import type { ChannelSelectionProps } from "../utils/channelSelection";
import type { Experiment, Source } from "../utils/simulation";
import type { ToolId } from "./Toolbar";
import CollapsibleSection from "./controls/CollapsibleSection";
import SourceControls from "./controls/SourceControls";
import TimingControls from "./controls/TimingControls";
import DisplayControls, {
  type DisplaySettings,
} from "./controls/DisplayControls";
import SliderControl from "./controls/SliderControl";
import ScalpMap from "./ScalpMap";
import ModelPanel from "./ModelPanel";

interface Props extends ChannelSelectionProps {
  tool: ToolId;
  config: Experiment;
  update: (v: Experiment) => void;
  potentials: number[];
  display: DisplaySettings;
  onDisplayChange: (v: DisplaySettings) => void;
}
export default function ControlPanel({
  tool,
  config,
  update,
  potentials,
  display,
  onDisplayChange,
  ...selection
}: Props) {
  const [editing, setEditing] = useState<"left" | "right">("left");
  const { hemisphere, linked } = config;
  const side =
    hemisphere === "Both" ? editing : hemisphere === "Left" ? "left" : "right";
  const source = config[side];
  function change(patch: Partial<Source>) {
    const next = { ...source, ...patch };
    update(
      linked
        ? { ...config, left: next, right: next }
        : { ...config, [side]: next },
    );
  }
  return (
    <aside className="col-start-3 row-start-2 row-span-2 overflow-y-auto border-l border-zinc-800 bg-zinc-900">
      {(tool === "activity" || tool === "box") && (
        <ScalpMap potentials={potentials} {...selection} />
      )}
      {(tool === "activity" || tool === "crosshair") && (
        <>
          <CollapsibleSection title="Source">
            <div className="flex flex-col gap-3">
              <label className="flex items-center justify-between text-sm text-zinc-300">
                Link left and right
                <input
                  type="checkbox"
                  checked={linked}
                  onChange={() =>
                    update(
                      linked
                        ? { ...config, linked: false }
                        : {
                            ...config,
                            linked: true,
                            left: source,
                            right: source,
                          },
                    )
                  }
                  className="accent-blue-500"
                />
              </label>
              {!linked && (
                <div className="flex items-center gap-3 text-xs text-zinc-400">
                  Edit source
                  {hemisphere === "Both"
                    ? (["left", "right"] as const).map((s) => (
                        <button
                          key={s}
                          aria-label={`Edit ${s} source`}
                          aria-pressed={s === side}
                          onClick={() => setEditing(s)}
                          className="rounded border border-zinc-700 px-3 py-1 capitalize aria-pressed:border-blue-500 aria-pressed:text-blue-400"
                        >
                          {s}
                        </button>
                      ))
                    : hemisphere}
                </div>
              )}
              {!linked && (
                <p className="text-xs text-zinc-400">
                  Relinking copies the {side} settings to both sources.
                </p>
              )}
              <SourceControls
                hemisphere={hemisphere}
                onHemisphereChange={(value) =>
                  update({ ...config, hemisphere: value })
                }
                orientation={source.orientation}
                onOrientationChange={(orientation) => change({ orientation })}
                amplitude={source.amplitude}
                onAmplitudeChange={(amplitude) => change({ amplitude })}
              />
            </div>
          </CollapsibleSection>
          <CollapsibleSection title={linked ? "Timing" : "Timing · " + side}>
            <TimingControls
              timing={source.timing}
              onTimingChange={(timing) => change({ timing })}
            />
          </CollapsibleSection>
        </>
      )}
      {(tool === "activity" || tool === "box") && (
        <CollapsibleSection title="Display" defaultOpen={tool === "box"}>
          <DisplayControls
            display={display}
            onDisplayChange={onDisplayChange}
          />
        </CollapsibleSection>
      )}
      {(tool === "activity" || tool === "settings") && (
        <>
          <CollapsibleSection
            title="Measurement noise"
            defaultOpen={tool === "settings"}
          >
            <label className="flex items-center justify-between text-sm">
              Gaussian noise
              <input
                type="checkbox"
                className="accent-blue-500"
                checked={config.noise}
                onChange={() => update({ ...config, noise: !config.noise })}
              />
            </label>
            {config.noise && (
              <div className="mt-4 space-y-3">
                <SliderControl
                  label="SNR"
                  min={-10}
                  max={60}
                  step={1}
                  value={config.snr}
                  unit="dB"
                  onChange={(snr) => update({ ...config, snr })}
                />
                <button
                  className="text-xs text-blue-400"
                  onClick={() => update({ ...config, seed: config.seed + 1 })}
                >
                  New noise sample · seed {config.seed}
                </button>
              </div>
            )}
          </CollapsibleSection>
          <CollapsibleSection title="Model" defaultOpen={tool === "settings"}>
            <ModelPanel />
          </CollapsibleSection>
        </>
      )}
    </aside>
  );
}
