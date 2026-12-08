import React, { useEffect, useMemo } from 'react';
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type { FeatureUpdateItem } from '../types/kasbon';
import { countUnreadFeatureUpdates } from '../utils/featureUpdates';
import { formatShortDateID } from '../utils/finance';
import { formatNotificationRelativeTime } from '../utils/devNotifications';

interface UserUpdateNotificationsDrawerProps {
  open: boolean;
  updates: FeatureUpdateItem[];
  seenIds: ReadonlySet<string>;
  onClose: () => void;
  onMarkRead: (updateId: string) => void;
  onMarkAllRead: () => void;
}

export const UserUpdateNotificationsDrawer: React.FC<UserUpdateNotificationsDrawerProps> = ({
  open,
  updates,
  seenIds,
  onClose,
  onMarkRead,
  onMarkAllRead,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const unreadCount = useMemo(
    () => countUnreadFeatureUpdates(updates, seenIds),
    [updates, seenIds]
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Notifikasi Update Fitur CENDANA"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-[500px] max-h-[86dvh] bg-[#FAF8F3] dark:bg-[#171916] border border-[#E8E4DA] dark:border-[#2C302A] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 pt-4 pb-3.5 border-b border-[#EFECE4] dark:border-[#262924] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#102A43] text-[#E2BC59] flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] truncate">
                  Notifikasi Update Fitur
                </h2>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#C94A38] text-white shrink-0">
                    {unreadCount} baru
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#7A7468] dark:text-[#9A9589] truncate">
                Pembaruan real-time terverifikasi resmi CENDANA
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel notifikasi update"
            className="w-8 h-8 rounded-xl bg-white dark:bg-[#222621] border border-[#E8E4DA] dark:border-[#31352F] text-[#5E594F] dark:text-[#C8C3B8] hover:bg-[#F4F1EA] dark:hover:bg-[#2A2F29] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="px-5 py-2.5 border-b border-[#EFECE4] dark:border-[#262924] flex items-center justify-between gap-2 bg-[#F7F5EE]/70 dark:bg-[#1C1F1B]">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#5E594F] dark:text-[#A9A396]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#102A43] dark:text-[#8BE0A2]" />
            <span>{updates.length} pembaruan terverifikasi</span>
          </span>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#102A43] dark:text-[#8BC4A2] hover:underline cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>Tandai semua dibaca</span>
            </button>
          )}
        </div>

        {/* Verified Feature Update Feed */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3">
          {updates.length === 0 ? (
            <div className="py-12 px-4 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#F2EFE7] dark:bg-[#232722] text-[#8E8779] dark:text-[#9A9589] flex items-center justify-center mx-auto mb-3">
                <Sparkles className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
                Belum ada notifikasi pembaruan
              </p>
              <p className="text-xs text-[#7A7468] dark:text-[#9A9589] mt-1 max-w-xs mx-auto leading-relaxed">
                Setiap fitur baru yang selesai diverifikasi akan otomatis muncul di sini secara
                real-time.
              </p>
            </div>
          ) : (
            updates.map((item) => {
              const isRead = seenIds.has(item.id);
              const timestampMs = item.verifiedAtMs || item.createdAtMs;

              return (
                <article
                  key={item.id}
                  onClick={() => {
                    if (!isRead) onMarkRead(item.id);
                  }}
                  className={`rounded-2xl p-4 border transition-colors cursor-pointer ${
                    isRead
                      ? 'bg-white dark:bg-[#1D201C] border-[#EFECE4] dark:border-[#2A2E28]'
                      : 'bg-[#F8F5EC] dark:bg-[#21261F] border-[#D9C79B] dark:border-[#495742] shadow-xs'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                      {!isRead && (
                        <span
                          className="w-2 h-2 rounded-full bg-[#C94A38] shrink-0"
                          aria-label="Belum dibaca"
                        />
                      )}
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-[#102A43] text-white font-num">
                        {item.version}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#EAF4EE] dark:bg-[#1E3528] text-[#1F5E3B] dark:text-[#8BE0A2]">
                        <CheckCircle2 className="w-3 h-3" />
                        Terverifikasi
                      </span>
                    </div>

                    <span className="text-[10px] font-medium text-[#8C8577] dark:text-[#9A9589] whitespace-nowrap shrink-0">
                      {timestampMs
                        ? formatNotificationRelativeTime(timestampMs)
                        : item.releaseDate
                          ? formatShortDateID(item.releaseDate)
                          : ''}
                    </span>
                  </div>

                  <h3 className="text-sm font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] mt-2 leading-snug">
                    {item.title}
                  </h3>

                  {item.summary && (
                    <p className="text-xs text-[#544F45] dark:text-[#CFCBC1] mt-1 leading-relaxed">
                      {item.summary}
                    </p>
                  )}

                  {item.highlights.length > 0 && (
                    <ul className="mt-2.5 space-y-1.5 bg-[#FAF8F3] dark:bg-[#171A16] border border-[#EFECE4] dark:border-[#2B2F29] rounded-xl p-3">
                      {item.highlights.map((hl, idx) => (
                        <li
                          key={`${item.id}-hl-${idx}`}
                          className="flex items-start gap-2 text-[11px] sm:text-xs text-[#4A463D] dark:text-[#D5D0C5] leading-relaxed"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-[#C8AD7F] mt-1.5 shrink-0" />
                          <span>{hl}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="flex items-center justify-between gap-2 mt-2.5 pt-2 border-t border-[#EFECE4]/80 dark:border-[#2B2F29] text-[10px] text-[#7A7468] dark:text-[#9A9589]">
                    <span>
                      {item.releaseDate ? `Rilis ${formatShortDateID(item.releaseDate)}` : 'Update Resmi CENDANA'}
                    </span>
                    {!isRead ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onMarkRead(item.id);
                        }}
                        className="text-[11px] font-bold text-[#102A43] dark:text-[#8BC4A2] hover:underline cursor-pointer"
                      >
                        Tandai dibaca
                      </button>
                    ) : (
                      <span className="font-semibold text-[#8C8577] dark:text-[#8E897E]">
                        Sudah dibaca
                      </span>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
