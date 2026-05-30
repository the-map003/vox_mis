export type InstallPlatform = 'ios' | 'android' | 'desktop' | 'unknown';

const DISMISS_KEY = 'vox_pwa_install_dismissed_at';
const DISMISS_DAYS = 14;

export function isStandaloneDisplay(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    // iOS Safari
    ('standalone' in window.navigator && (window.navigator as Navigator & { standalone?: boolean }).standalone === true)
  );
}

export function detectInstallPlatform(): InstallPlatform {
  if (typeof navigator === 'undefined') return 'unknown';
  const ua = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(ua)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  if (/Windows|Macintosh|Linux/.test(ua) && 'onbeforeinstallprompt' in window) return 'desktop';
  return 'unknown';
}

export function isMobileUserAgent(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

export function shouldOfferInstall(): boolean {
  if (typeof window === 'undefined') return false;
  if (isStandaloneDisplay()) return false;

  const dismissed = localStorage.getItem(DISMISS_KEY);
  if (dismissed) {
    const at = Number(dismissed);
    if (Number.isFinite(at) && Date.now() - at < DISMISS_DAYS * 24 * 60 * 60 * 1000) {
      return false;
    }
  }

  const platform = detectInstallPlatform();
  if (platform === 'ios' || platform === 'android') return true;
  if (platform === 'desktop') return true;
  return isMobileUserAgent();
}

export function dismissInstallPrompt() {
  localStorage.setItem(DISMISS_KEY, String(Date.now()));
}

export function clearInstallDismissal() {
  localStorage.removeItem(DISMISS_KEY);
}

export function registerServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (process.env.NODE_ENV === 'development') {
    // Still register in dev so install flow can be tested on localhost
  }
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* optional — install may still work on iOS via manifest */
    });
  });
}

export type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

export function isBeforeInstallPromptEvent(e: Event): e is BeforeInstallPromptEvent {
  return 'prompt' in e && typeof (e as BeforeInstallPromptEvent).prompt === 'function';
}
