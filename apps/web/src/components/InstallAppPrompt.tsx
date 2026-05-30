'use client';

import { useEffect, useState } from 'react';
import { X, Smartphone, Monitor } from 'lucide-react';
import {
  detectInstallPlatform,
  dismissInstallPrompt,
  isBeforeInstallPromptEvent,
  isStandaloneDisplay,
  registerServiceWorker,
  shouldOfferInstall,
  type BeforeInstallPromptEvent,
  type InstallPlatform,
} from '@/lib/pwa';
import { InstallAppActions, InstallAppInstructions } from '@/components/install/InstallAppInstructions';

export function InstallAppPrompt() {
  const [visible, setVisible] = useState(false);
  const [platform, setPlatform] = useState<InstallPlatform>('unknown');
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    registerServiceWorker();
  }, []);

  useEffect(() => {
    if (isStandaloneDisplay()) return;

    const p = detectInstallPlatform();
    setPlatform(p);

    const show = () => {
      if (!shouldOfferInstall()) return;
      const current = detectInstallPlatform();
      // Desktop: only show when the browser is ready to install (see onBip below).
      // Avoid a banner that says "Install app" with no install button.
      if (current === 'desktop') return;
      setVisible(true);
    };

    const timer = window.setTimeout(show, 2500);

    const onBip = (e: Event) => {
      e.preventDefault();
      if (isBeforeInstallPromptEvent(e)) {
        setDeferredPrompt(e);
        setPlatform(detectInstallPlatform());
        if (shouldOfferInstall()) {
          setVisible(true);
        }
      }
    };

    window.addEventListener('beforeinstallprompt', onBip);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('beforeinstallprompt', onBip);
    };
  }, []);

  function handleDismiss() {
    dismissInstallPrompt();
    setVisible(false);
  }

  async function handleInstall() {
    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setVisible(false);
      dismissInstallPrompt();
    } catch {
      /* user cancelled */
    } finally {
      setInstalling(false);
      setDeferredPrompt(null);
    }
  }

  if (!visible) return null;

  const canNativeInstall = Boolean(deferredPrompt) && platform !== 'ios';
  const Icon = platform === 'desktop' ? Monitor : Smartphone;

  return (
    <div
      className="fixed inset-x-0 bottom-16 lg:bottom-0 z-[100] p-4 pb-[max(0.5rem,env(safe-area-inset-bottom))] pointer-events-none"
      role="dialog"
      aria-labelledby="install-app-title"
      aria-describedby="install-app-desc"
    >
      <div className="pointer-events-auto mx-auto max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-2xl ring-1 ring-black/5 dark:ring-white/10 overflow-hidden">
        <div className="bg-[var(--accent-400)] px-4 py-3 flex items-center gap-3">
          <div className="rounded-xl bg-white/15 p-2">
            <Icon className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1 min-w-0 text-white">
            <h2 id="install-app-title" className="font-semibold text-base">
              Install Vox Amoris
            </h2>
            <p id="install-app-desc" className="text-xs text-white/85">
              Save this system on your {platform === 'ios' ? 'iPhone or iPad' : platform === 'android' ? 'phone' : 'device'} for quick access.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            className="rounded-lg p-1.5 text-white/90 hover:bg-white/10 shrink-0"
            aria-label="Dismiss"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-4 py-4">
          <InstallAppInstructions platform={platform} canNativeInstall={canNativeInstall} />

          {platform === 'desktop' && !canNativeInstall && (
            <p className="mt-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/50 px-3 py-2 text-xs text-amber-900 dark:text-amber-100">
              Install is only supported in Chromium browsers (Chrome, Edge) over HTTPS. Firefox and Safari on desktop do not install this as an app. On a phone, open the site in Chrome (Android) or Safari (iPhone).
            </p>
          )}

          <InstallAppActions
            platform={platform}
            canNativeInstall={canNativeInstall}
            installing={installing}
            onInstall={handleInstall}
            onDismiss={handleDismiss}
          />

          {platform === 'ios' && (
            <p className="mt-3 text-[11px] text-slate-400 text-center">
              Use Safari for Add to Home Screen. Other browsers on iOS may not support installing.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
