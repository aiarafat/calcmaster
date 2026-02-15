"use client";

import { initializeFirebase } from ".";
import { FirebaseProvider } from "./provider";
import React from 'react';
import type { FirebaseApp } from "firebase/app";
import type { Auth } from "firebase/auth";
import type { Firestore } from "firebase/firestore";

interface FirebaseInstances {
  firebaseApp: FirebaseApp;
  auth: Auth;
  firestore: Firestore;
}

export function FirebaseClientProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [instances, setInstances] = React.useState<FirebaseInstances | null>(null);

  React.useEffect(() => {
    setInstances(initializeFirebase());
  }, []);

  return (
    <FirebaseProvider
      firebaseApp={instances?.firebaseApp ?? null}
      auth={instances?.auth ?? null}
      firestore={instances?.firestore ?? null}
    >
      {children}
    </FirebaseProvider>
  );
}
