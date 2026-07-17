// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAd5ac-kgLIgRWy7si70tRaRWW003AfZTk",
  authDomain: "react-todo-list-d2bab.firebaseapp.com",
  projectId: "react-todo-list-d2bab",
  storageBucket: "react-todo-list-d2bab.firebasestorage.app",
  messagingSenderId: "365925386154",
  appId: "1:365925386154:web:428aab44b1169dc100cdd3"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

import { getFirestore } from "firebase/firestore";
export const db = getFirestore(app);

// Add these to your existing firebase.js file
import { getAuth, GoogleAuthProvider } from "firebase/auth";

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();