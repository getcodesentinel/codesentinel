import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  build: {
    modulePreload: false,
    assetsInlineLimit: 65536,
  },
  plugins: [react()],
});
