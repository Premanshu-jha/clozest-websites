# Code taken from the customer app

`cards/` and `serviceIcons.ts` are byte-for-byte copies of `src/cards` and `src/lib/serviceIcons.ts` in
apni-dukan-customer (commit 192eb2dc), so the salon's card and service pictures are drawn the same way on the web as in
the apps. Don't edit them here: change the app, copy again, then run `node web-src/build.mjs`.
`scripts/check_salon_page.mjs` fails when they differ from the app's `main`, or when a built file is stale.
