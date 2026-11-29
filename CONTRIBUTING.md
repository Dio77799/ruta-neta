# Contributing

Thanks for helping. A few rules keep the app small and easy to review:

1. **No dependencies and no build step** for the web app. Plain HTML, CSS and JavaScript. The only packages live in
   `movil/` and are used to build the Android APK.
2. **Nothing leaves the device.** No accounts, no servers, no analytics. Data stays in the browser or the phone.
3. **Math goes in `js/calc.js`** and is tested in `pruebas/calc.test.js`. Every fix comes with a test that fails
   without it. Run `node pruebas/calc.test.js` and `node pruebas/pdf.test.js` before sending a pull request.
4. When you change files the offline mode caches, bump `VERSION` in `sw.js`.
5. Small pull requests, one change each. Say how you tested it (browser, phone or APK).

## Ideas to start with

* English version of the app (see the open translation issue).
* More currencies and fuel units.
* Scheduled task reminders in the Android app while it is closed.
