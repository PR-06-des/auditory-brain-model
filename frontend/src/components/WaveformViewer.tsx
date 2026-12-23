import { useEffect, useMemo, useRef, useState } from "react";
import { channels } from "../utils/eeg";
import { generateWaveform, times } from "../utils/waveform";
import type { TimingParameters } from "./controls/TimingControls";
import type { PointerEvent } from "react";

interface WaveformViewerProps {
  potentials: number[];
  timing: TimingParameters;
  currentTime: number;
  onTimeChange: (time: number) => void;
}

const electrodes = [
  { name: "T7", color: "#38bdf8" },
  { name: "Cz", color: "#a78bfa" },
  { name: "T8", color: "#f59e0b" },
] as const;

function WaveformViewer({
  potentials,
  timing,
  currentTime,
  onTimeChange,
}: WaveformViewerProps) {
  const waveform = useMemo(() => generateWaveform(timing), [timing]);

  const traces = useMemo(() => {
    return electrodes.map(({ name, color }) => {
      const voltage = potentials[channels.indexOf(name)];
      const values = waveform.map((sample) => sample * voltage);
      return { name, color, values };
    });
  }, [potentials, waveform]);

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
    left: 44,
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
  const onsetX = timeToX(timing.onset);
  const channelHeight = plotHeight / traces.length;

  function getBaseline(index: number): number {
    return padding.top + channelHeight * (index + 0.5);
  }

  // Find the largest absolute voltage across all channels
  const maxVoltage = Math.max(
    0.1,
    ...traces.flatMap((trace) => trace.values.map((value) => Math.abs(value))),
  );

  function voltageToY(voltage: number, index: number): number {
    const baseline = getBaseline(index);

    const scale = (channelHeight * 0.4) / maxVoltage;

    return baseline - voltage * scale;
  }

  function generatePoints(values: number[], index: number): string {
    return values
      .map((value, i) => {
        const x = timeToX(times[i]);
        const y = voltageToY(value, index);

        return `${x},${y}`;
      })
      .join(" ");
  }

  return (
    <div className="flex h-full flex-col gap-2 px-4 py-3">
      {/* Graph header */}
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h2 className="text-sm font-medium text-zinc-200">EEG Waveforms</h2>

        <span className="font-mono text-xs text-blue-400">
          {currentTime} ms
        </span>

        <span className="font-mono text-xs text-zinc-400">
          ±{maxVoltage.toFixed(3)} µV
        </span>
      </div>

      {/* EEG graph */}
      <svg
        ref={svgRef}
        role="slider"
        tabIndex={0}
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
          if (event.isPrimary && event.currentTarget.hasPointerCapture(event.pointerId)) {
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
        aria-label={`EEG time cursor for T7, Cz and T8, stimulus onset ${timing.onset} ms`}
        className="min-h-0 w-full flex-1 cursor-crosshair touch-none select-none focus-visible:outline-blue-500"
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

        {/* Stimulus onset follows the same time scale as the signals. */}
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
          Onset {timing.onset} ms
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

            {/* Electrode label */}
            <text
              x={4}
              y={getBaseline(index)}
              fill={trace.color}
              fontSize={13}
              dominantBaseline="middle"
            >
              {trace.name}
            </text>

            {/* EEG signal */}
            <polyline
              points={generatePoints(trace.values, index)}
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
              cy={voltageToY(trace.values[currentTime - minTime], index)}
              r={3.5}
              fill={trace.color}
              stroke="#18181b"
              strokeWidth={1.5}
            />
          ))}
        </g>
      </svg>
    </div>
  );
}

export default WaveformViewer;
