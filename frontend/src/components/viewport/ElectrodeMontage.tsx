import { useState } from "react";
import { Html, useCursor } from "@react-three/drei";
import { useLoader, useThree } from "@react-three/fiber";
import { SphereGeometry } from "three";
import {
  channelColors,
  type ChannelSelectionProps,
} from "../../utils/channelSelection";

import { montageLoader, montageUrl } from "./montage";
import { channels } from "../../utils/eeg";
import { voltageToColor } from "../../utils/voltageColour";
// Shared by the visible spheres and their larger pointer targets. Radius is in head-space metres.
const markerGeometry = new SphereGeometry(0.0025, 16, 12);
const markerColor = "#5685b7";

interface ElectrodeMontageProps extends ChannelSelectionProps {
  showLabels: boolean;
  voltages: number[];
  colorByVoltage: boolean;
}

export default function ElectrodeMontage({
  showLabels,
  voltages,
  colorByVoltage,
  selectedChannels,
  onToggleChannel,
}: ElectrodeMontageProps) {
  const { electrodes } = useLoader(montageLoader, montageUrl);

  const [hovered, setHovered] = useState<string | null>(null);
  const canvas = useThree((state) => state.gl.domElement);
  useCursor(hovered !== null, "pointer", "auto", canvas);

  return (
    <group name="BioSemi 64">
      {electrodes.map(({ name, position }) => {
        const selected = selectedChannels.includes(name);
        const voltage = voltages[channels.indexOf(name)];
        const color = colorByVoltage
          ? voltageToColor(voltage)
          : selected
            ? channelColors[name]
            : markerColor;
        return (
          <mesh
            key={name}
            geometry={markerGeometry}
            name={name}
            position={position}
            scale={1.5}
            onPointerOver={(event) => {
              event.stopPropagation();
              if (event.buttons === 0 && event.pointerType !== "touch") {
                setHovered(name);
              }
            }}
            onPointerOut={() =>
              setHovered((prev) => (prev === name ? null : prev))
            }
            onClick={(event) => {
              event.stopPropagation();
              if (event.delta <= 3) onToggleChannel(name);
            }}
          >
            {/* Keep the hit area larger than the visible electrode. */}
            <meshBasicMaterial visible={false} />
            <mesh
              geometry={markerGeometry}
              scale={selected || hovered === name ? 0.92 : 0.55}
              raycast={() => null}
            >
              <meshStandardMaterial
                color={color}
                toneMapped={!colorByVoltage}
                roughness={0.32}
                metalness={0.12}
                emissive={color}
                emissiveIntensity={
                  hovered === name
                    ? 0.38
                    : selected
                      ? 0.18
                      : colorByVoltage
                        ? 0.25
                        : 0.035
                }
              />
            </mesh>
            {showLabels && hovered === name && (
              <Html
                center
                wrapperClass="pointer-events-none"
                zIndexRange={[10, 1]}
              >
                <div
                  role="tooltip"
                  className="pointer-events-none flex -translate-y-6 items-center gap-1.5 rounded border border-zinc-700 bg-zinc-950/95 px-2 py-1 font-mono text-xs text-zinc-100 shadow-sm select-none"
                >
                  <span
                    className="size-1.5 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  {name} {voltage.toFixed(3)} µV
                </div>
              </Html>
            )}
          </mesh>
        );
      })}
    </group>
  );
}
