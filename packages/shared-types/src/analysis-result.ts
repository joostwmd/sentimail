/**
 * High-level analysis verdict for gateway/template/link checks.
 * For detailed breakdown (template violations, links, bounce, engagement, timing),
 * see {@link AnalysisDetails} stored in email_analysis.analysis_details.
 *
 * @public
 */
export interface AnalysisResult {
  passedGatewayCheck: boolean
  passedTemplateCheck: boolean
  passedLinkCheck: boolean
  suspiciousLinks: string[]
  verdict: "clean" | "suspicious" | "fraudulent"
}
