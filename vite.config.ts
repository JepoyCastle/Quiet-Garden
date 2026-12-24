import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // GitHub project pages live under /<repo>/, so assets have to be relative there.
  base: process.env.GITHUB_PAGES === 'true' ? './' : '/',
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      // React rarely changes and the drawings do, so each gets a file of its own.
      output: { codeSplitting: { groups: [{ name: 'react', test: /node_modules/ }] } },
    },
  },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
})
