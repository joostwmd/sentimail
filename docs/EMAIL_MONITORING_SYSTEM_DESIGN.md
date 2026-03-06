# Email Monitoring System Design

## Overview

This document outlines the comprehensive design for Sentimail's email queue, monitoring service, and alert configuration system. The system is designed to detect fraudulent emails, handle rate limiting with provider failover, and provide comprehensive monitoring capabilities.

## Core Architecture

### System Components

1. **Email Queue System** - BullMQ-based queues with per-provider isolation
2. **Webhook Processing Pipeline** - Real-time webhook event processing and normalization
3. **Email Analysis Engine** - Content and pattern analysis for fraud detection
4. **Alert System** - Multi-tier alerting based on analysis results
5. **Monitoring Dashboard** - Bull Board integration with custom UI components

## Queue System Design

### Queue Structure - Per Provider Isolation

```typescript
const queues = {
  // Provider-specific email queues
  resend: new Queue('email-resend', redisConfig),
  sendgrid: new Queue('email-sendgrid', redisConfig),    // Future backup provider
  postmark: new Queue('email-postmark', redisConfig),    // Future emergency backup
  
  // System queues
  analysis: new Queue('email-analysis', redisConfig),
  alerts: new Queue('alert-processing', redisConfig),
  security: new Queue('api-key-rotation', redisConfig),
};
```

### Priority System

```typescript
enum EmailPriority {
  CRITICAL = 0,    // Security alerts, fraud detection - immediate failover
  HIGH = 1,        // Password resets, account verification
  NORMAL = 2,      // Order confirmations, receipts
  LOW = 3          // Marketing, newsletters, invites
}
```

### Queue Behavior by Priority

