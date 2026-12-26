import { defineConfig } from 'vite';
// Relative base: the same build runs from a site root, a sub-path or a preview host.
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 1500, assetsInlineLimit: 0 }, server: { port: 5173 } });
