import { defineConfig } from "vite";
import { font } from "./build.mjs";
export default defineConfig({
  root: "src",
  define: { __DEV__: "true" },
  server: { host: "127.0.0.1", port: 3000, strictPort: true },
  plugins: [
    {
      name: "outpost-dev",
      transformIndexHtml: {
        order: "pre",
        handler(html) {
          return html
            .replace(
              "/*css*/",
              () =>
                font("barlow", 700) +
                font("barlow-condensed", 800, "italic") +
                font("barlow-condensed", 700),
            )
            .replace(
              "</head>",
              '<link rel="stylesheet" href="/style.css"></head>',
            )
            .replace(
              /<script>\s*\/\*js\*\/\s*<\/script>/,
              '<script type="module" src="/game.js"></script>',
            );
        },
      },
    },
  ],
});
