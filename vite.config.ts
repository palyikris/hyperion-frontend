import { configDefaults, defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { loadEnv } from "vite";
import { createDevApiProxy } from "./config/devApiProxy";

// https://vite.dev/config/
export default defineConfig(({ command, mode, isPreview }) => {
  const env = loadEnv(mode, process.cwd(), ["VITE_", "DEV_API_"]);
  const apiBaseUrl = env.VITE_API_BASE_URL || "http://localhost:8000/api";
  const proxyApi = command === "serve" && !isPreview && mode !== "test" && /^https?:\/\//.test(apiBaseUrl);

  return {
    envPrefix: ["VITE_", "CARTO_"],
    plugins: [react(), tailwindcss()],
    // Keep browser requests on localhost during development, including cookies
    // and upload WebSockets. Production builds retain their configured API URL.
    define: proxyApi ? { "import.meta.env.VITE_API_BASE_URL": JSON.stringify("/api") } : undefined,
    server: {
      proxy: proxyApi ? { "^/api(?:/|$|\\?)": createDevApiProxy(apiBaseUrl, env.DEV_API_ORIGIN) } : undefined,
    },
    test: {
      globals: true,
      environment: "jsdom",
      setupFiles: "./src/setupTests.ts",
      css: true,
      exclude: [...configDefaults.exclude, "**/tests/**"],
    },
  };
});
