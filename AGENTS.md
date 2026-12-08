# Say It Here contributor instructions

Read [HANDOFF.md](HANDOFF.md), [product requirements](docs/PRD.md), [design](docs/DESIGN.md), and [architecture](docs/ARCHITECTURE.md) before changing communication flows. Use targeted verification proportionate to the change and preserve CI deployment gates. Record decisions, actual verification, limitations, and remaining work in HANDOFF.md after each meaningful implementation or release checkpoint.

- Implement only approved scope and respect approved upstream requirements. Reopen them only when concrete evidence shows a material problem.
- Reuse existing components and native browser capabilities. Do not add dependencies without approval.
- Preserve user data, accessibility, privacy, offline operation, and communication functionality.
- Do not repeat successful checks unless later changes invalidate them.
- Explain significant technical decisions, alternatives, tradeoffs, and recommendations before requesting owner approval.
- Prefer CLI and structured tools. Explain the purpose and scope of permission requests. If access is denied and no authorized alternative exists, report the blocker accurately.
- Use the established main-branch workflow unless a concrete conflict requires owner review. Do not automatically create branches or pull requests.
- Stop when approved acceptance criteria are satisfied; do not pursue indefinite polish.

Use synthetic messages in tests. Keep user text out of logs, URLs, network requests, and test artifacts. Preserve deliberate activation, the existing draft during quick replies, and immediate visual output for Care messages. Do not add clinical advice, emergency dispatch, cloud storage of messages, or a picture board without an explicit scope decision.
