
'use client';

import React, { useEffect } from 'react';
import { errorEmitter } from '@/firebase/error-emitter';
import { useToast } from '@/hooks/use-toast';
import { FirestorePermissionError } from '@/firebase/errors';

export function FirebaseErrorListener() {
  const { toast } = useToast();

  useEffect(() => {
    const handlePermissionError = (error: FirestorePermissionError) => {
      console.error('Firestore Permission Error:', error.publicMessage, error.context);
      
      toast({
        variant: 'destructive',
        title: 'Permission Denied',
        description: error.publicMessage,
      });

      // In a real app, you might want to throw the error in dev
      if (process.env.NODE_ENV === 'development') {
        // This will be caught by Next.js's error overlay
        throw error;
      }
    };

    errorEmitter.on('permission-error', handlePermissionError);

    return () => {
      errorEmitter.off('permission-error', handlePermissionError);
    };
  }, [toast]);

  return null;
}
