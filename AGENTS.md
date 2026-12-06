# Say It Here contributor instructions

Read [HANDOFF.md](HANDOFF.md), [product requirements](docs/PRD.md), [design](docs/DESIGN.md), and [architecture](docs/ARCHITECTURE.md) before changing communication flows. Run `npm run check` before handing off a change. Record decisions, current verification, and remaining work in HANDOFF.md after each meaningful implementation or release checkpoint.

Use synthetic messages in tests. Keep user text out of logs, URLs, network requests, and test artifacts. Preserve deliberate activation, the existing draft during quick replies, and immediate visual output for Care messages. Do not add clinical advice, emergency dispatch, cloud storage of messages, or a picture board without an explicit scope decision.
