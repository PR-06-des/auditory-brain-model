import WaveformViewer from "./components/WaveformViewer";
import Header from "./components/Header";
import Toolbar from "./components/Toolbar";
import ControlPanel from "./components/ControlPanel";
import { useMemo, useState } from "react";
import type { TimingParameters } from "./components/controls/TimingControls";
import { calculateScalpPotentials } from "./utils/eeg"; // Import EEG utilities for side effects (e.g., extending Math object)
import BrainViewer from "./components/viewport/BrainViewer";
import type { DisplaySettings } from "./components/controls/DisplayControls";

import type {
  Hemisphere,
  Orientation,
} from "./components/controls/SourceControls";

function App() {
  const [hemisphere, setHemisphere] = useState<Hemisphere>("Both");
  const [orientation, setOrientation] = useState<Orientation>("Y");
  const [amplitude, setAmplitude] = useState<number>(1);
  const [currentTime, setCurrentTime] = useState(100);
  const [timing, setTiming] = useState<TimingParameters>({
    onset: 0,
    peak: 100,
    width: 15,
  });
  const potentials = useMemo(
    () => calculateScalpPotentials(amplitude, orientation, hemisphere),
    [amplitude, orientation, hemisphere],
  );
  const [display, setDisplay] = useState<DisplaySettings>({
    mode: "Solid",
    opacity: 1,
    showBounds: true,
    showGizmo: true,
  });

  return (
    <div className="grid h-screen grid-cols-[56px_1fr_320px] grid-rows-[56px_1fr_280px] bg-zinc-950 text-zinc-200">
      <Header />

      <Toolbar />

      <BrainViewer
        display={display}
        hemisphere={hemisphere}
        orientation={orientation}
        amplitude={amplitude}
      />

      <ControlPanel
        hemisphere={hemisphere}
        onHemisphereChange={setHemisphere}
        orientation={orientation}
        onOrientationChange={setOrientation}
        amplitude={amplitude}
        onAmplitudeChange={setAmplitude}
        timing={timing}
        onTimingChange={setTiming}
        potentials={potentials}
        display={display}
        onDisplayChange={setDisplay}
      />

      <section className="col-start-2 row-start-3 min-w-0 bg-zinc-900 border-t border-zinc-800">
        <WaveformViewer
          potentials={potentials}
          timing={timing}
          currentTime={currentTime}
          onTimeChange={setCurrentTime}
        />
      </section>
    </div>
  );
}

export default App;
