// src/firebase.js
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// 🔧 Replace with your Firebase project config from:
//    Firebase Console → Project Settings → Your apps → SDK setup
const firebaseConfig = {
  apiKey: "AIzaSyDIA1be911MPW5XoVGOjgMvGGBwFnG4R4E",
  authDomain: "anonymous-message-app-13b9c.firebaseapp.com",
  projectId: "anonymous-message-app-13b9c",
  storageBucket: "anonymous-message-app-13b9c.firebasestorage.app",
  messagingSenderId: "196147675317",
  appId: "1:196147675317:web:10fb26709680f067957efc",
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
