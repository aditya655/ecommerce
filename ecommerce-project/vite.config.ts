import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset({ target: '19' })] })],
  server:{
    proxy:{
      '/api':{
        target: 'http://localhost:3000'
      },
      '/images':{
        target: 'http://localhost:3000'
      }
    }
  },

  build: {
    outDir: '../ecommerce-backend/dist'
  }
})
