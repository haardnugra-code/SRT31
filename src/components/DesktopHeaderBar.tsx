import React, { useState, useEffect } from 'react';
import {
  Monitor,
  Download,
  Maximize,
  Minimize,
  WifiOff,
  Keyboard,
  RotateCcw
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { DesktopInstallModal } from './DesktopInstallModal';

interface DesktopHeaderBarProps {
  onShowToast?: (title: string, message: string, type: 'success' | 'error' | 'warning' | 'info') => void;
}

export const DesktopHeaderBar: React.FC<DesktopHeaderBarProps> = ({ onShowToast }) => {
  const { isInstalled, isOnline } = usePWAInstall();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoomLevel, setZoomLevel] = useState<number>(100);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const resetZoom = () => {
    setZoomLevel(100);
    (document.body.style as any).zoom = '100%';
  };

  return (
    <>
      {!isOnline && (
        <div className="fixed bottom-20 md:bottom-4 right-4 z-50 bg-[#111111] dark:bg-white text-white dark:text-[#111111] px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-2 shadow-lg">
          <WifiOff className="w-3.5 h-3.5 text-amber-400 dark:text-amber-600 shrink-0" />
          <span>Mode Offline — Data tersimpan lokal</span>
        </div>
      )}

      <div className="hidden lg:flex items-center gap-1.5">
        <button
          type="button"
          onClick={toggleFullscreen}
          className="w-9 h-9 rounded-full bg-white dark:bg-white/[0.05] hover:bg-[#F4F4F6] dark:hover:bg-white/10 text-zinc-600 dark:text-zinc-300 border border-[#ECECF0] dark:border-white/10 flex items-center justify-center transition-colors cursor-pointer"
          title={isFullscreen ? 'Keluar Layar Penuh (F11)' : 'Layar Penuh (F11)'}
          aria-label={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
        >
          {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
        </button>

        {zoomLevel !== 100 && (
          <button
            type="button"
            onClick={resetZoom}
            className="flex items-center gap-1 px-2.5 h-9 text-[11px] font-mono font-semibold rounded-full bg-[#F4F4F6] dark:bg-white/10 text-zinc-800 dark:text-zinc-200 border border-[#ECECF0] dark:border-white/10 hover:bg-zinc-200/70 transition cursor-pointer"
            title="Reset Zoom ke 100%"
          >
            <RotateCcw className="w-3 h-3" />
            {zoomLevel}%
          </button>
        )}

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="w-9 h-9 rounded-full bg-white dark:bg-white/[0.05] hover:bg-[#F4F4F6] dark:hover:bg-white/10 text-zinc-600 dark:text-zinc-300 border border-[#ECECF0] dark:border-white/10 flex items-center justify-center transition-colors cursor-pointer"
          title={isInstalled ? 'Mode Desktop Aktif & Pintasan Keyboard' : 'Pasang Aplikasi Desktop & Pintasan'}
          aria-label="Info Aplikasi Desktop"
        >
          {isInstalled ? <Monitor className="w-4 h-4" /> : <Download className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="w-9 h-9 rounded-full bg-white dark:bg-white/[0.05] hover:bg-[#F4F4F6] dark:hover:bg-white/10 text-zinc-600 dark:text-zinc-300 border border-[#ECECF0] dark:border-white/10 flex items-center justify-center transition-colors cursor-pointer"
          title="Pintasan Keyboard"
          aria-label="Pintasan Keyboard"
        >
          <Keyboard className="w-4 h-4" />
        </button>
      </div>

      <DesktopInstallModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onShowToast={onShowToast}
      />
    </>
  );
};
