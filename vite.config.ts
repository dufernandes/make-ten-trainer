import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
// the tests go through every task of every kind, which is slow on small CI machines
export default defineConfig({ base: "./", plugins: [viteSingleFile()], test: { testTimeout: 120_000 } });
