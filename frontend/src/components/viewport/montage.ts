import { FileLoader } from "three";
interface MontageData {
  coordinateSystem: "head";
  units: "m";
  electrodes: { name: string; position: [number, number, number] }[];
}
export const montageLoader = new FileLoader<MontageData>();
montageLoader.setResponseType("json");
export const montageUrl = "/models/electrode_positions_3d.json";
