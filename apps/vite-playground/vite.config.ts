import { defineConfig } from 'vite'
import evlog from 'evlog/vite'

export default defineConfig({
  plugins: [
    evlog({
      service: 'vite-playground',
      transport: { enabled: false },
    }),
  ],
})
