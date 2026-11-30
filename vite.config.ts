import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import fs from 'fs';

/**
 * Generates .nojekyll and 404.html in dist/ automatically on build
 * so GitHub Pages serves the SPA without path or underscore issues.
 */
function githubPagesSpaPlugin(): Plugin {
  return {
    name: 'github-pages-spa',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      const indexFile = path.join(distDir, 'index.html');
      const notFoundFile = path.join(distDir, '404.html');
      const noJekyllFile = path.join(distDir, '.nojekyll');

      if (fs.existsSync(indexFile)) {
        fs.copyFileSync(indexFile, notFoundFile);
        fs.writeFileSync(noJekyllFile, '');
      }
    },
  };
}

export default defineConfig({
  // Relative base path ensures assets work on any GitHub Pages repository URL
  base: './',
  plugins: [react(), tailwindcss(), githubPagesSpaPlugin()],
  resolve: {
    preserveSymlinks: true,
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-supabase': ['@supabase/supabase-js'],
          'vendor-icons': ['lucide-react'],
        },
      },
    },
  },
});
