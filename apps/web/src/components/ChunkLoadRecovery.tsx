'use client';

import { useEffect } from 'react';

const RELOAD_KEY = 'vox-chunk-reload';

function isChunkLoadFailure(reason: unknown): boolean {
  if (!reason) return false;
  const message =
    reason instanceof Error
      ? `${reason.name} ${reason.message}`
      : typeof reason === 'string'
        ? reason
        : '';
  return /ChunkLoadError|Loading chunk|Failed to load chunk|chunk.*failed/i.test(message);
}

/**
 * After a new deploy, browsers may still have old HTML that references removed JS chunks.
 * Reload once when that happens so users pick up the latest build.
 */
export function ChunkLoadRecovery() {
  useEffect(() => {
    function tryRecover(reason: unknown) {
      if (!isChunkLoadFailure(reason)) return;
      if (sessionStorage.getItem(RELOAD_KEY)) return;
      sessionStorage.setItem(RELOAD_KEY, '1');
      window.location.reload();
    }

    const onError = (event: ErrorEvent) => tryRecover(event.error);
    const onRejection = (event: PromiseRejectionEvent) => tryRecover(event.reason);

    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);

    const clear = window.setTimeout(() => sessionStorage.removeItem(RELOAD_KEY), 30_000);

    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
      window.clearTimeout(clear);
    };
  }, []);

  return null;
}
