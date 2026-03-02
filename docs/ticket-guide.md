Agent Ticket Writing Guide
Purpose
This document defines how to write tickets that a coding agent can execute reliably and autonomously. It encodes everything learned about agent failure modes, ticket structure, scope, testing boundaries, and quality gates.

Treat the agent like a smart but literal junior engineer. It will not infer intent, fill gaps, or exercise judgment. Everything it needs must be in the ticket.

Core Principles
One task per ticket. Break large features into small, independently executable chunks. Scope creep kills agent focus.

Behavior over implementation. Acceptance criteria define what the code should do — unambiguously.

Plan before code. The agent must produce an implementation plan before writing any code. This surfaces misunderstandings early.

Fetch docs before building. For any library involved, use Context7 to retrieve current docs first. This prevents hallucinated APIs.

Stay within listed boundaries. Agents will drift. Explicit file lists and permission tiers keep them on track.

Ticket Template
Goal
One or two sentences. What needs to be built and why.

Background / Context
Relevant system knowledge
Related tickets or PRs
Architecture decisions that apply
Links to design docs or specs
Existing examples in the codebase to follow:path/to/example.ts
Tech Stack & Constraints
Exact libraries and versions involved
Patterns to follow
Patterns to avoid
Research Step
Before planning or implementing, use Context7 to fetch current docs for:

library name — specific aspect needed, e.g. "data fetching patterns"
library name — specific aspect needed
Summarize relevant findings in 3–5 bullet points before proceeding.

Implementation Plan
Before writing any code, produce a numbered step-by-step implementation plan.
Stop here and wait for approval before proceeding to implementation.

Files / Areas to Touch
src/path/to/file.ts — describe what changes here
src/path/to/other.ts — describe what changes here
Acceptance Criteria
Specific, testable, unambiguous outcomes. Every criterion must be verifiable by running the code:

functionName({ input: '' }) returns { error: 'Required' }
functionName({ input: 'valid' }) returns { success: true }
All existing tests still pass
No TypeScript errors
Testing Scope
Unit tests only for this ticket.
E2E coverage for this flow will be handled separately by a human.

Boundaries
✅ Always do without asking:

Run existing tests before and after changes
Follow existing naming conventions
Stay within the files listed above
⚠️ Ask before doing:

Adding new dependencies
Changing database schema
Creating new files not listed above
Modifying shared utilities used elsewhere
🚫 Never do:

Commit secrets or credentials
Modify CI/CD configuration
Touch authentication logic
Delete files not explicitly listed
Writing Good Acceptance Criteria
This is the most critical part of the ticket. Vague criteria = vague implementation.

Bad Examples:
"The form should validate correctly"
"Errors should be shown to the user"
"The component should be responsive"
"It should handle edge cases"
Good Examples:
submitForm({ email: '' }) returns { error: 'Email required' }
submitForm({ email: 'notanemail' }) returns { error: 'Invalid email' }
submitForm({ email: 'user@example.com' }) returns { success: true }
The error message appears below the input field within 100ms
Component renders without errors when data prop is null
Function throws ValidationError when input exceeds 1000 characters
The Test for Good Criteria
Can the agent verify each criterion by running code or observing output, with zero interpretation? If yes, it's good.

Acceptance Criteria Patterns
For Functions:

functionName(validInput) returns expectedOutput
functionName(invalidInput) throws ExpectedError
functionName(edgeCaseInput) returns expectedFallback
For Components:

Component renders without errors when prop X is Y
Component displays "Loading..." when isLoading is true
Component calls onSubmit with correct data when form is submitted
For API Integration:

API call succeeds with valid auth token
API call returns 401 when token is expired
Response is properly typed (no TypeScript errors)
For User Interface:

Button is disabled when form is invalid
Error message appears within 100ms of invalid submission
Form resets when cancel button is clicked
Context7 Research Step
Context7 is an MCP tool that fetches live, version-specific documentation directly into the agent's context. Always include a Research Step when the ticket involves:

A library the agent might have stale knowledge of
Framework-specific patterns (routing, data fetching, auth)
Any library updated in the last 12 months
New or unfamiliar APIs
Research Step Template:
Before planning or implementing, use Context7 to fetch current docs for:
- [library name] — [specific aspect needed]
- [framework] — [specific pattern or API]
- [service/API] — [authentication or data format]

Summarize relevant findings in 3–5 bullet points before proceeding.
What to Research:
Library APIs: Current method signatures, parameters, return types
Framework patterns: Recommended approaches for common tasks
Authentication flows: Current token handling, headers, endpoints
Data schemas: Expected request/response formats
Configuration options: Available settings and their effects
Testing Boundaries
Not all tests are equal. Be explicit in the ticket about what kind of testing is expected.

