import React from 'react';
import {
  LayoutGrid,
  Users,
  AlertTriangle,
  DoorOpen,
  Menu
} from 'lucide-react';

interface MobileBottomNavProps {
  activeTab: string;
  onSelectTab: (tab: string) => void;
  onOpenMenu: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onSelectTab,
  onOpenMenu
}) => {
  const navItems = [
    { id: 'dashboard', label: 'Beranda', icon: LayoutGrid },
    { id: 'students', label: 'Siswa', icon: Users },
    { id: 'violations', label: 'Kasus', icon: AlertTriangle },
    { id: 'leaves', label: 'Izin', icon: DoorOpen }
  ];

  return (
    <nav
      aria-label="Navigasi utama mobile"
      className="no-print md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/85 dark:bg-[#0c162b]/90 backdrop-blur-2xl border-t border-slate-200/80 dark:border-slate-700/50 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-6px_24px_rgba(15,23,42,0.08)]"
    >
      <div className="grid grid-cols-5 items-center gap-1 max-w-md mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            activeTab === item.id ||
            (item.id === 'violations' && (activeTab === 'violations' || activeTab === 'counseling'));

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center justify-center min-h-[44px] py-1 rounded-xl transition-all active:scale-95 cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-[#1e3a8a] to-blue-600 text-white shadow-sm shadow-blue-900/25'
                  : 'text-slate-600 hover:text-blue-700 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="text-[10px] font-semibold mt-0.5 leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenMenu}
          className="flex flex-col items-center justify-center min-h-[44px] py-1 rounded-xl text-slate-600 hover:text-blue-700 dark:text-slate-400 dark:hover:text-white transition-all active:scale-95 cursor-pointer"
          aria-label="Buka semua menu"
        >
          <Menu className="w-4 h-4 shrink-0" />
          <span className="text-[10px] font-semibold mt-0.5 leading-none whitespace-nowrap">
            Menu
          </span>
        </button>
      </div>
    </nav>
  );
};
