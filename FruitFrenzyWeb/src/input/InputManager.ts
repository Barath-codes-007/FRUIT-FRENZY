/**
 * Unified fullscreen + keyboard + active-gameplay gesture lock helpers.
 * Prevents accidental scrolling, pull-to-refresh, and text selection ONLY
 * while actively inside the gameplay canvas, preserving normal website scrolling everywhere else.
 */
export function isFullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const el = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void>;
  };
  return Boolean(document.fullscreenEnabled || el.requestFullscreen || el.webkitRequestFullscreen);
}

export function isFullscreenActive(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as Document & { webkitFullscreenElement?: Element | null };
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

export async function toggleFullscreen(target?: HTMLElement | null): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  const doc = document as Document & {
    webkitFullscreenElement?: Element | null;
    webkitExitFullscreen?: () => Promise<void>;
  };
  try {
    if (doc.fullscreenElement || doc.webkitFullscreenElement) {
      if (doc.exitFullscreen) await doc.exitFullscreen();
      else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      return false;
    }
    const el = (target ?? document.documentElement) as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void>;
    };
    if (el.requestFullscreen) {
      await el.requestFullscreen();
      return true;
    }
    if (el.webkitRequestFullscreen) {
      await el.webkitRequestFullscreen();
      return true;
    }
  } catch {
    // Graceful fallback (e.g., iPhone Safari where element fullscreen is restricted)
  }
  return isFullscreenActive();
}

export function setGameplayScrollLock(locked: boolean): void {
  if (typeof document === 'undefined') return;
  if (locked) {
    document.body.classList.add('ff-playing-lock');
  } else {
    document.body.classList.remove('ff-playing-lock');
  }
}

export function detectDeviceProfile(): {
  isTouch: boolean;
  isLowMemory: boolean;
  isMobileViewport: boolean;
  recommendedQuality: 'high' | 'balanced' | 'low';
} {
  if (typeof window === 'undefined') {
    return { isTouch: false, isLowMemory: false, isMobileViewport: false, recommendedQuality: 'balanced' };
  }
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const isMobileViewport = Math.min(window.innerWidth, window.innerHeight) < 600;
  const nav = navigator as Navigator & { deviceMemory?: number; hardwareConcurrency?: number };
  const mem = nav.deviceMemory ?? 4;
  const cores = nav.hardwareConcurrency ?? 4;
  const isLowMemory = mem <= 2 || cores <= 2;

  let recommendedQuality: 'high' | 'balanced' | 'low' = 'high';
  if (isLowMemory) recommendedQuality = 'low';
  else if (isMobileViewport || mem <= 4) recommendedQuality = 'balanced';

  return { isTouch, isLowMemory, isMobileViewport, recommendedQuality };
}
