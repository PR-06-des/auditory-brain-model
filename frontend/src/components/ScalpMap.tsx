import { useEffect, useMemo, useRef, useState } from "react";
import electrodePositions from "../data/electrode_positions.json";
import { channels } from "../utils/eeg";
import { voltageFade, voltageLimit, voltageToColor } from "../utils/voltageColour";

import { interpolateVoltage } from "../utils/interpolation";

interface ScalpMapProps {
  potentials: number[];
}

function ScalpMap({ potentials }: ScalpMapProps) {
  const [selectedChannel, setSelectedChannel] = useState("T7");
  const selectedVoltage = potentials[channels.indexOf(selectedChannel)];
  const center = 150;
  const radius = 120;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const maxDistance = Math.max(
    ...Object.values(electrodePositions).map(({ x, y }) => Math.hypot(x, y)),
  );
  const scale = (radius - 8) / maxDistance;

  const electrodes = useMemo(
    () => Object.entries(electrodePositions).map(([name, position]) => ({
      name,
      x: center + position.x * scale,
      y: center - position.y * scale,
      voltage: potentials[channels.indexOf(name)],
    })),
    [potentials, scale],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    // Use the SVG coordinate system and leave pixels outside the head transparent.
    const frame = ctx.createImageData(canvas.width, canvas.height);
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        const dx = x + 0.5 - center;
        const dy = y + 0.5 - center;
        if (dx * dx + dy * dy > radius * radius) continue;

        const voltage = interpolateVoltage(x + 0.5, y + 0.5, electrodes);
        const fade = voltageFade(voltage);
        const offset = (y * canvas.width + x) * 4;
        // Write red, green, blue and opacity directly, then paint once per frame.
        frame.data[offset] = voltage >= 0 ? 255 : fade;
        frame.data[offset + 1] = fade;
        frame.data[offset + 2] = voltage < 0 ? 255 : fade;
        frame.data[offset + 3] = 255;
      }
    }
    ctx.putImageData(frame, 0, 0);
  }, [electrodes]);

  return (
    <div className="flex flex-col items-center justify-center p-4">
      <div className="relative aspect-square w-full max-w-sm">
        <canvas
          ref={canvasRef}
          width={300}
          height={300}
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
            return (
              <g
                key={name}
                className="cursor-crosshair"
                onPointerEnter={() => setSelectedChannel(name)}
                onClick={() => setSelectedChannel(name)}
              >
                <title>
                  {name}: {voltage.toFixed(4)} µV
                </title>
                <circle cx={x} cy={y} r={8} fill="transparent" />
                <circle
                  cx={x}
                  cy={y}
                  r={selectedChannel === name ? 5 : 3}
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
        <output className="font-mono text-blue-400">
          {selectedVoltage.toFixed(4)} µV
        </output>
      </div>
    </div>
  );
}
export default ScalpMap;
