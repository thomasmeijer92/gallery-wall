import { bakeLight, type LightQuestion } from "./bake";

self.onmessage = ({ data }: MessageEvent<LightQuestion>) => {
  const answer = bakeLight(data);
  self.postMessage(answer, { transfer: [answer.light.buffer] });
};
