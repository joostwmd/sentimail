export interface AnalysisResult {
  passedGatewayCheck: boolean
  passedTemplateCheck: boolean
  passedLinkCheck: boolean
  suspiciousLinks: string[]
  verdict: "clean" | "suspicious" | "fraudulent"
}
