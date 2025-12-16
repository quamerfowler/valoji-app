/**
 * Firestore Smoke Test - Backend Only
 *
 * Tests basic Firestore connectivity by writing and reading a document.
 * No UI changes required.
 *
 * Usage:
 * 1. Import in App.tsx: import { runFirestoreSmokeTest } from "./src/services/firestore/_smokeTest";
 * 2. Call in App component useEffect (see instructions below)
 * 3. Check expo.log or LOGS tab in Vibecode for results
 * 4. Check Firebase Console: Firestore Database > _smoke collection
 * 5. Remove the import and call after verification
 */

import {
  collection,
  doc,
  setDoc,
  getDoc,
  serverTimestamp,
} from "firebase/firestore";
import { Platform } from "react-native";
import { db } from "../../lib/firebase";

export async function runFirestoreSmokeTest(): Promise<void> {
  console.log("==========================================");
  console.log("[SMOKE TEST] Firestore connectivity test starting...");
  console.log("==========================================");

  const testDocId = `smoke_${Date.now()}`;
  const testDocRef = doc(collection(db, "_smoke"), testDocId);

  try {
    // Step 1: Write document to Firestore
    console.log("[SMOKE TEST] Step 1: Writing document to _smoke collection...");
    console.log("[SMOKE TEST] Document ID:", testDocId);

    const writeData = {
      createdAt: serverTimestamp(),
      device: Platform.OS,
      note: "valoji smoke test",
    };

    await setDoc(testDocRef, writeData);
    console.log("[SMOKE TEST] Write SUCCESS!");

    // Step 2: Read the document back
    console.log("[SMOKE TEST] Step 2: Reading document back...");

    const docSnapshot = await getDoc(testDocRef);

    if (!docSnapshot.exists()) {
      throw new Error("Document was written but could not be read back");
    }

    const readData = docSnapshot.data();
    console.log("[SMOKE TEST] Read SUCCESS!");
    console.log("[SMOKE TEST] Document data:", JSON.stringify(readData, null, 2));

    // Success summary
    console.log("==========================================");
    console.log("[SMOKE TEST] ALL TESTS PASSED!");
    console.log("==========================================");
    console.log("[SMOKE TEST] Firebase is connected and working.");
    console.log("");
    console.log("[SMOKE TEST] Verify in Firebase Console:");
    console.log("  Path: Firestore Database > _smoke > " + testDocId);
    console.log("  URL: https://console.firebase.google.com/project/[YOUR_PROJECT]/firestore/data/~2F_smoke~2F" + testDocId);
    console.log("");

  } catch (error) {
    console.error("==========================================");
    console.error("[SMOKE TEST] FAILED!");
    console.error("==========================================");

    if (error instanceof Error) {
      console.error("[SMOKE TEST] Error:", error.message);

      // Provide helpful troubleshooting based on error type
      if (error.message.includes("permission-denied")) {
        console.error("[SMOKE TEST] Firestore security rules are blocking writes.");
        console.error("[SMOKE TEST] Fix: Update Firestore rules to allow writes to _smoke collection");
      } else if (error.message.includes("unavailable") || error.message.includes("network")) {
        console.error("[SMOKE TEST] Network issue - cannot reach Firestore.");
        console.error("[SMOKE TEST] Fix: Check internet connection and Firebase project status");
      } else if (error.message.includes("invalid-argument") || error.message.includes("configuration")) {
        console.error("[SMOKE TEST] Firebase configuration issue.");
        console.error("[SMOKE TEST] Fix: Verify EXPO_PUBLIC_FIREBASE_* env variables are set correctly");
      }

      console.error("");
      console.error("[SMOKE TEST] Full error:", error);
    } else {
      console.error("[SMOKE TEST] Unknown error:", error);
    }

    console.error("");
    console.error("[SMOKE TEST] Troubleshooting checklist:");
    console.error("  1. Check .env has all EXPO_PUBLIC_FIREBASE_* variables");
    console.error("  2. Verify Firebase project exists at console.firebase.google.com");
    console.error("  3. Ensure Firestore Database is enabled (not just Realtime Database)");
    console.error("  4. Check Firestore security rules allow writes");
    console.error("");
  }
}
