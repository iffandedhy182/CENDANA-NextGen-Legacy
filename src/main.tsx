import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let hasReloaded = false;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || hasReloaded) return;
    hasReloaded = true;
    window.location.reload();
  });

  registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      // Proactively check for new published builds when app regains focus
      const checkUpdate = () => {
        if (navigator.onLine) {
          void registration.update().catch(() => {});
        }
      };
      window.addEventListener('focus', checkUpdate);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') checkUpdate();
      });
    },
  });

  // Periodically poll /api/version to ensure PWA mode updates immediately if a new version is deployed
  setInterval(async () => {
    if (!navigator.onLine) return;
    try {
      const resp = await fetch('/api/version', { headers: { 'Cache-Control': 'no-cache' } });
      if (resp.ok) {
        const data = (await resp.json()) as { version?: string };
        const serverVersion = data.version;
        const cachedVersion = localStorage.getItem('kasbon_pwa_active_version');
        if (serverVersion) {
          if (!cachedVersion) {
            localStorage.setItem('kasbon_pwa_active_version', serverVersion);
          } else if (cachedVersion !== serverVersion) {
            localStorage.setItem('kasbon_pwa_active_version', serverVersion);
            if ('caches' in window) {
              const keys = await caches.keys();
              await Promise.all(keys.map((k) => caches.delete(k)));
            }
            const regs = await navigator.serviceWorker.getRegistrations();
            await Promise.all(regs.map((r) => r.unregister()));
            window.location.reload();
          }
        }
      }
    } catch {}
  }, 120_000);
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
