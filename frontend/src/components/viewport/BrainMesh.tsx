import { useMemo, useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import type { DisplaySettings } from "../controls/DisplayControls";

interface BrainMeshProps {
  hemisphere: "lh" | "rh";
  display: DisplaySettings;
  showHighlight: boolean;
  planes: THREE.Plane[];
}

const binaryLoader = new THREE.FileLoader<ArrayBuffer>();

binaryLoader.setResponseType("arraybuffer");

function BrainMesh({
  hemisphere,
  display,
  showHighlight,
  planes,
}: BrainMeshProps) {
  const [positionBuffer, indexBuffer, hgIndexBuffer] = useLoader(binaryLoader, [
    `/models/${hemisphere}_positions.bin`,
    `/models/${hemisphere}_indices.bin`,
    `/models/${hemisphere}_hg_indices.bin`,
  ]);

  const geometry = useMemo(() => {
    const positions = new Float32Array(positionBuffer);
    const indices = new Uint32Array(indexBuffer);

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    geometry.setIndex(new THREE.BufferAttribute(indices, 1));

    geometry.computeVertexNormals();

    return geometry;
  }, [positionBuffer, indexBuffer]);

  // The atlas triangles reference the original pial vertices.
  const hgGeometry = useMemo(() => {
    const hg = new THREE.BufferGeometry();
    hg.setAttribute("position", geometry.getAttribute("position"));
    hg.setAttribute("normal", geometry.getAttribute("normal"));
    hg.setIndex(new THREE.BufferAttribute(new Uint32Array(hgIndexBuffer), 1));
    return hg;
  }, [geometry, hgIndexBuffer]);

  const isWireframe = display.mode === "Wireframe";
  const isXRay = display.mode === "X-Ray";

  const target = isXRay ? display.opacity * 0.25 : display.opacity;
  const material = useRef<THREE.MeshStandardMaterial>(null);
  const depthMesh = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    const surface = material.current;
    if (!surface || !depthMesh.current) return;

    const next = THREE.MathUtils.damp(surface.opacity, target, 18, delta);
    surface.opacity = Math.abs(next - target) < 0.001 ? target : next;
    depthMesh.current.visible = surface.opacity > 0;
  });

  return (
    <>
      {/* Both hemispheres write depth before either blends its visible surface. */}
      <mesh ref={depthMesh} geometry={geometry} renderOrder={-1}>
        <meshBasicMaterial
          clippingPlanes={planes}
          wireframe={isWireframe}
          transparent
          colorWrite={false}
          depthWrite
        />
      </mesh>
      <mesh geometry={geometry}>
        <meshStandardMaterial
          clippingPlanes={planes}
          ref={material}
          color={isXRay ? "#93c5fd" : "#aeb3bd"}
          roughness={0.72}
          metalness={0}
          wireframe={isWireframe}
          transparent
          depthWrite={false}
        />
      </mesh>

      {/* The opaque region remains visible as the surrounding cortex fades. */}
      <mesh geometry={hgGeometry} visible={showHighlight}>
        <meshStandardMaterial
          clippingPlanes={planes}
          color="#2563eb"
          emissive="#1d4ed8"
          emissiveIntensity={0.4}
          roughness={0.6}
          metalness={0}
          side={THREE.DoubleSide}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>
    </>
  );
}

export default BrainMesh;