✅ Agent-written tests (reliable):
Unit tests for pure functions
Schema and validation tests
Simple integration tests (one service, predictable input/output)
Component rendering tests with known props
API response parsing tests
⚠️ Agent-written tests (review carefully):
Tests involving mocks — agents frequently test the mock, not the real behavior
API integration tests with multiple dependencies
Tests that require timing or async coordination
Tests involving complex user interactions
❌ Do not delegate to agent:
Playwright / E2E tests — agents cannot see the UI, selectors are brittle
Complex multi-service integration tests
Visual regression tests
Performance tests
Tests requiring domain judgment about expected behavior
Testing Scope Templates:
Unit tests only:

Testing
Unit tests only for this ticket.
E2E coverage for this flow will be handled separately.
Unit + simple integration:

Testing
Write unit tests for all new functions.
Write integration tests for the API endpoint (success/error cases only).
No UI testing required.
Component testing:

Testing
Test component rendering with various prop combinations.
Test user interactions that trigger prop callbacks.
Do not test visual appearance or layout.
The Permission Tier System
Every ticket should include explicit permission tiers. Agents will drift without them.

✅ Always (Do without asking):
Run existing tests before and after changes
Follow existing naming conventions and code style
Stay within the files listed in "Files to Touch"
Add TypeScript types for new code
Update existing function signatures when parameters change
Follow existing error handling patterns
Use existing utility functions when appropriate
⚠️ Ask first (Pause and confirm):
Adding new dependencies to package.json
Changing database schema or migrations
Creating new files not listed in "Files to Touch"
Modifying shared utilities used by other parts of the system
Changing API contracts or interfaces
Adding new environment variables
Modifying configuration files
🚫 Never (Hard stop):
Commit secrets, API keys, or credentials
Modify CI/CD configuration files
Touch authentication or authorization logic
Delete files not explicitly listed for modification
Change production database connections
Modify build or deployment scripts
Add console.log statements in production code
Scope Rules
One Behavior Per Ticket
If the ticket title contains "and", it probably needs to be split.

❌ Bad (too broad):

"Implement settings menu and add validation and update docs"
"Fix login bug and add error handling and improve styling"
"Add user management and permissions and audit logging"
✅ Good (focused):

"Add email validation to signup form"
"Implement user settings modal component"
"Add error boundary for payment component"
Scope Boundaries
Within scope of a single ticket:

One feature or behavior
Related helper functions needed for that feature
Tests for the specific feature
Type definitions for new data structures
Documentation for the new feature
Requires separate tickets:

Multiple UI components
Different error handling flows
Separate API endpoints
Different user permissions
Performance optimizations
Refactoring existing code
Providing Codebase Examples
Always point to an existing file that does something similar. This is crucial for maintaining consistency.

Example Templates:
For similar functionality:

Background
See how form validation is handled in src/forms/LoginForm.ts — follow the same pattern for error display and state management.
For similar architecture:

Background
The user settings component in src/components/UserSettings.tsx shows the correct pattern for modal dialogs with form submission.
For API integration:

Background
Follow the same error handling and loading states used in src/api/authService.ts.
For testing patterns:

Background
Write tests following the same structure as src/components/__tests__/Button.test.ts.
Anti-Patterns to Avoid
Ticket Writing Anti-Patterns
Table


Anti-pattern	Why it fails	Fix
Vague goal ("make it work better")	Agent has no verifiable target	Specific behavior: "Add input validation that shows errors on blur"
No acceptance criteria	Agent self-defines done — always optimistically	List specific inputs/outputs to verify
Too much scope in one ticket	Agent drifts, makes silent decisions	Split into smaller, focused tickets
No file boundaries	Agent touches things it shouldn't	Explicitly list files to modify
No Context7 step	Agent uses stale/hallucinated API knowledge	Always research unfamiliar libraries
Asking agent for E2E tests	Brittle selectors, false confidence	Specify "unit tests only"
No implementation plan step	Misunderstandings surface in code, not words	Require plan approval before coding
Missing codebase examples	Agent invents inconsistent patterns	Point to existing similar implementations
Ambiguous acceptance criteria	Agent interprets differently than intended	Make criteria runnable/verifiable
No permission tiers	Agent makes unauthorized changes	Use ✅ ⚠️ 🚫 system explicitly
Common Scope Creep Patterns
Problem: Agent "helpfully" adds features not in the ticket
Solution: Strict boundaries and permission tiers

Problem: Agent refactors existing code while adding new features
Solution: Separate refactoring tickets, explicit file modification lists

Problem: Agent adds comprehensive error handling for all edge cases
Solution: Specific acceptance criteria for only required error cases

Problem: Agent writes elaborate tests for scenarios not in requirements
Solution: Clear testing scope boundaries

