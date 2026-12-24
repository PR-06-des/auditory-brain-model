import {
  channelColors,
  type ChannelSelectionProps,
} from "../utils/channelSelection";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import electrodePositions from "../data/electrode_positions.json";
import { channels } from "../utils/eeg";
import {
  voltageFade,
  voltageLimit,
  voltageToColor,
} from "../utils/voltageColour";

import { interpolateVoltage } from "../utils/interpolation";

interface ScalpMapProps extends ChannelSelectionProps {
  potentials: number[];
}

const mapSize = 300;

function ScalpMap({
  potentials,

  selectedChannels,
  onToggleChannel,
}: ScalpMapProps) {
  const [selectedChannel, setSelectedChannel] = useState("T7");
  const selectedVoltage = potentials[channels.indexOf(selectedChannel)];
  const center = mapSize / 2;
  const radius = 120;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const maxDistance = Math.max(
    ...Object.values(electrodePositions).map(({ x, y }) => Math.hypot(x, y)),
  );
  const scale = (radius - 8) / maxDistance;

  const electrodes = useMemo(
    () =>
      Object.entries(electrodePositions).map(([name, position]) => ({
        name,
        x: center + position.x * scale,
        y: center - position.y * scale,
        voltage: potentials[channels.indexOf(name)],
      })),
    [potentials, scale, center],
  );

  // Interpolate the current sample, including independent sources and noise.
  const field = useMemo(() => {
    const values = new Float64Array(mapSize * mapSize).fill(NaN);
    for (let y = 0; y < mapSize; y++) {
      for (let x = 0; x < mapSize; x++) {
        const dx = x + 0.5 - center;
        const dy = y + 0.5 - center;
        if (dx * dx + dy * dy > radius * radius) continue;
        values[y * mapSize + x] = interpolateVoltage(
          x + 0.5,
          y + 0.5,
          electrodes,
        );
      }
    }
    return values;
  }, [center, electrodes]);

  useLayoutEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;

    const frame = ctx.createImageData(mapSize, mapSize);
    for (let i = 0; i < field.length; i++) {
      if (Number.isNaN(field[i])) continue;
      const voltage = field[i];
      const fade = voltageFade(voltage);
      const offset = i * 4;
      frame.data[offset] = voltage >= 0 ? 255 : fade;
      frame.data[offset + 1] = fade;
      frame.data[offset + 2] = voltage < 0 ? 255 : fade;
      frame.data[offset + 3] = 255;
    }
    ctx.putImageData(frame, 0, 0);
  }, [field]);

  return (
    <div className="flex flex-col items-center justify-center p-4">
      <div className="relative aspect-square w-full max-w-sm">
        <canvas
          ref={canvasRef}
          width={mapSize}
          height={mapSize}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
        <svg viewBox="0 0 300 300" className="absolute inset-0 h-full w-full">
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="#a1a1aa"
            strokeWidth={1.5}
          />
          {/* Nose */}
          <path
            d="M130 32 L 150  12 L 170 32"
            fill="none"
            stroke="#a1a1aa"
            strokeWidth={1.5}
            strokeLinejoin="round"
          />
          {/* Left ear */}
          <path
            d="M 32 130 Q 15 120 18 150 Q 15 180 32 170"
            fill="none"
            stroke="#a1a1aa"
            strokeWidth={1.5}
          />

          {/* Right ear */}
          <path
            d="M 268 130 Q 285 120 282 150 Q 285 180 268 170"
            fill="none"
            stroke="#a1a1aa"
            strokeWidth={1.5}
          />
          {/* EEG electrodes */}
          {electrodes.map(({ name, x, y, voltage }) => {
            const visible = selectedChannels.includes(name);

            return (
              <g
                key={name}
                className="cursor-pointer"
                role="button"
                aria-label={`Show ${name} waveform`}
                aria-pressed={visible}
                tabIndex={0}
                onFocus={() => setSelectedChannel(name)}
                onPointerEnter={() => setSelectedChannel(name)}
                onClick={() => {
                  setSelectedChannel(name);
                  onToggleChannel(name);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    if (!event.repeat) onToggleChannel(name);
                  }
                }}
              >
                <title>
                  {name}: {voltage.toFixed(4)} µV
                </title>
                <circle cx={x} cy={y} r={8} fill="transparent" />
                {visible && (
                  <circle
                    cx={x}
                    cy={y}
                    r={6.5}
                    fill={channelColors[name]}
                    stroke="#18181b"
                    strokeWidth={1.5}
                    pointerEvents="none"
                  />
                )}
                <circle
                  cx={x}
                  cy={y}
                  r={visible ? 3 : selectedChannel === name ? 5 : 3}
                  fill={voltageToColor(voltage)}
                  stroke={selectedChannel === name ? "#09090b" : "#52525b"}
                  pointerEvents="none"
                />
              </g>
            );
          })}
        </svg>
      </div>
      <div className="mb-3 w-full text-xs tabular-nums text-zinc-300">
        <div className="h-1.5 rounded-sm bg-[linear-gradient(to_right,blue,white,red)]" />
        <div className="mt-1 flex justify-between">
          <span>−{voltageLimit} µV</span>
          <span>0</span>
          <span>+{voltageLimit} µV</span>
        </div>
      </div>
      <div className="flex w-full items-center justify-between text-xs">
        <select
          aria-label="Electrode"
          className="rounded bg-zinc-800 px-2 py-1 text-zinc-100"
          value={selectedChannel}
          onChange={(event) => setSelectedChannel(event.target.value)}
        >
          {channels.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="cursor-pointer rounded px-2 py-1 text-blue-400 hover:bg-zinc-800"
          onClick={() => onToggleChannel(selectedChannel)}
        >
          {selectedChannels.includes(selectedChannel)
            ? "Hide trace"
            : "Show trace"}
        </button>
        <output className="font-mono text-blue-400">
          {selectedVoltage.toFixed(4)} µV
        </output>
      </div>
    </div>
  );
}
export default ScalpMap;
