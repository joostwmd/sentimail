change gateway endpoints to non trpc

fix env resolution -> load env script is hacky

block organisation creation when one org already exsist, ensuring one org der deployment model using before Auth created hook. Also method to return avtive org. This can be from session or querieing the db

update webhook handling to support various different events and upgrade reaction logic

logging middleware for hono contexts

Second fallback provider

Copy code example for the templates test endpoint usinf the client package

Change Password for users. Forgot Password for Users? Maybe an Admin triggered flow.

Slack integration for internal alerts

onboarding flow with status if system is operational and which steps are missing.

db transaction singleton pattern

All Email Events Explained
Table

Event What it means
email.sent The API request was accepted. Resend will attempt delivery. This is the starting point.
email.scheduled The email is queued to be sent at a future time.
email.delivered The email successfully reached the recipient's mail server.
email.opened The recipient opened the email (tracked via a pixel).
email.clicked The recipient clicked a link inside the email.
email.delivery_delayed A temporary issue is preventing delivery (e.g. recipient inbox full, receiving server issue). Resend will retry.
email.bounced The recipient's mail server permanently rejected the email.
email.complained The email was delivered, but the recipient marked it as spam.
email.failed The email could not be sent at all — due to invalid recipient address, API key issues, domain verification failure, quota limits, etc.
email.suppressed Resend blocked the send because the address is on the suppression list (e.g., it previously hard-bounced).
To Answer Your Specific Question
Does email.bounced mean the email was rejected by the receiver?

Yes, but with nuance. A bounce means the receiving mail server permanently rejected the email. This is different from the recipient themselves rejecting/ignoring it. There are two bounce types you'll see in the payload:

Hard bounce / Permanent → invalid address, domain doesn't exist, etc. The email will never be deliverable.
Suppressed → Resend has blocked it preemptively because the address has a history of hard bounces.
🔐 For Your Phishing/Compromise Monitoring System
Here's how to map events to your use case:

Table

Scenario Action
email.sent or email.scheduled Immediately analyze the email content/template. This is your earliest detection point.
Phishing detected Rotate API key, alert internally.
email.delivered ⚠️ Email reached the customer's inbox → you must alert the customer.
email.opened 🚨 Customer saw the email → high priority alert, they may have already been exposed.
email.clicked 🔴 Customer interacted with a link → critical alert, potential compromise of the customer.
email.bounced / email.failed / email.suppressed Email never reached a customer → internal alert only, no need to notify the recipient.
email.delivery_delayed Email is in-flight but not delivered yet. Watch for subsequent email.delivered to determine if customer notification is needed.
email.complained Email reached the customer AND they flagged it as spam → alert them.
Key Tip: Use email.sent as Your Trigger
For your system, email.sent is the most important event to hook into — it fires as soon as the API accepts the email, before delivery. This gives you the maximum window to:

Analyze the content
If suspicious, attempt to cancel (if scheduled) or at least flag
Then monitor the delivery status events to determine whether a customer warning is needed
The payload of every event includes from, to, subject, and template_id, which is everything you need to compare against your known templates .
RESEND
