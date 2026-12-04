import { defineConfig } from "vite";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: process.env.GITHUB_PAGES === "true" ? "/echoes-website/" : "/",
  build: {
    rollupOptions: {
      input: {
        game: resolve(projectRoot, "index.html"),
        characterLab: resolve(projectRoot, "character-lab.html")
      }
    }
  }
});
