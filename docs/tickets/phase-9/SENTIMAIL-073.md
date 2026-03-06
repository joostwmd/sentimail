# SENTIMAIL-073 — Basic Email Analysis Worker

## Goal

Create a BullMQ worker that processes email analysis jobs and stores results in the email_analysis table.

## Background / Context

- Depends on SENTIMAIL-072 (webhook processing pipeline) and SENTIMAIL-068 (analysis details types)
- Implements basic content analysis for fraud detection
- Follow existing worker patterns and error handling
- Store analysis results with proper sent_by classification

## Tech Stack & Constraints

- BullMQ Worker for job processing
- Basic content analysis (link extraction, template validation)
- Database operations via Drizzle ORM
- Proper error handling and job retry logic

## Research Step

Before planning or implementing, use Context7 to fetch current docs for:
- BullMQ — worker setup, job processing, and error handling
- Node.js — URL parsing and content analysis patterns

Summarize relevant findings in 3–5 bullet points before proceeding.

## Implementation Plan

Produce detailed step-by-step implementation plan before coding.

## Files / Areas to Touch

- `packages/email-queue/src/workers/analysis-worker.ts` — new analysis worker
- `packages/email-queue/src/analysis/content-analyzer.ts` — content analysis logic
- `packages/email-queue/src/analysis/link-analyzer.ts` — link analysis utilities
- `packages/email-queue/src/__tests__/analysis-worker.test.ts` — worker tests

## Acceptance Criteria

- `EmailAnalysisWorker` processes jobs from 'email-analysis' queue
- Worker extracts email content from sent_emails table using job data
- `ContentAnalyzer` extracts all links from email HTML/text content
- `LinkAnalyzer` identifies suspicious domains (basic pattern matching for now)
- `TemplateAnalyzer` validates template usage against expected template variables
- Worker determines analysis result: 'legit', 'suspicious', or 'fraud' based on findings
- Worker stores analysis in email_analysis table with proper sent_by classification
- Analysis details include links_found, suspicious_links, template_violations arrays
- Worker includes confidence_score (0-100) and analysis_version in results
- Worker handles job failures gracefully with proper error logging
- Worker retries failed jobs according to BullMQ configuration
- Unit tests cover content analysis and result storage
- Worker processes test jobs successfully

## Testing Scope

Unit tests for analysis logic, integration tests for worker job processing.

## Boundaries

**✅ Always do:**
- Follow existing database patterns for storing analysis results
- Use proper error handling and logging
- Include comprehensive analysis details in results

**⚠️ Ask before doing:**
- Adding complex ML/AI analysis beyond basic pattern matching
- Changing analysis result enum values

**🚫 Never do:**
- Store sensitive email content in analysis details
- Fail jobs permanently without proper error classification