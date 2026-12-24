import { useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import { Vector3 } from "three";
import type { OrbitControls } from "three-stdlib";

const views = {
  Reset: [4, 3, 5],
  Anterior: [0, 0, -1],
  Posterior: [0, 0, 1],
  Left: [-1, 0, 0],
  Right: [1, 0, 0],
  Superior: [0, 1, 0],
};
type View = keyof typeof views;
export interface CameraRequest {
  view: View;
}

export function CameraPreset({ request }: { request: CameraRequest }) {
  const controls = useThree((s) => s.controls) as OrbitControls | null;
  useLayoutEffect(() => {
    if (!controls) return;
    const camera = controls.object;
    controls.reset();
    controls.target.set(0, 0, 0);
    camera.position
      .set(...(views[request.view] as [number, number, number]))
      .normalize()
      .multiplyScalar(request.view === "Reset" ? Math.sqrt(50) : 5.8);
    // A tiny posterior offset keeps anterior at the top in the superior view.
    if (request.view === "Superior") camera.position.setZ(0.001);
    camera.lookAt(new Vector3());
    controls.update();
  }, [controls, request]);
  return null;
}

export function CameraMenu({ choose }: { choose: (v: CameraRequest) => void }) {
  return (
    <select
      aria-label="Camera preset"
      value=""
      onChange={(e) => choose({ view: e.target.value as View })}
      className="absolute top-3 left-3 z-10 rounded border border-zinc-700 bg-zinc-900/90 px-2 py-1 text-xs"
    >
      <option disabled value="">
        View
      </option>
      {Object.keys(views).map((v) => (
        <option key={v}>{v}</option>
      ))}
    </select>
  );
}
