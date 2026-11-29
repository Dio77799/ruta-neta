# Contributing

Thanks for helping. A few rules keep the app small and easy to review:

1. **No dependencies and no build step** for the web app. Plain HTML, CSS and JavaScript. The only packages live in
   `movil/` and are used to build the Android APK.
2. **Nothing leaves the device.** No accounts, no servers, no analytics. Data stays in the browser or the phone.
3. **Math goes in `js/calc.js`** and is tested in `pruebas/calc.test.js`. Every fix comes with a test that fails
   without it. Run `node pruebas/calc.test.js` and `node pruebas/pdf.test.js` before sending a pull request.
4. When you change files the offline mode caches, bump `VERSION` in `sw.js`.
5. Small pull requests, one change each. Say how you tested it (browser, phone or APK).

## How to take an issue

1. Pick one from the pinned **Roadmap** issue or the `good first issue` label.
2. Comment that you want it. We assign it to you so two people don't do the same work.
3. If you go quiet for two weeks, the issue opens up again.
4. For a new idea, open a proposal with the template first.

## Ideas to start with

* English version of the app (see the open translation issue).
* More currencies and fuel units.
* Scheduled task reminders in the Android app while it is closed.
