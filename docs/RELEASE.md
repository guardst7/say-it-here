# Release and operations

Use Node 22 or newer. Run `npm ci`, install an available Playwright browser, then run `npm run check`. Run `npm run build` to produce dist, or `npm start` to serve it on localhost.

Deploy the whole dist folder to a stable HTTPS origin. Keep the active release available during deployment. Serve the service worker and HTML with revalidation enabled. Follow the browser's install menu. If using private hosting, complete the initial sign-in and install from the actual origin in the phone's browser. Run the device checklist in TEST_PLAN.md against that origin and record outcomes in HANDOFF.md.

To roll back, deploy a previous complete release from version control and repeat the offline/device smoke test. Preserve the same origin and compatible profile schema. User data stays in the browser. Use the app's backup before a device or origin change.

Review support findings with the communicator. Keep current outcomes and known issues in HANDOFF.md and update the requirements and ADR when a design decision changes.

## GitHub Pages

The Pages workflow builds from src, passes the Node and Chromium checks, and deploys only the static site artifact. Set Settings → Pages → Source to GitHub Actions once. Push to main or use Run workflow under Actions. The project URL is https://guardst7.github.io/say-it-here/.

The GitHub Pages and private Sites URLs use separate browser storage. Export favorites at the old address and import them at the new one if needed.
