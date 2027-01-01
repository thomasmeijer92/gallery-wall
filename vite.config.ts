import react from "@vitejs/plugin-react";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  base: "./",
  plugins: [react()],
  test: {
    /** Starting a fresh worker for every file cost a third of the time of all tests. */
    isolate: false,
    unstubGlobals: true,
    /** A change in one of these can touch any test, so it runs them all, also with --changed. */
    forceRerunTriggers: [
      ...configDefaults.forceRerunTriggers,
      "**/package-lock.json",
      "**/tsconfig.json",
      "**/scripts/**",
      "**/*.fixture.ts",
    ],
  },
});
