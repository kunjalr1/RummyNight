# Rummy night

A score keeper for Indian rummy. One person keeps score; the app tracks the dealer, rounds, timer and totals.

- `score.js`: scoring rules and dealer rotation, with no screens in it
- `index.html`: the screens
- `sync.js`: decides what to save to, and take from, the signed-in account
- `cloud.js`: Google sign-in and Firestore
- `config.js`: which Firebase project to use
- `firestore.rules`: who can read what. Publish changes in the Firebase console
- `test/`: run with `node --test`

There is no build step. Scores are always saved in the browser on the device. After signing in with Google, they are also saved to that person's private area in Firestore.

This repository is public, so keep real names and scores out of it.
