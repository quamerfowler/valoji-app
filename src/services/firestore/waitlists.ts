import {
  collection,
  doc,
  addDoc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../../lib/firebase";

export interface WaitlistData {
  title: string;
  slug: string;
  status: "draft" | "active" | "archived";
  description?: string;
  [key: string]: unknown;
}

export async function createWaitlist(data: WaitlistData) {
  const waitlistsRef = collection(db, "waitlists");
  const docRef = await addDoc(waitlistsRef, {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updateWaitlist(id: string, data: Partial<WaitlistData>) {
  const waitlistRef = doc(db, "waitlists", id);
  await updateDoc(waitlistRef, {
    ...data,
    updatedAt: serverTimestamp(),
  });
}
