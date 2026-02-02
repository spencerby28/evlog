import type { Plugin } from 'vite'
import type { TransportConfig } from '../types'

export interface EvlogVitePluginOptions {
  service?: string
  pretty?: boolean
  transport?: TransportConfig
}

export default function evlogPlugin(options: EvlogVitePluginOptions = {}): Plugin {
  let isDev = false

  return {
    name: 'vite-plugin-evlog',
    enforce: 'pre',

    configResolved(config) {
      isDev = config.mode === 'development' || config.command === 'serve'
    },

    resolveId(id) {
      if (id === 'virtual:evlog/config') return '\0virtual:evlog/config'
      if (id === 'virtual:evlog/log') return '\0virtual:evlog/log'
    },

    load(id) {
      if (id === '\0virtual:evlog/config') {
        return `export default ${JSON.stringify({
          service: options.service ?? 'client',
          pretty: options.pretty ?? isDev,
          transport: {
            enabled: options.transport?.enabled ?? false,
            endpoint: options.transport?.endpoint ?? '/api/_evlog/ingest',
          },
        })}`
      }

      if (id === '\0virtual:evlog/log') {
        return `
import { initLog, log } from 'evlog/runtime/client/log'
import config from 'virtual:evlog/config'
initLog(config)
export { log }
export default log
`
      }
    },
  }
}

export { evlogPlugin }
