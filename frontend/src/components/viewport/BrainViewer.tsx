import { Suspense } from "react";
import { Canvas, useLoader } from "@react-three/fiber";
import { OrbitControls, GizmoHelper, GizmoViewport } from "@react-three/drei";
import * as THREE from "three";
import type { Hemisphere, Orientation } from "../controls/SourceControls";
import type { DisplaySettings } from "../controls/DisplayControls";
import BrainBounds from "./BrainBounds";
import BrainMesh from "./BrainMesh";
import DipoleArrow from "./DipoleArrow";

interface BrainViewerProps {
  display: DisplaySettings;
  hemisphere: Hemisphere;
  orientation: Orientation;
  amplitude: number;
}

interface DipoleData {
  coordinateSystem: string;
  units: string;

  left: {
    vertex: number;
    position: [number, number, number];
  };

  right: {
    vertex: number;
    position: [number, number, number];
  };
}

const dipoleLoader = new THREE.FileLoader<DipoleData>();
dipoleLoader.setResponseType("json");

function AuditoryDipoles({
  hemisphere,
  orientation,
  amplitude,
}: Omit<BrainViewerProps, "display">) {
  const dipoles = useLoader(dipoleLoader, "/models/auditory_dipoles.json");

  return (
    <>
      {(hemisphere === "Both" || hemisphere === "Left") && (
        <DipoleArrow
          position={dipoles.left.position}
          orientation={orientation}
          amplitude={amplitude}
        />
      )}
      {(hemisphere === "Both" || hemisphere === "Right") && (
        <DipoleArrow
          position={dipoles.right.position}
          orientation={orientation}
          amplitude={amplitude}
        />
      )}
    </>
  );
}

function BrainViewer({
  display,
  hemisphere,
  orientation,
  amplitude,
}: BrainViewerProps) {
  return (
    <main className="col-start-2 row-start-2 min-h-0 min-w-0">
      <Canvas camera={{ position: [4, 3, 5], fov: 45 }}>
        <color attach="background" args={["#101114"]} />

        {/* Ambient lighting */}
        <ambientLight intensity={0.35} />

        {/* Key light */}
        <directionalLight
          position={[5, 8, 5]}
          intensity={2.2}
          color="#ffffff"
        />

        {/* Fill light */}
        <directionalLight
          position={[-5, 2, 3]}
          intensity={0.8}
          color="#dbeafe"
        />

        {/* Rim light */}
        <directionalLight
          position={[0, 3, -5]}
          intensity={1.5}
          color="#bfdbfe"
        />

        <Suspense fallback={null}>
          <group
            rotation={[-Math.PI / 2, 0, 0]}
            scale={14}
            position={[0, -0.79, 0.19]}
          >
            <BrainBounds visible={display.showBounds}>
              <BrainMesh
                hemisphere="lh"
                display={display}
                showHighlight={hemisphere === "Both" || hemisphere === "Left"}
              />
              <BrainMesh
                hemisphere="rh"
                display={display}
                showHighlight={hemisphere === "Both" || hemisphere === "Right"}
              />
            </BrainBounds>
            <AuditoryDipoles
              hemisphere={hemisphere}
              orientation={orientation}
              amplitude={amplitude}
            />
          </group>
        </Suspense>

        {display.showGizmo && (
          <GizmoHelper alignment="top-right" margin={[65, 65]}>
            <GizmoViewport
              axisColors={["#e05252", "#63bf73", "#4285ff"]}
              labelColor="white"
            />
          </GizmoHelper>
        )}
        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.08}
          minDistance={2.5}
          maxDistance={20}
        />
      </Canvas>
    </main>
  );
}

export default BrainViewer;
