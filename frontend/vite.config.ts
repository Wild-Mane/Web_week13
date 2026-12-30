import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default defineConfig(({ command, mode }) => {
  if (command === "build") {
    const url = loadEnv(mode, ".", "VITE_").VITE_API_URL;
    if (!url || new URL(url).origin !== url || !url.startsWith("https://")) {
      throw Error("Atur VITE_API_URL dengan origin HTTPS backend.");
    }
  }
  return { plugins: [react(), tailwind()] };
});
