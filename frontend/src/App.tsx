import Header from "./components/Header";
import Toolbar from "./components/Toolbar";
import ControlPanel from "./components/ControlPanel";
import { useState } from "react";
import type { TimingParameters } from "./components/controls/TimingControls";
import { calculateScalpPotentials, channels } from "./utils/eeg"; // Import EEG utilities for side effects (e.g., extending Math object)

import type {
  Hemisphere,
  Orientation,
} from "./components/controls/SourceControls";

function App() {
  const [hemisphere, setHemisphere] = useState<Hemisphere>("Both");
  const [orientation, setOrientation] = useState<Orientation>("Y");
  const [amplitude, setAmplitude] = useState<number>(1);
  const [timing, setTiming] = useState<TimingParameters>({
    onset: 0,
    peak: 100,
    width: 50,
  });
  const potentials = calculateScalpPotentials(
    amplitude,
    orientation,
    hemisphere,
  );

  return (
    <div className="grid h-screen grid-cols-[56px_1fr_320px] grid-rows-[56px_1fr_240px] bg-zinc-950 text-zinc-200">
      <Header />

      <Toolbar />

      <main className="col-start-2 row-start-2 flex items-center justify-center bg-black">
        <div className="flex flex-col gap-3 font-mono text-sm">
          <p>Hemisphere: {hemisphere}</p>
          <p>Orientation: {orientation}</p>
          <p>Amplitude: {amplitude.toFixed(1)} nA·m</p>

          <p className="text-blue-400">
            T7: {potentials[channels.indexOf("T7")].toFixed(4)} µV
          </p>

          <p className="text-blue-400">
            T8: {potentials[channels.indexOf("T8")].toFixed(4)} µV
          </p>
        </div>
      </main>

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
      />

      <section className="col-start-2 row-start-3 bg-zinc-900 border-t border-zinc-800">
        Waveform Viewer
      </section>
    </div>
  );
}

export default App;
