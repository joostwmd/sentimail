import { TRPCError } from "@trpc/server";
import {
  CapabilityNotSupported,
  ProviderAuthError,
  ProviderRateLimitError,
  ProviderServerError,
} from "@sentimail/shared-types";

/** Error class names for mapping (avoids instanceof across module boundaries e.g. in tests). */
const ERROR_NAMES = {
  ProviderAuthError,
  ProviderRateLimitError,
  CapabilityNotSupported,
  ProviderServerError,
} as const;

function isProviderError(
  err: unknown,
  name: keyof typeof ERROR_NAMES,
): err is InstanceType<(typeof ERROR_NAMES)[keyof typeof ERROR_NAMES]> {
  return (
    err instanceof ERROR_NAMES[name] ||
    (err instanceof Error && err.name === name)
  );
}

export function mapToTRPCError(err: unknown): never {
  if (isProviderError(err, "ProviderAuthError")) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Authentication failed",
    });
  }
  if (isProviderError(err, "ProviderRateLimitError")) {
    throw new TRPCError({
      code: "TOO_MANY_REQUESTS",
      message: "Rate limit exceeded",
    });
  }
  if (isProviderError(err, "CapabilityNotSupported")) {
    throw new TRPCError({
      code: "UNPROCESSABLE_CONTENT",
      message: "Request not supported",
    });
  }
  if (isProviderError(err, "ProviderServerError")) {
    throw new TRPCError({
      code: "BAD_GATEWAY",
      message: "Provider error",
    });
  }

  throw new TRPCError({
    code: "INTERNAL_SERVER_ERROR",
    message: "Internal error",
  });
}

/**
 * Maps provider-specific errors to TRPCError with generic messages.
 * No provider-specific language in error messages.
 * tRPC middleware next() returns { ok, error } instead of throwing on procedure errors.
 */
export function errorMappingMiddleware(opts: { ctx: unknown; next: (opts: { ctx: unknown }) => Promise<unknown> }) {
  return opts.next({ ctx: opts.ctx }).then((resp: unknown) => {
    const r = resp as { ok?: boolean; error?: { cause?: unknown } };
    if (r?.ok) {
      return resp;
    }
    const cause = r?.error?.cause ?? r?.error;
    if (cause !== undefined && cause !== null) {
      mapToTRPCError(cause);
    }
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Internal error",
    });
  });
}
