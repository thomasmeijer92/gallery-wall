// Runs every check at the same time and says how long each one took. It fails when one of them fails.
// "npm run gate -- --since main" runs only the tests that the changes since main can reach.
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { delimiter, resolve } from "node:path";
import { yardstick } from "./yardstick.mjs";

const { scripts } = JSON.parse(readFileSync("package.json", "utf8"));
const [flag, branch] = process.argv.slice(2);
if (flag && (flag !== "--since" || !branch)) throw new Error("Use npm run gate, or npm run gate -- --since <branch>");

const checks = {
  types: scripts.typecheck,
  tests: branch ? `${scripts.test} --changed ${branch}` : scripts.test,
  build: scripts.build,
};
const env = { ...process.env, PATH: [resolve("node_modules/.bin"), process.env.PATH].join(delimiter) };

const start = performance.now();
const results = await Promise.all(Object.entries(checks).map(([name, command]) => run(name, command)));
for (const { name, passed, seconds } of results) {
  console.log(`${passed ? "passed" : "FAILED"}  ${name}  ${seconds.toFixed(1)} s`);
}
process.exitCode = results.every(({ passed }) => passed) ? 0 : 1;

/** Keeps the output together until the check is done, so the checks do not talk through each other. */
function run(name, command) {
  const start = performance.now();
  return new Promise((done) => {
    const child = spawn(command, { shell: true, env });
    const output = [];
    child.stdout.on("data", (text) => output.push(text));
    child.stderr.on("data", (text) => output.push(text));
    child.on("close", (code) => {
      console.log(`${Buffer.concat(output).toString().trim()}\n`);
      done({ name, passed: code === 0, seconds: (performance.now() - start) / 1000 });
    });
  });
}

const seconds = (performance.now() - start) / 1000;
if (process.env.CI) {
  const measures = [await yardstick(), await yardstick(), await yardstick()];
  console.log(`gate ${seconds.toFixed(2)} s, yardstick ${measures.map((measure) => measure.toFixed(3)).join(" ")} s`);
}
