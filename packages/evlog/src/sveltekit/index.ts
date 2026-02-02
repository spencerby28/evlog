import type { Handle, RequestEvent } from '@sveltejs/kit'
import { createRequestLogger, initLogger, shouldKeep } from '../logger'
import type { DrainContext, RequestLogger, SamplingConfig, TailSamplingContext, WideEvent } from '../types'
import { matchesPattern } from '../utils'

export interface EvlogSvelteKitOptions {
  env?: Record<string, unknown>
  pretty?: boolean
  include?: string[]
  exclude?: string[]
  sampling?: SamplingConfig
  onEmitKeep?: (ctx: TailSamplingContext) => boolean | Promise<boolean>
  onDrain?: (ctx: DrainContext) => void | Promise<void>
}

function shouldLog(path: string, include?: string[], exclude?: string[]): boolean {
  if (exclude && exclude.length > 0) {
    if (exclude.some(pattern => matchesPattern(path, pattern))) {
      return false
    }
  }

  if (!include || include.length === 0) {
    return true
  }

  return include.some(pattern => matchesPattern(path, pattern))
}

function getResponseStatus(response: Response): number {
  return response.status
}

export function evlog(options: EvlogSvelteKitOptions = {}): Handle {
  initLogger({
    env: options.env,
    pretty: options.pretty,
    sampling: options.sampling,
  })

  return async ({ event, resolve }) => {
    const path = event.url.pathname

    if (!shouldLog(path, options.include, options.exclude)) {
      return resolve(event)
    }

    const startTime = Date.now()
    const requestId = crypto.randomUUID()

    const log = createRequestLogger({
      method: event.request.method,
      path,
      requestId,
    })

    event.locals.log = log

    let response: Response
    let hasError = false

    try {
      response = await resolve(event)
    } catch (error) {
      hasError = true
      log.error(error as Error)

      const durationMs = Date.now() - startTime
      const tailCtx: TailSamplingContext = {
        status: 500,
        duration: durationMs,
        path,
        method: event.request.method,
        context: log.getContext(),
        shouldKeep: false,
      }

      let forceKeep = shouldKeep(tailCtx)
      if (options.onEmitKeep) {
        const hookResult = await options.onEmitKeep(tailCtx)
        if (hookResult) forceKeep = true
      }

      const emittedEvent = log.emit({ status: 500, _forceKeep: forceKeep })
      if (emittedEvent && options.onDrain) {
        options.onDrain({
          event: emittedEvent,
          request: { method: event.request.method, path, requestId },
        }).catch((err) => {
          console.error('[evlog] drain failed:', err)
        })
      }

      throw error
    }

    const status = getResponseStatus(response)
    log.set({ status })

    const durationMs = Date.now() - startTime
    const tailCtx: TailSamplingContext = {
      status,
      duration: durationMs,
      path,
      method: event.request.method,
      context: log.getContext(),
      shouldKeep: false,
    }

    let forceKeep = shouldKeep(tailCtx)
    if (options.onEmitKeep) {
      const hookResult = await options.onEmitKeep(tailCtx)
      if (hookResult) forceKeep = true
    }

    const emittedEvent = log.emit({ _forceKeep: forceKeep })
    if (emittedEvent && options.onDrain) {
      options.onDrain({
        event: emittedEvent,
        request: { method: event.request.method, path, requestId },
      }).catch((err) => {
        console.error('[evlog] drain failed:', err)
      })
    }

    return response
  }
}

export type { DrainContext, RequestLogger, SamplingConfig, TailSamplingContext, WideEvent }
