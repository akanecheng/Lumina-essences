
import { initializeApp } from
  "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  setDoc,
  serverTimestamp
} from
  "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

import {
  getStorage
} from
  "https://www.gstatic.com/firebasejs/13.5.1/firebase-storage.js";

import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut
} from
  "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
  getAnalytics,
  isSupported
} from
  "https://www.gstatic.com/firebasejs/13.5.1/firebase-analytics.js";

const firebaseConfig = {
  apiKey: "AIzaSyB_ZBEBpIhMT7HE1zhHgid26kPAgBZFa7s",
  authDomain: "lumina-essences.firebaseapp.com",
  projectId: "lumina-essences",
  storageBucket: "lumina-essences.firebasestorage.app",
  messagingSenderId: "527335024155",
  appId: "1:527335024155:web:012810435dfa74fa9a3abe",
  measurementId: "G-NZYSSM8G2L"
};

const app = initializeApp(firebaseConfig);

const db = getFirestore(app);
const storage = getStorage(app);
const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: "select_account"
});

let analytics = null;

isSupported()
  .then(supported => {
    if (supported) analytics = getAnalytics(app);
  })
  .catch(error => console.warn("Analytics:", error));

export {
  app,
  db,
  storage,
  auth,
  googleProvider,
  signInWithPopup,
  signOut,
  analytics,
  firebaseConfig,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  setDoc,
  serverTimestamp
};
