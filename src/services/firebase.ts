import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyB_bIVJI0Ifk7qBZtIAjbpNOMt2w_SvqGQ",
  authDomain: "jarvis-mobile-8d23a.firebaseapp.com",
  databaseURL:
    "https://jarvis-mobile-8d23a-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "jarvis-mobile-8d23a",
  storageBucket: "jarvis-mobile-8d23a.firebasestorage.app",
  messagingSenderId: "718959178904",
  appId: "1:718959178904:web:77348e29a88c95d298cced",
};

const app = initializeApp(firebaseConfig);

export const database = getDatabase(app);