import { defineConfig } from "tsdown";

export default defineConfig({
  entry: "./src/index.ts",
  format: ["esm", "cjs"],
  outDir: "./dist",
  clean: true,
  dts: true,
  fixedExtension: true,
  // Keep @sentimail/shared-types external — re-export types, let consumers resolve
});
