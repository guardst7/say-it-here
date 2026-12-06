# Say It Here handoff

Last updated December 6, 2026. Refresh this file after scope, implementation, verification, or deployment changes.

## Scope and decisions

- The first release is English Type & Speak for nearby conversations. Picture Board is a future classroom feature.
- The working project is `C:\Repos\say-it-here`. The existing Word proposal, pilot guide, and build specification are historical planning material. Markdown requirements describe the implementation.
- Default output from one-tap phrases is on-screen. Audio is explicitly activated unless the communicator chooses automatic phrase speech.
- Implementation checkpoint: Type & Speak, Care, Settings, backup validation, seven fixed audio clips, and offline caching are implemented. All 17 automated checks passed in Chrome: 11 model and audio tests, 6 browser tests including cold offline reload and cached WAV playback. Physical-device and care-language review are pending.

## Deployment checkpoint

- Private HTTPS release is live at https://say-it-here.bracedpage256.chatgpt.site. Sign in with the publishing ChatGPT account in the phone browser before installation.
- Deployed source commit: 5acdc31ed4d5269926f49bb41d0d146c666df8be. Built release: 4433157d371b0981. Chrome's non-incognito installability check passed on the local build. Signed-out requests to the live origin returned the expected sign-in page.
- Reviewed the desktop layout, Pixel-sized portrait layout, and full-screen Show. The real iPhone and Android installation, screen readers, local speech, and offline startup after sign-in remain unverified.

Source repository: https://github.com/guardst7/say-it-here.

## Next checkpoint

Test on the intended phone with the communicator using docs/TEST_PLAN.md. Confirm physical installation, airplane-mode startup, sound routing, and five personally relevant phrases. Keep the site's private audience for the pilot. Revisit sharing and classroom vocabulary as separate decisions.
