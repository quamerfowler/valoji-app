/**
 * Firestore Development Smoke Test
 *
 * This file exports a function to test Firebase Firestore connectivity.
 * Call runFirestoreSmokeTest() from the React Native debugger console or
 * import and call it during development to verify the connection.
 *
 * Usage (in development):
 * 1. Import in any component temporarily: import { runFirestoreSmokeTest } from "../services/firestore/_devTest";
 * 2. Call runFirestoreSmokeTest() in a useEffect or on mount
 * 3. Check console logs for results
 * 4. Check Firebase Console for the created document
 */

import { createWaitlist } from "./waitlists";
import { addSubscriber, listSubscribers } from "./subscribers";

export async function runFirestoreSmokeTest(): Promise<void> {
  console.log("========================================");
  console.log("[FIRESTORE SMOKE TEST] Starting...");
  console.log("========================================");

  try {
    // Test 1: Create a waitlist document
    console.log("[TEST 1] Creating test waitlist document...");
    const waitlistId = await createWaitlist({
      title: "Test Waitlist",
      slug: "test-waitlist",
      status: "draft",
    });
    console.log("[TEST 1] SUCCESS - Waitlist created!");
    console.log("[TEST 1] Document ID:", waitlistId);

    // Test 2: Add a subscriber to the waitlist
    console.log("[TEST 2] Adding test subscriber...");
    const subscriberId = await addSubscriber(waitlistId, {
      email: "test@example.com",
      name: "Test User",
    });
    console.log("[TEST 2] SUCCESS - Subscriber added!");
    console.log("[TEST 2] Subscriber ID:", subscriberId);

    // Test 3: List subscribers
    console.log("[TEST 3] Listing subscribers...");
    const subscribers = await listSubscribers(waitlistId);
    console.log("[TEST 3] SUCCESS - Found", subscribers.length, "subscriber(s)");
    console.log("[TEST 3] Subscribers:", JSON.stringify(subscribers, null, 2));

    console.log("========================================");
    console.log("[FIRESTORE SMOKE TEST] ALL TESTS PASSED!");
    console.log("========================================");
    console.log("");
    console.log("Verify in Firebase Console:");
    console.log("  1. Go to: https://console.firebase.google.com");
    console.log("  2. Select project: valoji");
    console.log("  3. Navigate to: Firestore Database");
    console.log("  4. Look for: waitlists/" + waitlistId);
    console.log("  5. Check subcollection: waitlists/" + waitlistId + "/subscribers");
    console.log("");
  } catch (error) {
    console.log("========================================");
    console.log("[FIRESTORE SMOKE TEST] FAILED!");
    console.log("========================================");
    console.error("[ERROR]", error);

    if (error instanceof Error) {
      console.error("[ERROR MESSAGE]", error.message);
      console.error("[ERROR STACK]", error.stack);
    }

    console.log("");
    console.log("Troubleshooting:");
    console.log("  1. Check .env file has all EXPO_PUBLIC_FIREBASE_* variables");
    console.log("  2. Verify Firebase project exists and Firestore is enabled");
    console.log("  3. Check Firestore security rules allow writes");
    console.log("");
  }
}

// Export for global access in dev console
if (typeof global !== "undefined") {
  (global as Record<string, unknown>).runFirestoreSmokeTest = runFirestoreSmokeTest;
}
