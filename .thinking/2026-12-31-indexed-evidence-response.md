## Problem Framing

The existing artifact read returns indexed text without explicit snapshot provenance.

## Approach

Add an opt-in response format to the existing read tool, using content and metadata from one indexed row.

## Key Decisions

Keep default text behavior, tool count, permissions and hosting unchanged. Bind indexed text to its hash and retain distinct modification, indexing and retrieval timestamps. Do not infer a source revision, authority, freshness or authorization.

## Outcome

Prepared bounded fixtures and tests for success, missing text, malformed metadata and hash inconsistency. Actual deployment and live consumer use require separate verification.
