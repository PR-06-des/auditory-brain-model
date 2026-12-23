import CollapsibleSection from "./controls/CollapsibleSection";
import SourceControls, {
  type Hemisphere,
  type Orientation,
} from "./controls/SourceControls";

import TimingControls, {
  type TimingControlsProps,
} from "./controls/TimingControls";
import ScalpMap from "./ScalpMap";

import DisplayControls, {
  type DisplaySettings,
} from "./controls/DisplayControls";

interface ControlPanelProps extends TimingControlsProps {
  hemisphere: Hemisphere;
  onHemisphereChange: (value: Hemisphere) => void;
  orientation: Orientation;
  onOrientationChange: (value: Orientation) => void;
  amplitude: number;
  onAmplitudeChange: (value: number) => void;
  potentials: number[];
  display: DisplaySettings;
  onDisplayChange: (value: DisplaySettings) => void;
}

function ControlPanel({
  hemisphere,
  onHemisphereChange,
  orientation,
  onOrientationChange,
  amplitude,
  onAmplitudeChange,
  timing,
  onTimingChange,
  potentials,
  display,
  onDisplayChange,
}: ControlPanelProps) {
  return (
    <aside className="col-start-3 row-start-2 row-span-2 overflow-y-auto border-l border-zinc-800 bg-zinc-900">
      <ScalpMap potentials={potentials} />
      <CollapsibleSection title="Source">
        <SourceControls
          hemisphere={hemisphere}
          onHemisphereChange={onHemisphereChange}
          orientation={orientation}
          onOrientationChange={onOrientationChange}
          amplitude={amplitude}
          onAmplitudeChange={onAmplitudeChange}
        />
      </CollapsibleSection>

      <CollapsibleSection title="Timing">
        <TimingControls timing={timing} onTimingChange={onTimingChange} />
      </CollapsibleSection>

      <CollapsibleSection title="Display" defaultOpen={false}>
        <DisplayControls display={display} onDisplayChange={onDisplayChange} />
      </CollapsibleSection>

      <CollapsibleSection title="Model" defaultOpen={false}>
        <p>Model settings</p>
      </CollapsibleSection>
    </aside>
  );
}

export default ControlPanel;
