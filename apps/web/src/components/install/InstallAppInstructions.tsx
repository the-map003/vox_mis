'use client';

import { Download, Share } from 'lucide-react';
import type { InstallPlatform } from '@/lib/pwa';
import { cn } from '@/lib/utils';

export function InstallAppInstructions({
  platform,
  canNativeInstall,
}: {
  platform: InstallPlatform;
  canNativeInstall: boolean;
}) {
  if (platform === 'ios') {
    return (
      <ol className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300 list-decimal list-inside">
        <li>
          Tap <Share className="inline h-4 w-4 align-text-bottom mx-0.5" /> <strong>Share</strong> in the Safari toolbar (bottom or top).
        </li>
        <li>
          Scroll and tap <strong>Add to Home Screen</strong>.
        </li>
        <li>
          Tap <strong>Add</strong> — the app icon will appear on your home screen.
        </li>
      </ol>
    );
  }

  if (platform === 'android') {
    return (
      <ol className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300 list-decimal list-inside">
        <li>Tap <strong>Install app</strong> below, or open the browser menu (⋮).</li>
        <li>
          Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.
        </li>
        <li>Confirm — open Vox Amoris from your home screen like any app.</li>
      </ol>
    );
  }

  if (canNativeInstall) {
    return (
      <ol className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300 list-decimal list-inside">
        <li>Click <strong>Install app</strong> below.</li>
        <li>Confirm the browser install dialog.</li>
        <li>Launch Vox Amoris from your Start menu, taskbar, or desktop shortcut.</li>
      </ol>
    );
  }

  return (
    <ol className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300 list-decimal list-inside">
      <li>
        In <strong>Chrome</strong> or <strong>Edge</strong>, look for the install icon (⊕ or monitor) in the address bar on the right.
      </li>
      <li>
        Or open the browser menu (⋮) and choose <strong>Install Vox Amoris</strong> or <strong>Install app</strong>.
      </li>
      <li>Confirm — the app opens in its own window without the browser tabs.</li>
    </ol>
  );
}

export function InstallAppActions({
  platform,
  canNativeInstall,
  installing,
  onInstall,
  onDismiss,
  dismissLabel = 'Not now',
}: {
  platform: InstallPlatform;
  canNativeInstall: boolean;
  installing: boolean;
  onInstall: () => void;
  onDismiss?: () => void;
  dismissLabel?: string;
}) {
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {canNativeInstall && (
        <button
          type="button"
          onClick={onInstall}
          disabled={installing}
          className="inline-flex flex-1 min-w-[140px] items-center justify-center gap-2 rounded-xl bg-[var(--accent-400)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-300)] disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          {installing ? 'Installing…' : 'Install app'}
        </button>
      )}
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className={cn(
            'rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/5',
            !canNativeInstall && 'flex-1',
          )}
        >
          {canNativeInstall ? dismissLabel : platform === 'desktop' ? 'Close' : 'Got it'}
        </button>
      )}
    </div>
  );
}
