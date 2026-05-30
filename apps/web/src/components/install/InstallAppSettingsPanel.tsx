'use client';

import { useEffect, useState } from 'react';
import { Smartphone, Monitor } from 'lucide-react';
import { toast } from 'sonner';
import {
  clearInstallDismissal,
  detectInstallPlatform,
  isBeforeInstallPromptEvent,
  isStandaloneDisplay,
  registerServiceWorker,
  type BeforeInstallPromptEvent,
  type InstallPlatform,
} from '@/lib/pwa';
import { InstallAppActions, InstallAppInstructions } from './InstallAppInstructions';

export function InstallAppSettingsPanel() {
  const [platform, setPlatform] = useState<InstallPlatform>('unknown');
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installing, setInstalling] = useState(false);
  const standalone = isStandaloneDisplay();

  useEffect(() => {
    registerServiceWorker();
    setPlatform(detectInstallPlatform());

    const onBip = (e: Event) => {
      e.preventDefault();
      if (isBeforeInstallPromptEvent(e)) {
        setDeferredPrompt(e);
        setPlatform(detectInstallPlatform());
      }
    };

    window.addEventListener('beforeinstallprompt', onBip);
    return () => window.removeEventListener('beforeinstallprompt', onBip);
  }, []);

  async function handleInstall() {
    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      await deferredPrompt.userChoice;
    } catch {
      /* cancelled */
    } finally {
      setInstalling(false);
      setDeferredPrompt(null);
    }
  }

  function handleShowBannerAgain() {
    clearInstallDismissal();
    toast.success('Install reminder will show again on your next visit.');
  }

  const canNativeInstall = Boolean(deferredPrompt) && platform !== 'ios';
  const Icon = platform === 'desktop' ? Monitor : Smartphone;

  if (standalone) {
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6">
        <h3 className="text-base font-semibold">Install app</h3>
        <p className="text-sm text-slate-500 mt-1">
          You are already using Vox Amoris from your home screen or installed app.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-4">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-[var(--accent-400)]/10 p-2.5">
          <Icon className="h-6 w-6 text-[var(--accent-500)]" />
        </div>
        <div>
          <h3 className="text-base font-semibold">Install app</h3>
          <p className="text-sm text-slate-500 mt-1">
            Save Vox Amoris on your {platform === 'ios' ? 'iPhone or iPad' : platform === 'android' ? 'phone' : 'device'} for quick access — like a native app.
          </p>
        </div>
      </div>

      <InstallAppInstructions platform={platform} canNativeInstall={canNativeInstall} />

      {platform === 'desktop' && !canNativeInstall && (
        <p className="rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/50 px-3 py-2 text-xs text-amber-900 dark:text-amber-100">
          Install works best in Chrome or Edge over HTTPS. On iPhone, use Safari and Add to Home Screen.
        </p>
      )}

      <InstallAppActions
        platform={platform}
        canNativeInstall={canNativeInstall}
        installing={installing}
        onInstall={handleInstall}
      />

      {platform === 'ios' && (
        <p className="text-[11px] text-slate-400">
          Use Safari for Add to Home Screen. Other browsers on iOS may not support installing.
        </p>
      )}

      <div className="pt-2 border-t border-[var(--border)]">
        <button
          type="button"
          onClick={handleShowBannerAgain}
          className="text-sm font-medium text-[var(--accent-500)] hover:underline"
        >
          Show install reminder on next visit
        </button>
      </div>
    </div>
  );
}