- **CRITICAL**: Try primary → immediate fallback to backup provider
- **NORMAL**: Fail and clear from queue (don't retry)
- **HIGH/LOW**: Retry with exponential backoff, never clear

### Rate Limiting & Failover Strategy

**Multi-Provider Strategy:**
- **Primary Provider**: Resend (for all email types)
- **Backup Provider**: AWS SES or Postmark (for critical alerts only)
- **Separate Queues**: Each provider has its own queue to avoid cross-contamination

**Benefits:**
- Rate limit isolation between providers
- Provider-specific retry logic
- Easy failover management
- Granular monitoring per provider

## Database Schema Design

### Updated Tables

#### email_analysis Table (New)
```sql
CREATE TABLE email_analysis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id TEXT NOT NULL REFERENCES organization(id),
  sent_email_id UUID NOT NULL REFERENCES sent_emails(id),
  result TEXT NOT NULL CHECK (result IN ('legit', 'fraud', 'suspicious')),
  sent_by TEXT NOT NULL CHECK (sent_by IN ('app', 'system', 'external')),
  analysis_details JSONB NOT NULL,
  webhook_events_analyzed UUID[] NOT NULL, -- Array of webhook event IDs
  analyzed_at TIMESTAMP NOT NULL DEFAULT NOW(),
  
  UNIQUE(sent_email_id) -- One analysis per email
);
```

#### sent_emails Table Updates
```sql
ALTER TABLE sent_emails 
ADD COLUMN internal_flag BOOLEAN DEFAULT FALSE,
ADD COLUMN gateway_request_id TEXT,
ADD COLUMN correlation_hash TEXT, -- For webhook correlation
ADD COLUMN priority INTEGER DEFAULT 2; -- EmailPriority enum
```

#### webhook_events Table (Existing)
- Keep as-is for raw webhook storage
- Remove analysis_result column (moved to email_analysis table)

### Delivery Status Enumeration

```typescript
enum DeliveryStatus {
  'delivered' = 'delivered',           // Successfully delivered to inbox
  'opened' = 'opened',                 // Email was opened (implies delivered)
  'clicked' = 'clicked',               // Link was clicked (implies opened)
  'bounced' = 'bounced',               // Hard bounce - invalid address
  'failed' = 'failed',                 // Send failed completely
  'soft_bounced' = 'soft_bounced',     // Temporary failure (full inbox, etc)
  'complained' = 'complained',         // Marked as spam
  'unsubscribed' = 'unsubscribed',     // User unsubscribed
  'suppressed' = 'suppressed',         // On suppression list
  'pending' = 'pending',               // Sent but no delivery confirmation yet
  'delayed' = 'delayed'                // Delivery delayed by receiving server
}
```

## Webhook Processing Pipeline

### Correlation Strategy

**Hash-Based Matching:**
```typescript
function generateCorrelationHash(email: EmailPayload): string {
  const data = `${email.to}:${email.subject}:${Math.floor(Date.now() / 60000)}`;
  return crypto.createHash('sha256').update(data).digest('hex').substring(0, 16);
}
```

### sent_by Detection Logic

```typescript
enum SentBy {
  'app' = 'app',         // Customer's application via gateway API
  'system' = 'system',   // Sentimail internal (using system template IDs)
  'external' = 'external' // Suspicious/unauthorized sends (not via gateway)
}

// System template slots for detection
const SYSTEM_TEMPLATE_IDS = {
  'password_reset': 'system',
  'user_invite': 'system', 
  'account_verification': 'system',
  'security_alert': 'system'
};

function determineSentBy(sentEmail: SentEmail): SentBy {
  if (sentEmail.gateway_request_id) {
    if (sentEmail.template_id && SYSTEM_TEMPLATE_IDS[sentEmail.template_id]) {
      return 'system';
    }
    return 'app';
  }
  return 'external'; // Not sent via gateway = suspicious
}
```

### Processing Flow

```mermaid
flowchart TD
    A[Webhook Received] --> B[Verify Signature]
    B --> C[Store Raw Event]
    C --> D{Find Matching Email?}
    D -->|No| E[External Email Detected]
    D -->|Yes| F[Determine sent_by]
    F --> G{sent_by = system?}
    G -->|Yes| H[Skip Analysis]
    G -->|No| I[Schedule Analysis]
    E --> J[Immediate Analysis - Critical Priority]
    I --> K[30s Delay Timer]
    J --> L[Analyze Content]
    K --> M{Early Trigger Event?}
    M -->|bounced/failed/suppressed| L
    M -->|No| N[Timer Expires]
    N --> L
    L --> O[Store Analysis Result]
    O --> P{Result = fraud?}
    P -->|Yes| Q{Was Delivered?}
    P -->|No| R[Complete]
    Q -->|Yes| S[Alert Customer + Internal]
    Q -->|No| T[Alert Internal Only]
```

## Webhook Normalization Design

### Enhanced Type System

```typescript
// Base event interface
interface BaseNormalizedEvent {
  type: string;
  provider: string;
  providerEventId: string;
  timestamp: string;
  emailId?: string;
  templateId?: string;
  from?: string;
  to?: string[];
  subject?: string;
  metadata?: Record<string, any>;
  raw: any;
}

// Event-specific interfaces with discriminated union
interface EmailClickedEvent extends BaseNormalizedEvent {
  type: 'email.clicked';
  clickData: {
    link: string;
    ipAddress?: string;
    userAgent?: string;
    timestamp?: string;
  };
}

interface EmailBouncedEvent extends BaseNormalizedEvent {
  type: 'email.bounced';
  bounceData: {
    type: 'Permanent' | 'Temporary';
    subType?: string;
    message?: string;
    diagnosticCodes?: string[];
  };
}

// ... other event types

type NormalizedWebhookEvent = 
  | EmailSentEvent
  | EmailDeliveredEvent
  | EmailClickedEvent
  | EmailBouncedEvent
  | EmailFailedEvent
  | EmailOpenedEvent
  | EmailComplainedEvent
  | EmailDelayedEvent;
```

### Event-Specific Normalization Methods

```typescript
class ResendEventNormalizer {
  normalizeEmailClicked(payload: ResendWebhookPayload, headers: Record<string, string>): EmailClickedEvent;
  normalizeEmailBounced(payload: ResendWebhookPayload, headers: Record<string, string>): EmailBouncedEvent;
  normalizeEmailFailed(payload: ResendWebhookPayload, headers: Record<string, string>): EmailFailedEvent;
  // ... other event normalizers
}

// Discriminatory logic function
function mapResendToNormalized(payload: ResendWebhookPayload, headers: Record<string, string>): NormalizedWebhookEvent {
  const normalizer = new ResendEventNormalizer();
  
  switch (payload.type) {
    case 'email.clicked': return normalizer.normalizeEmailClicked(payload, headers);
    case 'email.bounced': return normalizer.normalizeEmailBounced(payload, headers);
    // ... other cases
  }
}
```

## Analysis System

### Analysis Timing

- **Default wait**: 30 seconds after `email.sent`
- **Early trigger**: If we receive `email.bounced`, `email.failed`, or `email.suppressed`
- **Priority-based**: 
  - External emails: Immediate analysis (0 delay)
  - App emails: 30s delay
  - System emails: Skip analysis entirely

### Analysis Details Schema

```typescript
interface AnalysisDetails {
  // Template analysis
  template_used?: string;
  template_violations?: string[];
  
  // Link analysis (from email content + click events)
  links_found: string[];
  suspicious_links: string[];
  clicked_links?: string[]; // From webhook events
  
  // Content analysis
  phishing_indicators: string[];
  content_confidence_score: number;
  
  // Bounce analysis (from webhook data)
  bounce_reason?: string;
  bounce_type?: 'Permanent' | 'Temporary';
  bounce_diagnostic_codes?: string[];
  
  // Engagement analysis
  was_opened?: boolean;
  was_clicked?: boolean;
  click_ip_address?: string;
  click_user_agent?: string;
  
  // Timing analysis
  time_to_delivery?: number; // sent -> delivered
  time_to_open?: number;     // delivered -> opened
  
  // Overall
  confidence_score: number;
  analysis_version: string;
}
```

### Realistic Analysis Capabilities

Based on available webhook data, the system can analyze:

✅ **Template validation** (if template was used)  
✅ **Link analysis** from email content + click events  
✅ **Content pattern matching** for phishing indicators  
✅ **Bounce analysis** with detailed diagnostic codes  
✅ **Engagement tracking** (opens, clicks with IP/user agent)  
✅ **Timing analysis** between webhook events  

❌ **Geographic analysis** (limited IP data only in click events)  
❌ **Delivery speed analysis** (webhook timing not indicative)  
❌ **Volume pattern analysis** (requires additional tracking)  

## Monitoring & UI

### Bull Board Integration

**Recommended Approach**: Integrate into gateway app with Hono adapter

```typescript
// Gateway integration
import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { HonoAdapter } from '@bull-board/hono';
import { basicAuth } from 'hono/basic-auth';

const serverAdapter = new HonoAdapter();
serverAdapter.setBasePath('/admin/queues');

createBullBoard({
  queues: [
    new BullMQAdapter(queues.resend),
    new BullMQAdapter(queues.analysis),
    new BullMQAdapter(queues.alerts),
  ],
  serverAdapter,
});

// Add authentication
app.use('/admin/*', basicAuth({
  username: process.env.BULL_BOARD_USERNAME,
  password: process.env.BULL_BOARD_PASSWORD,
}));

app.route('/admin/queues', serverAdapter.getRouter());
```

### Custom Dashboard Features

Future enhancements for the web app:
- Provider health overview
- Real-time queue statistics
- Analysis result summaries
- Alert management interface
- Manual failover controls

## Security Considerations

### API Key Rotation

When fraud is detected:
1. **Immediate rotation** of compromised API keys
2. **Internal alerts** to security team
3. **Customer notifications** if emails were delivered
4. **Audit logging** of all rotation events

### Authentication

- Bull Board protected with basic auth
- Environment-based configuration
- IP whitelisting for admin interfaces (optional)
- Audit logging for admin actions

## Implementation Priority

### Phase 1: Core Infrastructure
1. Redis setup and BullMQ integration
2. Basic queue structure with per-provider isolation
3. Enhanced webhook normalization with event-specific types
4. Email analysis table and correlation system

### Phase 2: Analysis Engine
1. Content analysis implementation
2. Template validation logic
3. Link analysis and suspicious domain detection
4. Analysis timing and trigger system

### Phase 3: Monitoring & Alerts
1. Bull Board integration
2. Alert processing queue
3. Customer notification system
4. API key rotation automation

### Phase 4: Advanced Features
1. Custom dashboard in web app
2. Advanced analytics and reporting
3. Machine learning integration
4. Multi-provider failover automation

## Environment Configuration

```bash
# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your-redis-password

# Bull Board Configuration
BULL_BOARD_ENABLED=true
BULL_BOARD_USERNAME=admin
BULL_BOARD_PASSWORD=secure-password
BULL_BOARD_PATH=/admin/queues

# Analysis Configuration
EMAIL_ANALYSIS_DELAY_MS=30000
ENABLE_EXTERNAL_EMAIL_DETECTION=true
SYSTEM_TEMPLATE_IDS=password_reset,user_invite,account_verification,security_alert

# Alert Configuration
ENABLE_CUSTOMER_ALERTS=true
SECURITY_ALERT_EMAIL=security@yourcompany.com
```

## Conclusion

This design provides a comprehensive email monitoring system that:

- **Prevents fraud** through real-time analysis and alerting
- **Handles rate limits** with intelligent provider failover
- **Maintains high availability** through queue isolation
- **Provides visibility** through monitoring dashboards
- **Scales efficiently** with proper queue management
- **Ensures security** through API key rotation and access controls

The system is designed to be implemented incrementally, starting with core infrastructure and building up to advanced monitoring and analysis capabilities.