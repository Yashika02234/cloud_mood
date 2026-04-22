import { initializeApp } from 'firebase/app';
import { getStorage, ref, deleteObject } from 'firebase/storage';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "dummy_api_key",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "dummy-app.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "dummy-app",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "dummy-app.appspot.com",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "0000000000",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:0000000000:web:dummy"
};

const app = initializeApp(firebaseConfig);
export const storage = getStorage(app);

// Helper to delete any file from Firebase by full URL
export const deleteFirebaseFileByUrl = async (url) => {
  if (!url) return;
  try {
    // Extract the relative path from the Firebase download URL.
    // Example URL: https://firebasestorage.googleapis.com/v0/b/app.appspot.com/o/journal_images%2Fmy_image.png?alt=media...
    const urlObj = new URL(url);
    const path = decodeURIComponent(urlObj.pathname.split('/o/')[1]);
    
    // Create a reference to the file to delete
    const fileRef = ref(storage, path);
    await deleteObject(fileRef);
  } catch (error) {
    console.warn("Failed to delete image from Firebase:", error);
  }
};
