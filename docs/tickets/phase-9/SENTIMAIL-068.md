# SENTIMAIL-068 — Analysis Details Type Definition

## Goal

Define TypeScript interfaces for email analysis details that will be stored in the analysis_details JSONB column.

## Background / Context

- Depends on SENTIMAIL-067 (email analysis database schema)
- Based on realistic analysis capabilities from `docs/EMAIL_MONITORING_SYSTEM_DESIGN.md`
- Follow existing type patterns in `packages/shared-types/src/analysis-result.ts`
- Support both content analysis and webhook event analysis

## Tech Stack & Constraints

- TypeScript interfaces in shared-types package
- JSONB-compatible structure for PostgreSQL storage
- Optional fields for flexibility in analysis implementation

## Research Step

Before planning or implementing, use Context7 to fetch current docs for:
- TypeScript — optional properties and union types
- PostgreSQL — JSONB data type best practices

Summarize relevant findings in 3–5 bullet points before proceeding.

## Implementation Plan

Produce detailed step-by-step implementation plan before coding.

## Files / Areas to Touch

- `packages/shared-types/src/analysis-details.ts` — new analysis details interface
- `packages/shared-types/src/index.ts` — export new interface
- `packages/shared-types/src/analysis-result.ts` — update to reference new details type

## Acceptance Criteria

- `AnalysisDetails` interface has optional `template_used` (string), `template_violations` (string array)
- Interface includes `links_found` (string array), `suspicious_links` (string array), optional `clicked_links` (string array)
- Interface includes `phishing_indicators` (string array), `content_confidence_score` (number)
- Interface includes optional bounce analysis: `bounce_reason`, `bounce_type` ('Permanent' | 'Temporary'), `bounce_diagnostic_codes` (string array)
- Interface includes optional engagement: `was_opened`, `was_clicked` (booleans), `click_ip_address`, `click_user_agent` (strings)
- Interface includes optional timing: `time_to_delivery`, `time_to_open` (numbers in milliseconds)
- Interface includes required `confidence_score` (number), `analysis_version` (string)
- All fields properly documented with JSDoc comments
- Interface exports correctly from shared-types index
- No TypeScript errors in dependent packages

## Testing Scope

Type validation tests only - ensure interface compiles and exports correctly.

## Boundaries

**✅ Always do:**
- Follow existing shared-types patterns and naming conventions
- Add comprehensive JSDoc documentation
- Use appropriate TypeScript optional property syntax

**⚠️ Ask before doing:**
- Adding analysis fields not specified in acceptance criteria
- Changing field types from the specification

**🚫 Never do:**
- Make required fields that should be optional
- Break compatibility with existing AnalysisResult interface