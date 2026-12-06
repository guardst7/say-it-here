# Say It Here handoff

Last updated December 6, 2026. Refresh this file after scope, implementation, verification, or deployment changes.

## Scope and decisions

- The first release is English Type & Speak for nearby conversations. Picture Board is a future classroom feature.
- The working project is `C:\Repos\say-it-here`. The existing Word proposal, pilot guide, and build specification are historical planning material. Markdown requirements describe the implementation.
- Default output from one-tap phrases is on-screen. Audio is explicitly activated unless the communicator chooses automatic phrase speech.
- Implementation checkpoint: Type & Speak, Care, Settings, backup validation, seven fixed audio clips, and offline caching are implemented. All 17 automated checks passed in Chrome: 11 model and audio tests, 6 browser tests including cold offline reload and cached WAV playback. Physical-device and care-language review are pending.

## Next checkpoint

Publish the static build to the private HTTPS site. Confirm the deployed version, then follow the iPhone and Android checks in docs/TEST_PLAN.md.
