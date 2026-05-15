import AsyncStorage from "@react-native-async-storage/async-storage";
import { initializeApp, getApp, getApps } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getAuth,
  getReactNativePersistence,
  initializeAuth,
  sendEmailVerification,
  signInWithCustomToken,
  signInWithEmailAndPassword,
  signOut
} from "firebase/auth";

let authInstance = null;

export function ensureFirebaseAuth(config) {
  if (!config?.apiKey) {
    throw new Error("Firebase config is missing from bootstrap data.");
  }

  const app = getApps().length ? getApp() : initializeApp(config);
  if (authInstance) return authInstance;

  try {
    authInstance = initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage)
    });
  } catch (error) {
    authInstance = getAuth(app);
  }

  return authInstance;
}

export async function createEmailAccount(auth, email, password) {
  const result = await createUserWithEmailAndPassword(auth, email, password);
  await sendEmailVerification(result.user);
  await signOut(auth);
  return result.user;
}

export function signInEmail(auth, email, password) {
  return signInWithEmailAndPassword(auth, email, password);
}

export function signInCustom(auth, token) {
  return signInWithCustomToken(auth, token);
}

export function signOutFirebase(auth) {
  return signOut(auth);
}
