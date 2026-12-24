import { Canvas } from "@react-three/fiber";
import { OrbitControls, GizmoHelper, GizmoViewport } from "@react-three/drei";

import BrainBounds from "./BrainBounds";
import BrainMesh from "./BrainMesh";
import { Suspense, useState, useMemo } from "react";
import type { Hemisphere } from "../controls/SourceControls";
import type { DisplaySettings } from "../controls/DisplayControls";

import DipoleArrow from "./DipoleArrow";
import { useLoader } from "@react-three/fiber";
import * as THREE from "three";
import type { Orientation } from "../controls/SourceControls";

import ScalpMesh from "./ScalpMesh";
import ElectrodeMontage from "./ElectrodeMontage";
import type { ChannelSelectionProps } from "../../utils/channelSelection";

import { CameraMenu, CameraPreset, type CameraRequest } from "./CameraMenu";
interface DipoleProps {
  hemisphere: Hemisphere;
  left: { orientation: Orientation; amplitude: number };
  right: { orientation: Orientation; amplitude: number };
}
interface BrainViewerProps extends DipoleProps, ChannelSelectionProps {
  display: DisplaySettings;
  voltages: number[];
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

function AuditoryDipoles({ hemisphere, left, right }: DipoleProps) {
  const dipoles = useLoader(dipoleLoader, "/models/auditory_dipoles.json");

  return (
    <>
      {(hemisphere === "Both" || hemisphere === "Left") && (
        <DipoleArrow position={dipoles.left.position} {...left} />
      )}
      {(hemisphere === "Both" || hemisphere === "Right") && (
        <DipoleArrow position={dipoles.right.position} {...right} />
      )}
    </>
  );
}

function BrainViewer({
  selectedChannels,
  onToggleChannel,
  display,
  hemisphere,
  left,
  right,
  voltages,
}: BrainViewerProps) {
  const [request, choose] = useState<CameraRequest>({ view: "Reset" });
  const { clip, offset, flip } = display;
  const planes = useMemo(() => {
    if (clip === "Off") return [];
    // Head metres -> world: (14x, 14z - .79, -14y + .19).
    const normal =
      clip === "Sagittal"
        ? new THREE.Vector3(1, 0, 0)
        : clip === "Coronal"
          ? new THREE.Vector3(0, 0, -1)
          : new THREE.Vector3(0, 1, 0);
    const constant =
      -normal.dot(new THREE.Vector3(0, -0.79, 0.19)) - offset * 0.014;
    const plane = new THREE.Plane(normal, constant);
    return [flip ? plane.negate() : plane];
  }, [clip, offset, flip]);
  return (
    <main
      id="viewport"
      className="relative col-start-2 row-start-2 min-h-0 min-w-0"
    >
      <CameraMenu choose={choose} />
      <Canvas
        gl={{ preserveDrawingBuffer: true }}
        onCreated={({ gl }) => {
          gl.localClippingEnabled = true;
        }}
        camera={{ position: [4, 3, 5], fov: 45 }}
      >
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
                planes={planes}
                hemisphere="lh"
                display={display}
                showHighlight={hemisphere === "Both" || hemisphere === "Left"}
              />
              <BrainMesh
                planes={planes}
                hemisphere="rh"
                display={display}
                showHighlight={hemisphere === "Both" || hemisphere === "Right"}
              />
            </BrainBounds>
            {display.showScalp && (
              <Suspense fallback={null}>
                <ScalpMesh
                  planes={planes}
                  opacity={display.scalpOpacity}
                  voltages={display.heatmap ? voltages : undefined}
                />
              </Suspense>
            )}
            {display.showElectrodes && (
              <ElectrodeMontage
                voltages={voltages}
                colorByVoltage={display.voltageColors}
                showLabels={display.showElectrodeLabels}
                selectedChannels={selectedChannels}
                onToggleChannel={onToggleChannel}
              />
            )}
            <AuditoryDipoles
              hemisphere={hemisphere}
              left={left}
              right={right}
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
        <CameraPreset request={request} />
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
