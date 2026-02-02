import { describe, expect, it } from 'vitest'
import evlogPlugin, { evlogPlugin as namedExport } from '../src/vite/plugin'

describe('evlogPlugin', () => {
  it('exports default and named function', () => {
    expect(typeof evlogPlugin).toBe('function')
    expect(typeof namedExport).toBe('function')
    expect(evlogPlugin).toBe(namedExport)
  })

  it('returns plugin with correct name', () => {
    const plugin = evlogPlugin()
    expect(plugin.name).toBe('vite-plugin-evlog')
  })

  it('enforces pre ordering', () => {
    const plugin = evlogPlugin()
    expect(plugin.enforce).toBe('pre')
  })

  describe('resolveId', () => {
    it('resolves virtual:evlog/config', () => {
      const plugin = evlogPlugin()
      const resolveId = plugin.resolveId as (id: string) => string | undefined
      expect(resolveId('virtual:evlog/config')).toBe('\0virtual:evlog/config')
    })

    it('resolves virtual:evlog/log', () => {
      const plugin = evlogPlugin()
      const resolveId = plugin.resolveId as (id: string) => string | undefined
      expect(resolveId('virtual:evlog/log')).toBe('\0virtual:evlog/log')
    })

    it('returns undefined for other ids', () => {
      const plugin = evlogPlugin()
      const resolveId = plugin.resolveId as (id: string) => string | undefined
      expect(resolveId('some-other-module')).toBeUndefined()
    })
  })

  describe('load', () => {
    it('loads config module with default options', () => {
      const plugin = evlogPlugin()
      const load = plugin.load as (id: string) => string | undefined
      const result = load('\0virtual:evlog/config')

      expect(result).toContain('export default')
      const config = JSON.parse(result!.replace('export default ', ''))
      expect(config.service).toBe('client')
      expect(config.pretty).toBe(false) // isDev defaults to false before configResolved
      expect(config.transport.enabled).toBe(false)
      expect(config.transport.endpoint).toBe('/api/_evlog/ingest')
    })

    it('loads config module with custom options', () => {
      const plugin = evlogPlugin({
        service: 'my-app',
        pretty: true,
        transport: { enabled: true, endpoint: '/custom/ingest' },
      })
      const load = plugin.load as (id: string) => string | undefined
      const result = load('\0virtual:evlog/config')

      const config = JSON.parse(result!.replace('export default ', ''))
      expect(config.service).toBe('my-app')
      expect(config.pretty).toBe(true)
      expect(config.transport.enabled).toBe(true)
      expect(config.transport.endpoint).toBe('/custom/ingest')
    })

    it('loads log module with imports', () => {
      const plugin = evlogPlugin()
      const load = plugin.load as (id: string) => string | undefined
      const result = load('\0virtual:evlog/log')

      expect(result).toContain("import { initLog, log } from 'evlog/runtime/client/log'")
      expect(result).toContain("import config from 'virtual:evlog/config'")
      expect(result).toContain('initLog(config)')
      expect(result).toContain('export { log }')
      expect(result).toContain('export default log')
    })

    it('returns undefined for other ids', () => {
      const plugin = evlogPlugin()
      const load = plugin.load as (id: string) => string | undefined
      expect(load('some-other-module')).toBeUndefined()
    })
  })

  describe('configResolved', () => {
    it('sets isDev true for development mode', () => {
      const plugin = evlogPlugin()
      const configResolved = plugin.configResolved as (config: { mode: string; command: string }) => void
      const load = plugin.load as (id: string) => string | undefined

      configResolved({ mode: 'development', command: 'build' })
      const result = load('\0virtual:evlog/config')
      const config = JSON.parse(result!.replace('export default ', ''))

      expect(config.pretty).toBe(true)
    })

    it('sets isDev true for serve command', () => {
      const plugin = evlogPlugin()
      const configResolved = plugin.configResolved as (config: { mode: string; command: string }) => void
      const load = plugin.load as (id: string) => string | undefined

      configResolved({ mode: 'production', command: 'serve' })
      const result = load('\0virtual:evlog/config')
      const config = JSON.parse(result!.replace('export default ', ''))

      expect(config.pretty).toBe(true)
    })

    it('sets isDev false for production build', () => {
      const plugin = evlogPlugin()
      const configResolved = plugin.configResolved as (config: { mode: string; command: string }) => void
      const load = plugin.load as (id: string) => string | undefined

      configResolved({ mode: 'production', command: 'build' })
      const result = load('\0virtual:evlog/config')
      const config = JSON.parse(result!.replace('export default ', ''))

      expect(config.pretty).toBe(false)
    })

    it('respects explicit pretty option over isDev', () => {
      const plugin = evlogPlugin({ pretty: false })
      const configResolved = plugin.configResolved as (config: { mode: string; command: string }) => void
      const load = plugin.load as (id: string) => string | undefined

      configResolved({ mode: 'development', command: 'serve' })
      const result = load('\0virtual:evlog/config')
      const config = JSON.parse(result!.replace('export default ', ''))

      expect(config.pretty).toBe(false) // Explicit false overrides isDev
    })
  })
})
