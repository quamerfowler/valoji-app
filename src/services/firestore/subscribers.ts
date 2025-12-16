import {
  collection,
  addDoc,
  query,
  orderBy,
  getDocs,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../../lib/firebase";

export interface SubscriberData {
  email: string;
  name?: string;
  [key: string]: unknown;
}

export async function addSubscriber(waitlistId: string, subscriber: SubscriberData) {
  const subscribersRef = collection(db, "waitlists", waitlistId, "subscribers");
  const docRef = await addDoc(subscribersRef, {
    ...subscriber,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function listSubscribers(waitlistId: string) {
  const subscribersRef = collection(db, "waitlists", waitlistId, "subscribers");
  const q = query(subscribersRef, orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
}