Quality Gates
Before Handing Ticket to Agent - Checklist
Structure:

Goal is one or two sentences, clear and specific
Background includes a codebase example to follow
Context7 research step included (if library-heavy)
Implementation plan step is explicit with approval gate
Files to touch are listed exhaustively
Acceptance Criteria:

All criteria are runnable/verifiable
No vague terms like "correctly", "properly", "well"
Specific inputs and expected outputs listed
Error cases are defined with exact error messages
Success cases include expected return values
Boundaries:

Permission tiers defined (✅ ⚠️ 🚫)
Testing scope is explicit (unit only, or specify otherwise)
File modification scope is clear
What NOT to do is explicitly stated
Scope:

Ticket covers one behavior, not multiple
No "and" statements in the goal
Dependencies on other tickets are noted
Success is measurable without human judgment
Red Flags in Ticket Writing
Immediate rewrites needed:

Goal mentions multiple unrelated behaviors
Acceptance criteria include subjective terms
No Context7 step for library-heavy work
Files to touch is missing or vague
No boundaries section
Testing expectations unclear
Warning signs:

Acceptance criteria focus on implementation details rather than behavior
Background context is longer than the actual requirements
Ticket assumes agent knowledge not explicitly provided
Success depends on visual judgment or "feel"
Ticket Templates by Common Use Cases
New Component Template
Goal: Create a [ComponentName] component that [specific behavior].

Background:
Follow the same patterns as src/components/[SimilarComponent].tsx for:
- Props interface structure
- Error boundary handling
- Loading states

Tech Stack:
- React 18+ with TypeScript
- Follow existing component patterns in /src/components

Research Step:
Use Context7 to fetch current docs for:
- React — component prop patterns and TypeScript integration

Implementation Plan:
Produce detailed step-by-step plan before coding.

Files to Touch:
- src/components/[ComponentName].tsx — new component
- src/components/index.ts — export new component
- src/components/__tests__/[ComponentName].test.tsx — component tests

Acceptance Criteria:
- Component renders without errors when required props provided
- Component displays [specific content] when [specific prop] is [value]
- Component calls [callback prop] when [specific interaction] occurs
- All existing tests continue to pass

Testing: Unit tests only.

Boundaries:
✅ Always: Follow existing component patterns, add TypeScript types
⚠️ Ask first: Adding new dependencies, new prop patterns not seen elsewhere
🚫 Never: Modify existing components, change shared utility functions
API Integration Template
Goal: Integrate [API name] to [specific functionality].

Background:
Follow the same error handling and response parsing patterns as src/api/[existingService].ts.

Tech Stack:
- Existing fetch wrapper in src/utils/api.ts
- TypeScript interfaces for all responses

Research Step:
Use Context7 to fetch current docs for:
- [API name] — authentication and endpoint specifications
- [HTTP client] — error handling patterns

Implementation Plan:
Produce detailed implementation plan before coding.

Files to Touch:
- src/api/[serviceName].ts — new service functions
- src/types/[serviceName].ts — response type definitions
- src/api/__tests__/[serviceName].test.ts — API service tests

Acceptance Criteria:
- [functionName]() returns expected data structure for valid requests
- [functionName]() throws [SpecificError] when API returns 400
- [functionName]() throws [SpecificError] when network fails
- All response data is properly typed (no TypeScript errors)
- Existing API tests continue to pass

Testing: Unit tests only for service functions, mock API responses.

Boundaries:
✅ Always: Use existing error handling patterns, add proper TypeScript types
⚠️ Ask first: Adding new error types, changing API base configuration
🚫 Never: Modify authentication logic, change existing API interfaces
Bug Fix Template
Goal: Fix [specific bug behavior] in [specific component/function].

Background:
Current behavior: [describe exact current behavior]
Expected behavior: [describe exact expected behavior]
Reproduction steps: [numbered list]
Related code: [file path where bug likely exists]

Research Step:
Use Context7 to fetch current docs for:
- [relevant library] — [specific feature that might be causing the bug]

Implementation Plan:
1. Reproduce the bug with a test case
2. Identify root cause
3. Implement fix
4. Verify fix with test case

Files to Touch:
- [specific file where fix needed] — implement bug fix
- [test file] — add regression test

Acceptance Criteria:
- Bug reproduction test case fails before fix
- Bug reproduction test case passes after fix
- [Specific behavior] now works as expected: [exact expected outcome]
- All existing tests continue to pass
- No new TypeScript errors introduced

Testing: Add regression test to prevent this bug from recurring.

Boundaries:
✅ Always: Add regression test, follow existing patterns
⚠️ Ask first: If fix requires changing interfaces used elsewhere
🚫 Never: Fix additional bugs not mentioned in this ticket