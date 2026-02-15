'use client';

import { Auth, onAuthStateChanged, User } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { useAuth, useFirestore } from '../';
import { doc, setDoc, serverTimestamp, getDoc, DocumentData, onSnapshot } from 'firebase/firestore';
import { FirestorePermissionError } from '../errors';
import { errorEmitter } from '../error-emitter';

export interface AppUser extends User, DocumentData {}

export function useUser() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const auth = useAuth();
  const firestore = useFirestore();

  useEffect(() => {
    if (!auth || !firestore) {
      setLoading(false);
      return;
    }

    const unsubscribeAuth = onAuthStateChanged(auth, async (userAuth) => {
      if (userAuth) {
        const userDocRef = doc(firestore, `users/${userAuth.uid}`);
        
        // Use onSnapshot to listen for real-time updates
        const unsubscribeSnapshot = onSnapshot(userDocRef, 
          (docSnap) => {
            if (docSnap.exists()) {
              const userDocData = docSnap.data();
              setUser({ ...userAuth, ...userDocData });
            } else {
              // This case might happen if the doc is deleted while user is logged in
              // Or on first login before doc is created.
              // We'll rely on the create-user logic in the sign-up/sign-in flows.
              setUser(userAuth as AppUser);
            }
            setLoading(false);
          },
          (error) => {
             if (error instanceof Error && 'code' in error && (error as any).code.includes('permission-denied')) {
               const permissionError = new FirestorePermissionError({
                  path: userDocRef.path,
                  operation: 'get',
              });
              errorEmitter.emit('permission-error', permissionError);
            } else {
              console.error("Error fetching user document: ", error);
            }
            // Still provide the basic auth user data on error
            setUser(userAuth as AppUser);
            setLoading(false);
          }
        );

        // Return the snapshot listener unsubscriber to clean up
        return () => unsubscribeSnapshot();

      } else {
        setUser(null);
        setLoading(false);
      }
    });

    return () => unsubscribeAuth();
  }, [auth, firestore]);

  return { user, loading };
}
