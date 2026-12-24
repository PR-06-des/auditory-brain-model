import { useMemo, useLayoutEffect, useRef } from "react";
import { useLoader } from "@react-three/fiber";
import {
  BufferAttribute,
  BufferGeometry,
  FileLoader,
  Color,
  type Plane,
} from "three";
import { channels } from "../../utils/eeg";
import { voltageToColor } from "../../utils/voltageColour";
import { montageLoader, montageUrl } from "./montage";

const loader = new FileLoader<ArrayBuffer>();
loader.setResponseType("arraybuffer");

function SurfaceField({
  positions,
  voltages,
}: {
  positions: Float32Array;
  voltages: number[];
}) {
  const { electrodes } = useLoader(montageLoader, montageUrl);
  // Static inverse squared distances in head space. Only voltages change at playback.
  const weights = useMemo(() => {
    const points = channels.map(
      (name) => electrodes.find((e) => e.name === name)!.position,
    );
    const result = new Float32Array((positions.length / 3) * points.length);
    for (let i = 0; i < positions.length; i += 3) {
      let sum = 0;
      const start = (i / 3) * points.length;
      points.forEach(([x, y, z], c) => {
        const d2 =
          (x - positions[i]) ** 2 +
          (y - positions[i + 1]) ** 2 +
          (z - positions[i + 2]) ** 2;
        const w = 1 / Math.max(d2, 1e-14);
        result[start + c] = w;
        sum += w;
      });
      for (let j = 0; j < points.length; j++) result[start + j] /= sum;
    }
    return result;
  }, [positions, electrodes]);
  const attribute = useRef<BufferAttribute>(null);
  const colors = useMemo(() => new Float32Array(positions.length), [positions]);
  useLayoutEffect(() => {
    if (!attribute.current) return;
    const data = attribute.current.array;
    const color = new Color();
    for (let i = 0; i < data.length; i += 3) {
      let v = 0;
      for (let c = 0; c < voltages.length; c++)
        v += weights[(i / 3) * voltages.length + c] * voltages[c];
      color.setStyle(voltageToColor(v)).toArray(data, i);
    }
    attribute.current.needsUpdate = true;
  }, [weights, voltages, colors]);
  return (
    <bufferAttribute
      ref={attribute}
      attach="attributes-color"
      args={[colors, 3]}
    />
  );
}

export default function ScalpMesh({
  opacity,
  voltages,
  planes,
}: {
  opacity: number;
  voltages?: number[];
  planes: Plane[];
}) {
  const [positions, indices] = useLoader(loader, [
    "/models/scalp_positions.bin",
    "/models/scalp_indices.bin",
  ]);
  const surface = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(positions), 3),
    );
    g.setIndex(new BufferAttribute(new Uint32Array(indices), 1));
    g.computeVertexNormals();
    return g;
  }, [positions, indices]);
  return (
    <mesh name="BEM outer skin" renderOrder={2} raycast={() => null}>
      <bufferGeometry attributes={surface.attributes} index={surface.index}>
        {voltages && (
          <SurfaceField
            positions={surface.attributes.position.array as Float32Array}
            voltages={voltages}
          />
        )}
      </bufferGeometry>
      {voltages ? (
        <meshBasicMaterial
          vertexColors
          toneMapped={false}
          transparent
          opacity={opacity}
          depthWrite={false}
          clippingPlanes={planes}
        />
      ) : (
        <meshStandardMaterial
          color="#91b7df"
          roughness={0.75}
          transparent
          opacity={opacity}
          depthWrite={false}
          clippingPlanes={planes}
        />
      )}
    </mesh>
  );
}
