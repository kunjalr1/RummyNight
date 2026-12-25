// Google sign-in, and copying records to the signed-in person's own area of Firestore.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { getAuth, connectAuthEmulator, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { getFirestore, connectFirestoreEmulator, collection, doc, onSnapshot, setDoc, writeBatch } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';

export function connect(config, kinds, on) {
  const app = initializeApp(config), auth = getAuth(app), db = getFirestore(app);
  if (config.emulator) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }
  const at = (kind, id) => doc(db, 'users', auth.currentUser.uid, kind, id);
  let stops = [];
  onAuthStateChanged(auth, user => {
    stops.forEach(stop => stop());
    stops = [];
    on.user(user);
    if (user) stops = kinds.map(kind => onSnapshot(collection(db, 'users', user.uid, kind), { includeMetadataChanges: true }, snap => {
      // Wait until the server has answered and has everything this device sent
      if (!snap.metadata.fromCache && !snap.metadata.hasPendingWrites) on.records(kind, snap.docs.map(d => d.data()));
    }, on.error));
  });
  return {
    signIn: () => signInWithPopup(auth, new GoogleAuthProvider()),
    signOut: () => signOut(auth),
    put: (kind, record) => setDoc(at(kind, record.id), record),
    remove(list) { // [kind, id] pairs
      const jobs = [];
      for (let i = 0; i < list.length; i += 400) {
        const batch = writeBatch(db);
        list.slice(i, i + 400).forEach(([kind, id]) => batch.delete(at(kind, id)));
        jobs.push(batch.commit());
      }
      return Promise.all(jobs);
    }
  };
}
