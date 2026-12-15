// Configuração compartilhada do Firebase.
// A chave de API do Firebase identifica o projeto; a segurança deve ser feita
// pelas regras do Realtime Database e pela autenticação.

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyD7WGh4pWfgNzx3ksbj99Y_zcVRGX6-hk8",
  authDomain: "projeto-bizu-lanches.firebaseapp.com",
  databaseURL: "https://projeto-bizu-lanches-default-rtdb.firebaseio.com",
  projectId: "projeto-bizu-lanches",
  storageBucket: "projeto-bizu-lanches.firebasestorage.app",
  messagingSenderId: "819914408462",
  appId: "1:819914408462:web:d3de37475b2aeafa99b25f",
  measurementId: "G-M2X44BFX6S"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getDatabase(app);
