"use client";

import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Firebase Web SDK configuration is intentionally client-visible. Access to
// user data is enforced by Firebase Authentication and Firestore Security Rules.
const firebaseConfig = {
  apiKey: "AIzaSyDSYVwd8s7M1IGU3-PsukXPuK26cxaYbPI",
  authDomain: "syukatsu-mg.firebaseapp.com",
  projectId: "syukatsu-mg",
  storageBucket: "syukatsu-mg.firebasestorage.app",
  messagingSenderId: "309890820620",
  appId: "1:309890820620:web:3d681088e394723d8d1c29",
  measurementId: "G-XS83S9PDEL",
};

const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const firebaseAuth = getAuth(firebaseApp);
export const firestore = getFirestore(firebaseApp);

