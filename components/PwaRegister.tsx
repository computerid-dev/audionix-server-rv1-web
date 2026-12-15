'use client';

import { useEffect } from 'react';
import { captureInstallPrompt } from '@/lib/pwa';

/** Registers the service worker (production only) and prints the build signature. */
export function PwaRegister() {
  useEffect(() => {
    captureInstallPrompt();

    console.info(
      '%cAudionix v1.5.0%c  by Nugroho Yuli Rahmadhani',
      'font-weight:700;color:#3B82F6',
      'color:inherit'
    );

    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // offline support is optional; the app still works without it
    });
  }, []);

  return null;
}
