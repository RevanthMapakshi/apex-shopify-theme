import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Existing Shopify fallback image filenames (keep stable between builds).
const fallbackImages = {
  '01_gothic_rose_male_front.jpg': 'index3.jpg',
  '02_gothic_rose_male_back.jpg': 'index2.jpg',
  '04_imperial_dragon_female_front.jpg': 'index4.jpg',
  '06_the_arc_originals_sneaker.jpg': 'index5.jpg',
  '08_oversized_tees_duo.jpg': 'index6.jpg',
  '09_accessories_cap.jpg': 'index.jpg',
};

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
  },
  build: {
    outDir: 'assets',
    emptyOutDir: false,
    rollupOptions: {
      input: 'src/main.jsx',
      output: {
        inlineDynamicImports: true,
        entryFileNames: 'index.js',
        assetFileNames: info => {
          const original = (info.originalFileNames || info.names || [info.name])
            .map(name => name?.split('/').pop()).find(name => fallbackImages[name]);
          return fallbackImages[original] || 'index.[ext]';
        },
      },
    },
  },
});
