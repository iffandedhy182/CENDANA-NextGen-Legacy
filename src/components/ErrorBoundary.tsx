import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, LogOut, RotateCcw } from 'lucide-react';
import { signOut } from 'firebase/auth';
import { auth } from '../services/firebase';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'Terjadi kesalahan tak terduga.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('KasBon ErrorBoundary caught error:', error, errorInfo);
    const msg = error.message || '';
    if (
      msg.includes('ChunkLoadError') ||
      msg.includes('Loading chunk') ||
      msg.includes('Failed to fetch dynamically imported module') ||
      msg.includes('Importing a module script failed')
    ) {
      const reloadedKey = 'kasbon_chunk_error_reloaded';
      if (!sessionStorage.getItem(reloadedKey)) {
        sessionStorage.setItem(reloadedKey, '1');
        if ('caches' in window) {
          caches.keys().then((keys) => {
            Promise.all(keys.map((k) => caches.delete(k))).finally(() => {
              if ('serviceWorker' in navigator) {
                navigator.serviceWorker.getRegistrations().then((regs) => {
                  Promise.all(regs.map((r) => r.unregister())).finally(() => {
                    window.location.reload();
                  });
                });
              } else {
                window.location.reload();
              }
            });
          });
          return;
        }
      }
    }
  }

  private handleSignOutAndReload = () => {
    signOut(auth)
      .catch(() => {
        // ignore signOut errors
      })
      .finally(() => {
        window.location.reload();
      });
  };

  public render() {
    if (this.state.hasError) {
      const isPermissionErr = this.state.errorMessage.includes('insufficient permissions');
      let friendly = 'Maaf, terjadi gangguan saat memproses data CENDANA.';
      if (isPermissionErr) {
        friendly = 'Akses Firestore ditolak. Pastikan akun Google Anda sudah terverifikasi dan masuk dengan benar.';
      } else if (this.state.errorMessage.includes('Quota exceeded')) {
        friendly = 'Kuota harian Firebase Firestore sedang penuh dan akan direset besok.';
      }

      return (
        <div className="min-h-screen bg-[#FAF8F3] flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white border border-[#EAE6DC] rounded-3xl p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#F6E9E7] text-[#9D6159] mx-auto flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-lg font-bold text-[#1F1D18]">Terjadi Kendala</h1>
            <p className="text-sm text-[#6B665B] leading-relaxed">{friendly}</p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#26231D] text-white text-sm font-semibold hover:bg-[#3A352C] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Muat Ulang Aplikasi
              </button>
              {isPermissionErr && (
                <button
                  type="button"
                  onClick={this.handleSignOutAndReload}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#F4F1EA] text-[#1F1D18] text-sm font-semibold hover:bg-[#EAE5DA] transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Keluar &amp; Masuk Ulang
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
