import { once } from "node:events";
import { availableParallelism } from "node:os";
import { isMainThread, Worker } from "node:worker_threads";

/** Seconds that a fixed piece of work takes on this machine with all its cores busy, as they are during the gate. */
export async function yardstick() {
  const start = performance.now();
  await Promise.all(
    Array.from({ length: availableParallelism() }, () => once(new Worker(new URL(import.meta.url)), "exit")),
  );
  return (performance.now() - start) / 1000;
}

/** Sorting, text, and lookups: what the checks spend most of their time on too. */
function work() {
  for (let round = 0; round < 6; round += 1) {
    const words = Array.from({ length: 30_000 }, (_, i) => (Math.imul(i + round, 0x9e3779b1) >>> 0).toString(36));
    const lengths = new Map(words.toSorted().map((word, i) => [word, word.length + i]));
    JSON.parse(JSON.stringify([...lengths]));
  }
}

if (!isMainThread) work();
