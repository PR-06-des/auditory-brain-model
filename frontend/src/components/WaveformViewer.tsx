import {
  channelColors,
  type ChannelSelectionProps,
} from "../utils/channelSelection";
import { Pause, Play, Repeat, RotateCcw, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { channels } from "../utils/eeg";
import { times } from "../utils/waveform";

import type { PointerEvent } from "react";

interface WaveformViewerProps extends ChannelSelectionProps {
  signals: number[][];
  onsets: number[];
  currentTime: number;
  onTimeChange: (time: number) => void;
  isPlaying: boolean;
  onPlayPause: () => void;
  onReset: () => void;
  isLooping: boolean;
  onToggleLoop: () => void;
  playbackSpeed: number;
  onSpeedChange: (speed: number) => void;
}

function WaveformViewer({
  selectedChannels,
  onToggleChannel,
  signals,
  onsets,
  currentTime,
  onTimeChange,
  isPlaying,
  onPlayPause,
  onReset,
  isLooping,
  onToggleLoop,
  playbackSpeed,
  onSpeedChange,
}: WaveformViewerProps) {
  const traces = useMemo(() => {
    return selectedChannels.map((name) => {
      const color = channelColors[name];
      const values = signals[channels.indexOf(name)];
      return { name, color, values };
    });
  }, [signals, selectedChannels]);

  // Draw directly in CSS pixels so resizing the panel never stretches text.
  const svgRef = useRef<SVGSVGElement>(null);
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width, height });
    });

    observer.observe(svg);
    return () => observer.disconnect();
  }, []);

  const padding = {
    top: 24,
    bottom: 28,
    left: 72,
    right: 18,
  };

  const plotWidth = Math.max(0, width - padding.left - padding.right);
  const plotHeight = Math.max(0, height - padding.top - padding.bottom);

  const minTime = times[0];
  const maxTime = times[times.length - 1];

  // Reduce tick density when the editor is split into narrow panes.
  const tickInterval = plotWidth >= 400 ? 50 : plotWidth >= 200 ? 100 : 200;

  const timeTicks = Array.from(
    { length: Math.floor((maxTime - minTime) / tickInterval) + 1 },
    (_, index) => minTime + index * tickInterval,
  );

  function timeToX(time: number): number {
    return padding.left + ((time - minTime) / (maxTime - minTime)) * plotWidth;
  }

  function xToTime(x: number): number {
    const ratio = (x - padding.left) / plotWidth;

    const time = minTime + ratio * (maxTime - minTime);

    return Math.round(Math.max(minTime, Math.min(maxTime, time)));
  }

  function handlePointerMove(event: PointerEvent<SVGSVGElement>) {
    if (plotWidth <= 0) return;

    const rect = event.currentTarget.getBoundingClientRect();

    const x = event.clientX - rect.left;

    onTimeChange(xToTime(x));
  }

  const cursorX = timeToX(currentTime);
  const onsetX = timeToX(Math.min(...onsets));
  const channelHeight = plotHeight / Math.max(1, traces.length);

  function getBaseline(index: number): number {
    return padding.top + channelHeight * (index + 0.5);
  }

  // Keep the trace geometry fixed while the time cursor moves.
  const maxVoltage = useMemo(
    () =>
      Math.max(
        0.1,
        ...traces.map(({ values }) => Math.max(...values.map(Math.abs))),
      ),
    [traces],
  );
  const voltageScale = (channelHeight * 0.4) / maxVoltage;
  const points = useMemo(() => {
    const left = padding.left;
    const top = padding.top;
    return traces.map(({ values }, index) => {
      const baseline = top + channelHeight * (index + 0.5);
      return values
        .map((value, i) => {
          const x =
            left + ((times[i] - minTime) / (maxTime - minTime)) * plotWidth;
          return `${x},${baseline - value * voltageScale}`;
        })
        .join(" ");
    });
  }, [
    traces,
    padding.left,
    padding.top,
    channelHeight,
    minTime,
    maxTime,
    plotWidth,
    voltageScale,
  ]);

  return (
    <div className="flex h-full flex-col gap-2 px-4 py-3">
      {/* Graph header */}
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <div className="flex flex-wrap items-center gap-1">
          <h2 className="mr-2 text-sm font-medium text-zinc-200">
            EEG Waveforms
          </h2>
          <div className="mr-1 h-4 w-px bg-zinc-700" />
          <button
            type="button"
            onClick={onPlayPause}
            aria-label={isPlaying ? "Pause" : "Play"}
            title={isPlaying ? "Pause" : "Play"}
            className="cursor-pointer rounded p-1.5 text-blue-500 hover:bg-zinc-800 hover:text-blue-400"
          >
            {isPlaying ? (
              <Pause size={16} fill="currentColor" />
            ) : (
              <Play size={16} fill="currentColor" />
            )}
          </button>
          <button
            type="button"
            onClick={onReset}
            aria-label="Reset"
            title="Reset to start"
            className="cursor-pointer rounded p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <RotateCcw size={16} />
          </button>
          <button
            type="button"
            onClick={onToggleLoop}
            aria-label="Loop playback"
            aria-pressed={isLooping}
            title="Loop playback"
            className={`cursor-pointer rounded p-1.5 transition-colors ${
              isLooping
                ? "bg-blue-500/10 text-blue-500"
                : "text-zinc-400 hover:bg-zinc-800 hover:text-white"
            }`}
          >
            <Repeat size={16} />
          </button>
          <select
            aria-label="Playback speed"
            value={playbackSpeed}
            onChange={(event) => onSpeedChange(Number(event.target.value))}
            className="ml-1 cursor-pointer rounded bg-zinc-800 px-1.5 py-1 text-xs text-zinc-200"
          >
            {[0.05, 0.1, 0.25, 0.5, 1].map((speed) => (
              <option key={speed} value={speed}>
                {speed}×
              </option>
            ))}
          </select>
        </div>

        <select
          aria-label="Add channel"
          value=""
          disabled={selectedChannels.length === channels.length}
          onChange={(event) => onToggleChannel(event.target.value)}
          className="cursor-pointer rounded bg-zinc-800 px-2 py-1 text-xs text-zinc-200 disabled:opacity-60"
        >
          <option value="" disabled>
            {selectedChannels.length === channels.length
              ? "All channels"
              : "+ Channels"}
          </option>
          {channels
            .filter((name) => !selectedChannels.includes(name))
            .map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
        </select>

        <span className="font-mono text-xs text-blue-400">
          {currentTime} ms
        </span>

        <span className="font-mono text-xs text-zinc-400">
          ±{maxVoltage.toFixed(3)} µV
        </span>
      </div>

      {/* EEG graph */}
      <div className="relative min-h-0 flex-1 overflow-y-auto">
        {traces.length === 0 && (
          <p className="absolute inset-0 grid place-items-center text-sm text-zinc-400">
            Select an electrode on the scalp map or use + Channels.
          </p>
        )}
        {traces.map(({ name, color }, index) => (
          <button
            key={name}
            type="button"
            aria-label={`Remove ${name} waveform`}
            title={`Remove ${name}`}
            onClick={() => onToggleChannel(name)}
            style={{ top: getBaseline(index), color }}
            className="absolute left-0 flex w-16 -translate-y-1/2 cursor-pointer items-center justify-between rounded px-1 py-1 font-mono text-xs hover:bg-zinc-800"
          >
            {name}
            <X size={12} className="text-zinc-400" />
          </button>
        ))}
        <svg
          ref={svgRef}
          aria-hidden={traces.length === 0}
          role="slider"
          tabIndex={traces.length ? 0 : -1}
          aria-valuemin={minTime}
          aria-valuemax={maxTime}
          aria-valuenow={currentTime}
          aria-valuetext={`${currentTime} ms`}
          onPointerDown={(event) => {
            if (!event.isPrimary || event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            handlePointerMove(event);
          }}
          onPointerMove={(event) => {
            if (
              event.isPrimary &&
              event.currentTarget.hasPointerCapture(event.pointerId)
            ) {
              handlePointerMove(event);
            }
          }}
          onKeyDown={(event) => {
            const step = event.shiftKey ? 10 : 1;
            let next = currentTime;
            switch (event.key) {
              case "ArrowLeft":
              case "ArrowDown":
                next -= step;
                break;
              case "ArrowRight":
              case "ArrowUp":
                next += step;
                break;
              case "Home":
                next = minTime;
                break;
              case "End":
                next = maxTime;
                break;
              default:
                return;
            }
            event.preventDefault();
            onTimeChange(Math.max(minTime, Math.min(maxTime, next)));
          }}
          aria-label={`EEG time cursor for ${selectedChannels.join(", ")}, stimulus onset ${onsets.join(", ")} ms`}
          style={{
            minHeight: traces.length * 44 + padding.top + padding.bottom,
            visibility: traces.length ? "visible" : "hidden",
          }}
          className="block h-full w-full cursor-crosshair touch-none select-none focus-visible:outline-blue-500"
        >
          {/* Keep the time grid behind the EEG traces. */}
          {timeTicks.map((time) => (
            <g key={time} transform={`translate(${timeToX(time)}, 0)`}>
              <line
                y1={padding.top}
                y2={height - padding.bottom}
                stroke="#3f3f46"
                strokeWidth={0.75}
                strokeDasharray="3 4"
                vectorEffect="non-scaling-stroke"
              />
              <text
                y={height - 8}
                fill="#a1a1aa"
                fontSize={12}
                fontFamily="monospace"
                textAnchor="middle"
              >
                {time}
              </text>
            </g>
          ))}
          <text
            x={4}
            y={height - 8}
            fill="#a1a1aa"
            fontSize={12}
            fontFamily="monospace"
          >
            ms
          </text>

          {onsets.length > 1 && (
            <line
              x1={timeToX(Math.max(...onsets))}
              x2={timeToX(Math.max(...onsets))}
              y1={padding.top}
              y2={height - padding.bottom}
              stroke="#60a5fa"
              strokeDasharray="3 3"
            />
          )}
          <line
            x1={onsetX}
            x2={onsetX}
            y1={padding.top}
            y2={height - padding.bottom}
            stroke="#3b82f6"
            strokeWidth={1.5}
            strokeDasharray="5 4"
            vectorEffect="non-scaling-stroke"
          />
          <text
            x={Math.max(0, Math.min(onsetX + 6, width - 94))}
            y={15}
            fill="#60a5fa"
            fontSize={12}
            fontFamily="monospace"
          >
            {onsets.length === 1 ? "Onset" : "L/R"} {onsets.join("/")} ms
          </text>

          {traces.map((trace, index) => (
            <g key={trace.name}>
              {/* Electrode baseline */}
              <line
                x1={padding.left}
                x2={width - padding.right}
                y1={getBaseline(index)}
                y2={getBaseline(index)}
                stroke="#3f3f46"
                strokeWidth={0.5}
              />

              {/* EEG signal */}
              <polyline
                points={points[index]}
                fill="none"
                stroke={trace.color}
                strokeWidth={1.8}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          ))}

          {/* Keep the cursor above the traces and aligned to the selected sample. */}
          <g pointerEvents="none">
            <line
              x1={cursorX}
              x2={cursorX}
              y1={padding.top}
              y2={height - padding.bottom}
              stroke="#e4e4e7"
              strokeWidth={1.5}
            />
            {traces.map((trace, index) => (
              <circle
                key={trace.name}
                cx={cursorX}
                cy={
                  getBaseline(index) -
                  trace.values[currentTime - minTime] * voltageScale
                }
                r={3.5}
                fill={trace.color}
                stroke="#18181b"
                strokeWidth={1.5}
              />
            ))}
          </g>
        </svg>
      </div>
    </div>
  );
}

export default WaveformViewer;
