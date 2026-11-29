import React from 'react';
import { HelpCircle } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmBtnText?: string;
  btnColorClass?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  message,
  confirmBtnText = 'Hapus Data',
  btnColorClass = 'bg-red-600 hover:bg-red-700',
  onConfirm,
  onCancel
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 md:left-64 z-[40] bg-slate-900/35 dark:bg-black/65 backdrop-blur-md overflow-y-auto p-4 sm:p-8 flex items-center justify-center pb-24 animate-in fade-in">
      <div className="glass-popover rounded-3xl w-full max-w-sm overflow-hidden flex flex-col p-6 space-y-4 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-white/80 dark:bg-white/10 border border-white dark:border-white/15 text-slate-600 dark:text-slate-200 flex items-center justify-center text-lg flex-shrink-0">
            <HelpCircle className="w-5 h-5 text-slate-600 dark:text-slate-200" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">{title}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-300 leading-relaxed mt-0.5">{message}</p>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/20 font-bold text-xs px-4 py-2 rounded-lg transition active:scale-95 cursor-pointer"
          >
            Batalkan
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`${btnColorClass} text-white font-bold text-xs px-4 py-2 rounded-lg shadow transition active:scale-95 cursor-pointer`}
          >
            {confirmBtnText}
          </button>
        </div>
      </div>
    </div>
  );
};
