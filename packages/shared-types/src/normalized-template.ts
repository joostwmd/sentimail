export interface NormalizedTemplate {
  providerTemplateId: string
  name: string
  alias?: string
  createdAt: string
}

export interface TemplateVariable {
  key: string
  type: "string" | "number"
  fallbackValue?: string | number | null
}

export interface NormalizedTemplateDetail extends NormalizedTemplate {
  subject?: string | null
  from?: string | null
  variables: TemplateVariable[]
}
