
'use client';

import { useEffect, useState } from 'react';
import { onSnapshot, Query, DocumentData, CollectionReference } from 'firebase/firestore';
import { FirestorePermissionError } from '../errors';
import { errorEmitter } from '../error-emitter';

export function useCollection<T = DocumentData>(
  query: Query<T> | null
) {
  const [data, setData] = useState<T[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!query) {
      setData(null);
      setLoading(false);
      return;
    }

    setLoading(true);

    const unsubscribe = onSnapshot(
      query,
      (querySnapshot) => {
        const result: T[] = [];
        querySnapshot.forEach((doc) => {
          result.push({ id: doc.id, ...doc.data() } as any);
        });
        setData(result);
        setLoading(false);
        setError(null);
      },
      (err) => {
        // The path property is not available on all query types.
        // This is a limitation we'll accept for now for better error context.
        const path = (query as CollectionReference).path || 'unknown collection';
        const permissionError = new FirestorePermissionError({
            path: path,
            operation: 'list'
        });
        errorEmitter.emit('permission-error', permissionError);
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [query]); // Dependency changed to query object itself

  return { data, loading, error };
}
