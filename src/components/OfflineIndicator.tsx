import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { getLocalAboutAppConfig } from '../services/kasbonStore';
import { getActiveAppVersion } from '../utils/changelogConfig';
import { APP_INFO } from '../config/appInfo';

export const OfflineIndicator: React.FC = () => {
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [versionText, setVersionText] = useState('v2.0.1');

  useEffect(() => {
    const goOffline = () => setIsOffline(true);
    const goOnline = () => setIsOffline(false);

    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);

    const cfg = getLocalAboutAppConfig();
    const ver = getActiveAppVersion(cfg);
    if (ver) setVersionText(ver);

    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-[calc(4rem+env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-40 px-4 py-3 rounded-2xl bg-[#26231D] dark:bg-[#2F2418] border border-[#C8AD7F]/40 text-[#FAF5E8] text-xs font-semibold shadow-lg flex flex-col items-center gap-1.5 whitespace-nowrap no-print"
    >
      <div className="flex items-center gap-2">
        <WifiOff className="w-3.5 h-3.5 text-[#E8C568] shrink-0" />
        <span>Mode offline · Perubahan akan tersinkronisasi saat online</span>
      </div>
      <div className="text-[10px] text-[#D4AF37]/90 font-medium tracking-wide border-t border-[#C8AD7F]/20 pt-1 w-full text-center">
        CENDANA by KStudio Project • {versionText}
      </div>
    </div>
  );
};

