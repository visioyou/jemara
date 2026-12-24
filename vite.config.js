import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Frontend Jemara (React JavaScript) di-build Vite ke folder dist/.
// Saat pengembangan, permintaan /actions dan /uploads diteruskan ke
// server Bun di port 3001.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      "/actions": "http://localhost:3001",
      "/uploads": "http://localhost:3001",
    },
  },
});
