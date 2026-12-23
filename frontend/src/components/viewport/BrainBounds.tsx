import { useLayoutEffect, useRef, type ReactNode } from "react";
import * as THREE from "three";

// Local head coordinates are in metres.
const padding = 0.005;
const armLength = 0.012;

interface BrainBoundsProps {
  children: ReactNode;
  visible: boolean;
}

function BrainBounds({ children, visible }: BrainBoundsProps) {
  const hemispheres = useRef<THREE.Group>(null);
  const brackets = useRef<THREE.BufferGeometry>(null);

  useLayoutEffect(() => {
    if (!hemispheres.current || !brackets.current) return;

    // Measure both meshes before the viewer applies its rotation and scale.
    const box = new THREE.Box3();
    for (const mesh of hemispheres.current.children) {
      if (!(mesh instanceof THREE.Mesh)) continue;
      const geometry = mesh.geometry;
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      box.union(geometry.boundingBox);
    }
    if (box.isEmpty()) return;
    box.expandByScalar(padding);

    // Three inward-facing line segments at each of the eight corners.
    const points: THREE.Vector3[] = [];
    for (const x of [box.min.x, box.max.x]) {
      for (const y of [box.min.y, box.max.y]) {
        for (const z of [box.min.z, box.max.z]) {
          const corner = new THREE.Vector3(x, y, z);
          for (const axis of ["x", "y", "z"] as const) {
            const end = corner.clone();
            end[axis] += corner[axis] === box.min[axis] ? armLength : -armLength;
            points.push(corner, end);
          }
        }
      }
    }
    brackets.current.setFromPoints(points);
    brackets.current.computeBoundingSphere();
  }, []);

  return (
    <>
      <group ref={hemispheres}>{children}</group>
      <lineSegments visible={visible}>
        <bufferGeometry ref={brackets} />
        <lineBasicMaterial
          color="#939ba8"
          transparent
          opacity={0.72}
          depthWrite={false}
          toneMapped={false}
        />
      </lineSegments>
    </>
  );
}

export default BrainBounds;
