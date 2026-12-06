# ADR 0001 — Static progressive web app

Status: Accepted for the Type & Speak release.

## Context

The first release is a focused composer and phrase board. It needs fast, low-risk offline startup and contains only a few screens. The planning proposal considered React, TypeScript, and IndexedDB for a larger configurable AAC product.

## Decision

Use semantic HTML, CSS and native JavaScript modules with a deterministic Node build. Use a single validated local profile and serve a static app over HTTPS. Build and verify offline behavior before adding more features.

## Consequences

The shipped app has no runtime library, API, or third-party asset dependency. Native controls supply the accessibility baseline. Explicit JavaScript contracts and tests replace framework state management. Revisit the UI architecture and storage if Picture Board, media libraries or richer vocabulary editing introduce requirements beyond a small profile.
