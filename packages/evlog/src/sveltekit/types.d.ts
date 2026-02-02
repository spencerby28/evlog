import type { RequestLogger } from '../types'

declare global {
  namespace App {
    interface Locals {
      log: RequestLogger
    }
  }
}

export {}
