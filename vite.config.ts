import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    port: 5180,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
            return 'vendor-react';
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'vendor-icons';
          }
          if (id.includes('src/data/lessonGuides.json')) return 'data-guides';
          if (id.includes('src/data/sheetTracks.json')) return 'data-sheet-tracks';
          if (id.includes('src/data/extraTracks.json')) return 'data-extra-tracks';
          if (id.includes('src/data/clozeGames.json')) return 'data-cloze';
          if (id.includes('src/data/recallKeys.json')) return 'data-recall';
          if (id.includes('src/data/quizzesCore.json')) return 'data-quizzes';
          if (id.includes('src/data/companyPacks.json')) return 'data-companies';
          if (id.includes('src/data/cvVault.json')) return 'data-cv';
        },
      },
    },
  },
})
