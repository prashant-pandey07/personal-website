# CC-AI Kura: setup

Firebase project `project-0ai` is already set in `config.js`. No sign-in or team code is used.

## One-time steps
1. Firebase console > **Build > Firestore Database**: create the database if you have not.
2. **Rules** tab: paste `firestore.rules` and press **Publish**.
3. Put the site online. In this folder:
   `npm install -g firebase-tools`, `firebase login`, `firebase deploy --project project-0ai`
   (This publishes the site and the rules.) The address is usually https://project-0ai.web.app
   Any other static host also works.

## Test
1. Open the site, enter a name, save a conversation. The header should say **Saved online**.
2. Check that `conversations` appears in the Firestore console.
3. On another phone, join with another name and approve it under **Team**. Then edit it on the first phone.

## Warning: temporary open rules
Anyone who finds the project settings or the site can read, change or delete all data, and use up the free quota.
- Share the link only with your team.
- Download a backup often: **Team > Download training data** (untick "Only approved").
- Do not commit `config.js` to a public repository (`config.example.js` is the blank copy).
- Close the rules when the temporary period ends. Secure rules need sign-in code, so update the website at the same time.

## Notes
- A member who clears browser data or changes phone gets a new ID and cannot edit older work from the new one.
- Move practice data online: **Mine > Download backup**, then **Write > Add many at once > Upload**.
