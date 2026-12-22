import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database"; // Agar Realtime Database use kar rahe hain
import { getAuth } from "firebase/auth";

const firebaseConfig = {
 
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
export const auth = getAuth(app);