import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // GitHub project pages live under /<repo>/, so assets have to be relative there.
  base: process.env.GITHUB_PAGES === 'true' ? './' : '/',
  plugins: [react(), tailwindcss()],
  build: {
    // The oldest browsers that can draw the garden. Many phones in use no longer get new ones:
    // the iPhone 6s, 7 and first SE stay on iOS 15, Android 6 stays on Chrome 106. Without this
    // list the style sheet is written in a shorter way that those cannot read. See also index.html.
    target: ['chrome99', 'edge99', 'firefox97', 'safari15.4', 'ios15.4'],
    rolldownOptions: {
      // React rarely changes and the drawings do, so each gets a file of its own.
      output: { codeSplitting: { groups: [{ name: 'react', test: /node_modules/ }] } },
    },
  },
  // The style sheets come out empty in tests unless asked for, see everyDevice.test.ts.
  test: { environment: 'node', include: ['src/**/*.test.ts'], css: true },
})
