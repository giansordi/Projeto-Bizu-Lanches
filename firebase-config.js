// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyD7WGh4pWfgNzx3ksbj99Y_zcVRGX6-hk8",
  authDomain: "projeto-bizu-lanches.firebaseapp.com",
  projectId: "projeto-bizu-lanches",
  storageBucket: "projeto-bizu-lanches.firebasestorage.app",
  messagingSenderId: "819914408462",
  appId: "1:819914408462:web:d3de37475b2aeafa99b25f",
  measurementId: "G-M2X44BFX6S"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);