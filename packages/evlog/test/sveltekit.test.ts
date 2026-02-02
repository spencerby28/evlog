import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { evlog } from '../src/sveltekit/index'

function createMockEvent(overrides: Partial<{
  method: string
  pathname: string
  locals: Record<string, unknown>
}> = {}) {
  const locals: Record<string, unknown> = overrides.locals ?? {}

  return {
    url: new URL(`http://localhost${overrides.pathname ?? '/'}`),
    request: {
      method: overrides.method ?? 'GET',
    },
    locals,
  }
}

function createMockResolve(status = 200) {
  return vi.fn().mockResolvedValue(new Response(null, { status }))
}

describe('evlog SvelteKit handle', () => {
  let consoleSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('creates handle hook', () => {
    const handle = evlog()
    expect(typeof handle).toBe('function')
  })

  it('attaches log to event.locals', async () => {
    const handle = evlog({ pretty: false })
    const event = createMockEvent()
    const resolve = createMockResolve()

    await handle({ event: event as any, resolve })

    expect(event.locals.log).toBeDefined()
    expect(typeof event.locals.log.set).toBe('function')
    expect(typeof event.locals.log.error).toBe('function')
    expect(typeof event.locals.log.emit).toBe('function')
  })

  it('emits wide event on successful response', async () => {
    const handle = evlog({ pretty: false })
    const event = createMockEvent({ pathname: '/test', method: 'GET' })
    const resolve = createMockResolve(200)

    await handle({ event: event as any, resolve })

    expect(consoleSpy).toHaveBeenCalled()
    const [[output]] = consoleSpy.mock.calls
    expect(output).toContain('"level":"info"')
    expect(output).toContain('"method":"GET"')
    expect(output).toContain('"path":"/test"')
    expect(output).toContain('"status":200')
  })

  it('emits error level on thrown error', async () => {
    const errorSpy = vi.spyOn(console, 'error')
    const handle = evlog({ pretty: false })
    const event = createMockEvent({ pathname: '/error' })
    const resolve = vi.fn().mockRejectedValue(new Error('Test error'))

    await expect(handle({ event: event as any, resolve })).rejects.toThrow('Test error')

    expect(errorSpy).toHaveBeenCalled()
    const [[output]] = errorSpy.mock.calls
    expect(output).toContain('"level":"error"')
    expect(output).toContain('"status":500')
  })

  it('skips excluded paths', async () => {
    const handle = evlog({
      pretty: false,
      exclude: ['/_app/**', '/favicon.ico'],
    })
    const event = createMockEvent({ pathname: '/_app/immutable/foo.js' })
    const resolve = createMockResolve()

    await handle({ event: event as any, resolve })

    expect(consoleSpy).not.toHaveBeenCalled()
    expect(event.locals.log).toBeUndefined()
  })

  it('only logs included paths when specified', async () => {
    const handle = evlog({
      pretty: false,
      include: ['/api/**'],
    })

    // Should log - matches include pattern
    const apiEvent = createMockEvent({ pathname: '/api/users' })
    const apiResolve = createMockResolve()
    await handle({ event: apiEvent as any, resolve: apiResolve })
    expect(consoleSpy).toHaveBeenCalledTimes(1)

    consoleSpy.mockClear()

    // Should not log - doesn't match include pattern
    const pageEvent = createMockEvent({ pathname: '/about' })
    const pageResolve = createMockResolve()
    await handle({ event: pageEvent as any, resolve: pageResolve })
    expect(consoleSpy).not.toHaveBeenCalled()
  })

  it('calls onDrain callback when event is emitted', async () => {
    const onDrain = vi.fn().mockResolvedValue(undefined)
    const handle = evlog({ pretty: false, onDrain })
    const event = createMockEvent({ pathname: '/test' })
    const resolve = createMockResolve()

    await handle({ event: event as any, resolve })

    expect(onDrain).toHaveBeenCalledTimes(1)
    expect(onDrain).toHaveBeenCalledWith(
      expect.objectContaining({
        event: expect.objectContaining({
          level: 'info',
          path: '/test',
        }),
        request: expect.objectContaining({
          method: 'GET',
          path: '/test',
        }),
      }),
    )
  })

  it('calls onEmitKeep for tail sampling', async () => {
    const onEmitKeep = vi.fn().mockResolvedValue(false)
    const handle = evlog({
      pretty: false,
      onEmitKeep,
      sampling: { rates: { info: 100 } },
    })
    const event = createMockEvent({ pathname: '/test' })
    const resolve = createMockResolve()

    await handle({ event: event as any, resolve })

    expect(onEmitKeep).toHaveBeenCalledTimes(1)
    expect(onEmitKeep).toHaveBeenCalledWith(
      expect.objectContaining({
        path: '/test',
        method: 'GET',
        status: 200,
      }),
    )
  })

  it('force keeps log when onEmitKeep returns true', async () => {
    const onEmitKeep = vi.fn().mockResolvedValue(true)
    const handle = evlog({
      pretty: false,
      onEmitKeep,
      sampling: { rates: { info: 0 } }, // Would normally drop all info logs
    })
    const event = createMockEvent({ pathname: '/test' })
    const resolve = createMockResolve()

    await handle({ event: event as any, resolve })

    // Log should still be emitted because onEmitKeep returned true
    expect(consoleSpy).toHaveBeenCalledTimes(1)
  })

  it('preserves context set via locals.log.set()', async () => {
    const handle = evlog({ pretty: false })
    const event = createMockEvent({ pathname: '/test' })
    const resolve = vi.fn().mockImplementation(async () => {
      event.locals.log.set({ user: { id: '123' } })
      event.locals.log.set({ action: 'test' })
      return new Response(null, { status: 200 })
    })

    await handle({ event: event as any, resolve })

    const [[output]] = consoleSpy.mock.calls
    expect(output).toContain('"user":{"id":"123"}')
    expect(output).toContain('"action":"test"')
  })

  it('includes environment config in logs', async () => {
    const handle = evlog({
      pretty: false,
      env: { service: 'my-service', environment: 'test' },
    })
    const event = createMockEvent()
    const resolve = createMockResolve()

    await handle({ event: event as any, resolve })

    const [[output]] = consoleSpy.mock.calls
    expect(output).toContain('"service":"my-service"')
    expect(output).toContain('"environment":"test"')
  })

  it('returns response from resolve', async () => {
    const handle = evlog({ pretty: false })
    const event = createMockEvent()
    const expectedResponse = new Response('test body', { status: 201 })
    const resolve = vi.fn().mockResolvedValue(expectedResponse)

    const response = await handle({ event: event as any, resolve })

    expect(response).toBe(expectedResponse)
  })

  it('rethrows errors after logging', async () => {
    const handle = evlog({ pretty: false })
    const event = createMockEvent()
    const error = new Error('Test error')
    const resolve = vi.fn().mockRejectedValue(error)

    await expect(handle({ event: event as any, resolve })).rejects.toThrow(error)
  })
})
