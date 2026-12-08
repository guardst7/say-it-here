# Product requirements document

## Objective

Enable a literate English-speaking person who cannot reliably use speech to communicate in person using an iPhone or Android phone. A familiar listener should be able to understand a novel typed message, quick reply, or care need without an account in the app or an active network connection after offline setup.

## Requirements

| ID | Requirement | Acceptance |
| --- | --- | --- |
| PR-01 | Type a new message and speak or show it | Speak uses the exact current draft. Show opens readable full-screen text. The user can return and edit. |
| PR-02 | Quick replies and favorite phrases | Yes, No, Unsure, Wait, and Stop are easy to find. The person can add, edit, and remove favorites. A quick message leaves the draft intact. |
| PR-03 | Communication in care settings | Care opens in one action from Home. An urgent phrase shows in a second action. Include questions, refusal, clarification, a way to ask for an interpreter, and common care needs. |
| PR-04 | Install and operate offline | The app installs through a supported browser on a secure origin. Once the app reports cached assets ready, a cold offline load supports typing, Show, favorites, and Care while browser data remains available. |
| PR-05 | Audio and silent communication | Local voice output can be stopped, repeated, and tested. A supported fixed-phrase audio asset can play offline. Visual output remains usable when audio is unavailable. |
| PR-06 | Privacy and recovery | Persist preferences and user-saved phrases; the approved exception is user-controlled local history, enabled by default, of deliberately used typed composer messages. Limit backup import size, validate before commit, and keep the prior profile on error. Unused drafts and current display state stay in memory. |
| PR-07 | Accessible operation | Allow keyboard and screen reader navigation, clear focus, large targets, non-color labels, and zoom. Verify the actual user's access on their own phone. |
| PR-08 | Local message history | Optionally retain deliberate typed composer Speak and Show events in local IndexedDB; search, filter, use, and delete them while offline. History is excluded from backup. |

## First-release boundaries

No accounts in the app, cloud message storage, staff portal, team sharing, diagnosis, automatic outreach, phone-call routing, or clinical record. A hosted pilot can require host-level access. Picture Board should reuse the output experience in a later release. No printed materials are part of the communication workflow.

The PR-06 persistence rule has one approved exception: locally stored, user-controlled history of deliberately used typed composer messages. See the [Message History V1 design](FEATURE_DESIGN_MESSAGE_HISTORY.md). Unused drafts and other message sources remain unrecorded.

## Pilot evaluation

Ask the communicator to select five personally relevant messages. Measure correctly understood messages, effort, errors, and recovery from a failed sound output. Compare with their usual communication method. Use simulated care conversations to test urgent phrases, questions, consent-related clarification, and a quiet or noisy environment. A clinical reviewer and the communicator should review Care text before supervised use in care settings.
