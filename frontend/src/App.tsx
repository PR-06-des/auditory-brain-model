import WaveformViewer from "./components/WaveformViewer";
import Header from "./components/Header";
import Toolbar from "./components/Toolbar";
import ControlPanel from "./components/ControlPanel";
import { useEffect, useMemo, useState } from "react";
import { defaults, simulate, type Experiment } from "./utils/simulation";
import type { ToolId } from "./components/Toolbar";
import BrainViewer from "./components/viewport/BrainViewer";
import type { DisplaySettings } from "./components/controls/DisplayControls";

import { times } from "./utils/waveform";
const firstTime = times[0];
const lastTime = times[times.length - 1];

function App() {
  const [config, update] = useState<Experiment>(defaults);
  const [tool, setTool] = useState<ToolId>("activity");
  const [selectedChannels, setSelectedChannels] = useState(["T7", "Cz", "T8"]);

  function toggleChannel(channel: string) {
    setSelectedChannels((prev) =>
      prev.includes(channel)
        ? prev.filter((name) => name !== channel)
        : [...prev, channel],
    );
  }

  const [currentTime, setCurrentTime] = useState(100);
  const [playbackSpeed, setPlaybackSpeed] = useState(0.1);
  const [isLooping, setIsLooping] = useState(false);
  // A null start means playback is paused at the current sample.
  const [playbackStart, setPlaybackStart] = useState<number | null>(null);

  useEffect(() => {
    if (playbackStart === null) return;

    const duration = lastTime - firstTime;
    const startOffset = playbackStart - firstTime;
    const startClock = performance.now();
    let frame: number;

    function animate(now: number) {
      // Round only the total elapsed time so fractional milliseconds accumulate.
      const elapsed = Math.max(0, now - startClock) * playbackSpeed;
      // Wrap relative to the first sample, keeping any overshoot between frames.
      const progress = startOffset + Math.floor(elapsed);
      const next = isLooping
        ? firstTime + (progress % duration)
        : Math.min(lastTime, firstTime + progress);
      setCurrentTime(next);

      if (!isLooping && next === lastTime) {
        setPlaybackStart(null);
        return;
      }
      frame = requestAnimationFrame(animate);
    }

    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [playbackStart, playbackSpeed, isLooping]);

  function toggleLoop() {
    if (playbackStart !== null) setPlaybackStart(currentTime);
    setIsLooping((prev) => !prev);
  }

  function seek(time: number) {
    setPlaybackStart(null);
    setCurrentTime(time);
  }

  function togglePlayback() {
    if (playbackStart !== null) {
      setPlaybackStart(null);
      return;
    }
    const start = currentTime === lastTime ? firstTime : currentTime;
    setCurrentTime(start);
    setPlaybackStart(start);
  }

  function changeSpeed(speed: number) {
    if (playbackStart !== null) setPlaybackStart(currentTime);
    setPlaybackSpeed(speed);
  }

  const signals = useMemo(() => simulate(config), [config]);
  const index = currentTime - firstTime;
  const potentials = useMemo(
    () => signals.traces.map((row) => row[index]),
    [signals, index],
  );
  const [display, setDisplay] = useState<DisplaySettings>({
    mode: "Solid",
    opacity: 1,
    heatmap: false,
    voltageColors: false,
    clip: "Off",
    offset: 0,
    flip: false,
    showScalp: false,
    scalpOpacity: 0.18,
    showElectrodes: true,
    showElectrodeLabels: true,
    showBounds: true,
    showGizmo: true,
  });

  return (
    <div className="grid h-screen grid-cols-[56px_1fr_320px] grid-rows-[56px_1fr_280px] bg-zinc-950 text-zinc-200">
      <Header
        traces={signals.traces}
        settings={{
          version: 1,
          model: "fsaverage-biosemi64-oct6",
          config,
          display,
          currentTime,
          selectedChannels,
          playbackSpeed,
          isLooping,
        }}
      />

      <Toolbar activeTool={tool} setActiveTool={setTool} />

      <BrainViewer
        selectedChannels={selectedChannels}
        onToggleChannel={toggleChannel}
        display={display}
        hemisphere={config.hemisphere}
        voltages={potentials}
        left={{
          orientation: config.left.orientation,
          amplitude: signals.left[index],
        }}
        right={{
          orientation: config.right.orientation,
          amplitude: signals.right[index],
        }}
      />
      <ControlPanel
        key={tool}
        tool={tool}
        config={config}
        update={update}
        selectedChannels={selectedChannels}
        onToggleChannel={toggleChannel}
        potentials={potentials}
        display={display}
        onDisplayChange={setDisplay}
      />
      <section className="col-start-2 row-start-3 min-w-0 bg-zinc-900 border-t border-zinc-800">
        <WaveformViewer
          selectedChannels={selectedChannels}
          onToggleChannel={toggleChannel}
          signals={signals.traces}
          onsets={signals.onsets}
          currentTime={currentTime}
          onTimeChange={seek}
          isPlaying={playbackStart !== null}
          onPlayPause={togglePlayback}
          onReset={() => seek(firstTime)}
          isLooping={isLooping}
          onToggleLoop={toggleLoop}
          playbackSpeed={playbackSpeed}
          onSpeedChange={changeSpeed}
        />
      </section>
    </div>
  );
}

export default App;
