// Runs the gate and the gate of the baseline in turns, and fails when the gate now takes a fifth longer.
// Both run on the same machine, because the machines of GitHub differ too much to compare seconds between them.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** The commit whose gate is quick enough. Move it when a slower gate is worth it, and say why. */
const BASELINE = "02f5a4d";
const LONGER_AT_MOST = 1.2;
const TURNS = 5;

if (spawnSync("git", ["cat-file", "-e", `${BASELINE}^{commit}`]).status !== 0) {
  console.error(`There is no commit ${BASELINE} here to compare with. Put one of your own in scripts/gate-time.mjs.`);
  process.exit(1);
}

const baseline = mkdtempSync(join(tmpdir(), "gate-baseline-"));
process.on("exit", () => execFileSync("git", ["worktree", "remove", "--force", baseline]));
process.on("SIGINT", () => process.exit(130));
execFileSync("git", ["worktree", "add", "--detach", baseline, BASELINE], { stdio: "ignore" });
execFileSync("npm", ["ci"], { cwd: baseline, stdio: "ignore" });

const times = { before: [], now: [] };
for (let turn = 0; turn < TURNS; turn += 1) {
  times.before.push(secondsOfGate(baseline));
  times.now.push(secondsOfGate("."));
}
const [before, now] = [median(times.before), median(times.now)];
console.log(`The gate takes ${now.toFixed(1)} s. That of the baseline takes ${before.toFixed(1)} s on the same machine.`);
if (now > before * LONGER_AT_MOST) {
  console.error("That is more than a fifth longer. Make a check quicker, or move the baseline in scripts/gate-time.mjs.");
  process.exitCode = 1;
}

function secondsOfGate(folder) {
  const start = performance.now();
  execFileSync("npm", ["run", "gate"], { cwd: folder, stdio: "ignore" });
  return (performance.now() - start) / 1000;
}

function median(values) {
  return values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)];
}
