import { evlog } from 'evlog/sveltekit'

export const handle = evlog({
  env: { service: 'sveltekit-playground' },
  exclude: ['/_app/**', '/favicon.ico', '/favicon.png'],
})
