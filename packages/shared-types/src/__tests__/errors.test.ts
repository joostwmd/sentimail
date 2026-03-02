import { describe, expect, test } from "vitest"

import {
  ApiKeyDeleteError,
  CapabilityNotSupported,
  ProviderAuthError,
  ProviderRateLimitError,
  ProviderServerError,
  WebhookVerificationError,
} from "../errors.js"

const errorClasses = [
  { name: "CapabilityNotSupported", Class: CapabilityNotSupported },
  { name: "WebhookVerificationError", Class: WebhookVerificationError },
  { name: "ProviderAuthError", Class: ProviderAuthError },
  { name: "ProviderRateLimitError", Class: ProviderRateLimitError },
  { name: "ProviderServerError", Class: ProviderServerError },
  { name: "ApiKeyDeleteError", Class: ApiKeyDeleteError },
] as const

describe("typed error classes", () => {
  for (const { name, Class } of errorClasses) {
    test(`${name}: instanceof Error`, () => {
      const err = new Class("test message")
      expect(err instanceof Error).toBe(true)
    })

    test(`${name}: instanceof own type`, () => {
      const err = new Class("test message")
      expect(err instanceof Class).toBe(true)
    })

    test(`${name}: message property equals constructor argument`, () => {
      const msg = "expected message"
      const err = new Class(msg)
      expect(err.message).toBe(msg)
    })

    test(`${name}: throw and catch works`, () => {
      const msg = "catchable"
      expect(() => {
        throw new Class(msg)
      }).toThrow(Class)
      try {
        throw new Class(msg)
      } catch (e) {
        expect(e).toBeInstanceOf(Class)
        expect(e).toBeInstanceOf(Error)
        expect((e as Error).message).toBe(msg)
      }
    })
  }
})
