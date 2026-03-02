import type { ProviderAdapter } from "@sentimail/shared-types";

const adapterMap = new Map<string, ProviderAdapter>();

/**
 * Registers an adapter by its id. Overwrites any existing adapter with the same id.
 */
export function registerAdapter(adapter: ProviderAdapter): void {
  adapterMap.set(adapter.id, adapter);
}

/**
 * Returns the adapter for the given provider id. Throws if not found.
 */
export function getAdapter(provider: string): ProviderAdapter {
  const adapter = adapterMap.get(provider);
  if (!adapter) {
    throw new Error(`No adapter registered for provider: ${provider}`);
  }
  return adapter;
}

/**
 * Returns an array of all registered adapters.
 */
export function listAdapters(): ProviderAdapter[] {
  return [...adapterMap.values()];
}

/**
 * Clears the registry. For test isolation only — not part of public API.
 */
export function clearRegistryForTesting(): void {
  adapterMap.clear();
}
