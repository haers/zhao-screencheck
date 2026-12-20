import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
  appType: "mpa",
  preview: { headers: { "Cache-Control": "no-cache" } },
  base: "./",
  plugins: [
    tailwindcss(),
    {
      name: "screencheck-preview-entry",
      configurePreviewServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url === "/preview.html") req.url = "/index.html";
          next();
        });
      },
    },
  ],
  build: { modulePreload: false },
});
