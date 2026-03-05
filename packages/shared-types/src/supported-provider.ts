/**
 * Supported email providers. Add new providers here when adapters are implemented.
 */
export type SupportedProvider = "resend";

export interface SupportedProviderOption {
  value: SupportedProvider;
  label: string;
}

export const SUPPORTED_PROVIDER_OPTIONS: SupportedProviderOption[] = [
  { value: "resend", label: "Resend" },
];
