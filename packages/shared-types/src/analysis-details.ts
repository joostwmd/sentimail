import type { BounceType } from "./normalized-webhook-event.js";

/**
 * Detailed analysis breakdown stored in the email_analysis.analysis_details JSONB column.
 * Supports both content analysis (template, links, phishing) and webhook event analysis
 * (bounce, engagement, timing).
 *
 * @public
 * @see EMAIL_MONITORING_SYSTEM_DESIGN.md
 */
export interface AnalysisDetails {
  // --- Template analysis ---
  /** Template ID used for the email, if applicable. */
  template_used?: string;
  /** List of template validation violations detected. */
  template_violations?: string[];

  // --- Link analysis ---
  /** All links found in the email content. */
  links_found: string[];
  /** Links flagged as suspicious (phishing, unknown domains, etc.). */
  suspicious_links: string[];
  /** Links that were clicked (from webhook click events). */
  clicked_links?: string[];

  // --- Content analysis ---
  /** Phishing indicators detected in the email content. */
  phishing_indicators: string[];
  /** Confidence score for content analysis (0–1). */
  content_confidence_score: number;

  // --- Bounce analysis (from webhook) ---
  /** Human-readable bounce reason. */
  bounce_reason?: string;
  /** Bounce classification: Permanent (hard) or Temporary (soft). */
  bounce_type?: BounceType;
  /** SMTP diagnostic codes from the bounce. */
  bounce_diagnostic_codes?: string[];

  // --- Engagement (from webhook) ---
  /** Whether the email was opened. */
  was_opened?: boolean;
  /** Whether any link was clicked. */
  was_clicked?: boolean;
  /** IP address from the click event. */
  click_ip_address?: string;
  /** User agent from the click event. */
  click_user_agent?: string;

  // --- Timing (milliseconds) ---
  /** Time from sent to delivered (ms). */
  time_to_delivery?: number;
  /** Time from delivered to opened (ms). */
  time_to_open?: number;

  // --- Overall ---
  /** Overall analysis confidence score (0–1). */
  confidence_score: number;
  /** Version of the analysis logic used. */
  analysis_version: string;
}
