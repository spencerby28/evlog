/// <reference types="vite/client" />

declare module 'virtual:evlog/config' {
  const config: {
    service: string
    pretty: boolean
    transport: { enabled: boolean; endpoint: string }
  }
  export default config
}

declare module 'virtual:evlog/log' {
  import type { Log } from 'evlog'
  export const log: Log
  export default log
}
