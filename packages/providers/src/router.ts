import type { ProviderAdapter } from "@sentimail/shared-types";
import { resendAdapter } from "@sentimail/providers-resend";

const adapters: Record<string, ProviderAdapter> = {
  resend: resendAdapter,
};

export type SupportedProvider = keyof typeof adapters;

/**
 * Returns the adapter for the given provider name.
 * Throws if the provider is not registered in the static adapter map.
 */
export function getAdapter(provider: string): ProviderAdapter {
  const adapter = adapters[provider];
  if (!adapter) {
    throw new Error(
      `Unknown provider: "${provider}". Supported providers: ${Object.keys(adapters).join(", ")}`,
    );
  }
  return adapter;
}

export function getSupportedProviders(): string[] {
  return Object.keys(adapters);
}
