// 1) Paste your Firebase web app config here (see SETUP.md).
// While apiKey is empty the site runs in PRACTICE MODE: data stays on one device only.
window.CCAI_CONFIG = {
  firebase: {
    apiKey: "",
    authDomain: "",
    projectId: "",
    storageBucket: "",
    messagingSenderId: "",
    appId: ""
  },
  sdkVersion: "13.4.0",
  teamGoal: 3000,        // conversations the team wants to collect
  informalShare: 30      // target % informal (the rest formal)
};
