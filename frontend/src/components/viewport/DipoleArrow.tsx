import type { Orientation } from "../controls/SourceControls";

interface DipoleArrowProps {
  position: [number, number, number];
  orientation: Orientation;
  amplitude: number;
}

// Cylinder and cone geometries point along local +Y by default.
const rotations: Record<Orientation, [number, number, number]> = {
  X: [0, 0, -Math.PI / 2],
  Y: [0, 0, 0],
  Z: [Math.PI / 2, 0, 0],
};

// Draw after the cortex so folds never hide the dipole direction.
const overlay = {
  transparent: true,
  depthTest: false,
  depthWrite: false,
  toneMapped: false,
};

function DipoleArrow({ position, orientation, amplitude }: DipoleArrowProps) {
  if (amplitude === 0) return null;

  // Flip local Y before rotating into the selected head axis.
  const direction = Math.sign(amplitude);
  const length = Math.abs(amplitude) * 0.015;
  const headLength = Math.min(0.011, length * 0.4);
  const shaftLength = length - headLength;
  const radius = Math.min(0.0014, length * 0.09);

  return (
    <group
      position={position}
      rotation={rotations[orientation]}
      scale={[1, direction, 1]}
      renderOrder={10}
    >
      <mesh position={[0, shaftLength / 2, 0]} scale={[radius, shaftLength, radius]}>
        <cylinderGeometry args={[1, 1, 1, 24]} />
        <meshBasicMaterial {...overlay} color="#22d3ee" />
      </mesh>
      <mesh
        position={[0, shaftLength + headLength / 2, 0]}
        scale={[radius * 2.8, headLength, radius * 2.8]}
        renderOrder={1}
      >
        <coneGeometry args={[1, 1, 32]} />
        <meshBasicMaterial {...overlay} color="#67f3ff" />
      </mesh>
      <mesh scale={radius * 1.65} renderOrder={2}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshBasicMaterial {...overlay} color="#dcfcff" />
      </mesh>
    </group>
  );
}

export default DipoleArrow;
