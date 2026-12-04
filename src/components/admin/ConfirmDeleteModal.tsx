import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { UI_COPY } from '../../i18n/translations';

interface ConfirmDeleteModalProps {
  open: boolean;
  itemName?: string;
  loading?: boolean;
  errorMsg?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  open,
  itemName,
  loading = false,
  errorMsg = null,
  onConfirm,
  onCancel,
}) => {
  const { lang } = useSchool();
  const t = UI_COPY[lang];

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      onClick={() => !loading && onCancel()}
    >
      <div
        className="bg-white max-w-md w-full border border-[#E5DCDC] p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-delete-title"
      >
        <div className="flex items-start gap-3">
          <div className="p-2 bg-red-50 text-[#6B0F1A] shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="space-y-1.5 min-w-0 flex-1">
            <h3
              id="confirm-delete-title"
              className="text-base font-bold text-[#111111]"
            >
              {t.admin.confirmDeleteTitle}
            </h3>
            <p className="text-sm text-neutral-600 leading-relaxed">
              {t.admin.confirmDeleteBody}
            </p>
            {itemName && (
              <p className="text-xs font-mono bg-[#FAF8F7] border border-[#E5DCDC] px-2.5 py-1.5 text-[#111111] break-words">
                {itemName}
              </p>
            )}
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800 break-words">
            {errorMsg}
          </div>
        )}

        <div className="pt-2 flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="px-4 py-2 text-xs font-semibold border border-[#E5DCDC] text-neutral-700 hover:bg-[#FAF8F7] cursor-pointer"
          >
            {t.admin.cancel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="px-4 py-2 text-xs font-semibold bg-[#6B0F1A] hover:bg-[#4A0404] disabled:opacity-60 text-white cursor-pointer"
          >
            {loading ? '...' : t.admin.confirmDeleteBtn}
          </button>
        </div>
      </div>
    </div>
  );
};
