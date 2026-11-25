import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "KNOWHUB_");
  const target = env.KNOWHUB_API_TARGET ?? "http://127.0.0.1:18080";
  const server = {
    host: "127.0.0.1",
    port: Number(env.KNOWHUB_WEB_PORT ?? "18082"),
    strictPort: true,
    proxy: {
      "/api": { target }
    }
  };
  return {
    plugins: [react()],
    server,
    preview: server,
    resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } }
  };
});
