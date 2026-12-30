import { solveLayout, type LayoutRequest } from "./solve";

self.onmessage = ({ data }: MessageEvent<LayoutRequest>) => self.postMessage(solveLayout(data));
