import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // La página siempre habla con su mismo origen; en desarrollo Vite reenvía al servidor.
    proxy: { '/socket.io': { target: 'http://localhost:3001', ws: true } },
  },
});
