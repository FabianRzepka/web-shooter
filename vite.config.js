import { defineConfig } from "vite";
import { theme, licenses, weaponAssets } from "./build.mjs";
export default defineConfig(({ mode, command }) => {
  const hosted = command === "build";
  return {
    root: "src",
    base: "./",
    define: { __DEV__: JSON.stringify(!hosted) },
    build: {
      target: "es2022",
      outDir: "../dist",
      emptyOutDir: true,
      assetsInlineLimit: 0,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes("/node_modules/three/")) return "three";
            if (id.includes("/node_modules/@dimforge/")) return "rapier";
          },
        },
      },
    },
    server: { host: "127.0.0.1", port: 3000, strictPort: true },
    plugins: [
      weaponAssets(mode === "thumbs", hosted),
      {
        name: "outpost-shell",
        // CSS variables containing URLs resolve relative to the consuming stylesheet.
        enforce: "pre",
        transform(code, id) {
          if (hosted && id.endsWith("/src/style.css")) return theme(true) + code;
        },
        generateBundle() {
          this.emitFile({
            type: "asset",
            fileName: "licenses.txt",
            source: licenses(),
          });
        },
        transformIndexHtml: {
          order: "pre",
          handler(html) {
            return html
              .replace("/*css*/", () => hosted ? "" : theme())
              .replace(
                "</head>",
                '<link rel="stylesheet" href="/style.css"></head>',
              )
              .replace(
                /<script type="module">\s*\/\*js\*\/\s*<\/script>/,
                '<script type="module" src="/game.js"></script>',
              );
          },
        },
      },
    ],
  };
});
