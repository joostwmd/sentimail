import type { ProviderAdapter } from "@sentimail/shared-types";

let adapter: ProviderAdapter | null = null;

/**
 * Registers the single adapter for this deployment. Overwrites any existing registration.
 * Self-hosted deployments configure one provider at startup; only that adapter is available at runtime.
 */
export function registerAdapter(registeredAdapter: ProviderAdapter): void {
  adapter = registeredAdapter;
}

/**
 * Returns the configured adapter. Throws if none has been registered.
 */
export function getAdapter(): ProviderAdapter {
  if (!adapter) {
    throw new Error("No adapter registered. Configure one adapter at deployment startup.");
  }
  return adapter;
}

/**
 * Clears the registry. For test isolation only — not part of public API.
 */
export function clearRegistryForTesting(): void {
  adapter = null;
}
