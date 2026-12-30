
import { initializeApp } from
  "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";

import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyB_ZBEBpIhMT7HE1zhHgid26kPAgBZFa7s",
  authDomain: "lumina-essences.firebaseapp.com",
  projectId: "lumina-essences",
  storageBucket: "lumina-essences.firebasestorage.app",
  messagingSenderId: "527335024155",
  appId: "1:527335024155:web:012810435dfa74fa9a3abe",
  measurementId: "G-NZYSSM8G2L"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

if (firebaseConfigurado) {
  const app = initializeApp(firebaseConfig);
  db = getFirestore(app);
}

export {
  db,
  firebaseConfigurado,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy
};
