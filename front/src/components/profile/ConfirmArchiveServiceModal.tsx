"use client";

import { Modal } from "@/ui/modal";

type ConfirmArchiveServiceModalProps = {
  open: boolean;
  isPending: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmArchiveServiceModal({
  open,
  isPending,
  onConfirm,
  onClose,
}: ConfirmArchiveServiceModalProps) {
  return (
    <Modal
      open={open}
      ariaLabel="Подтверждение удаления услуги"
      title="Вы тожно уверены в удалении услуги?"
      showCloseButton={false}
      closeOnBackdrop={!isPending}
      onClose={onClose}
      footer={(
        <div className="flex justify-center gap-2">
          <button
            type="button"
            onClick={onConfirm}
            disabled={isPending}
            className="w-28 rounded-md border border-red-400/50 px-4 py-2 text-sm font-medium text-red-300 hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPending ? "Удаляем..." : "Удалить"}
          </button>
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="w-28 rounded-md border border-y-hover/40 px-4 py-2 text-sm font-medium text-w-first hover:bg-b-second disabled:cursor-not-allowed disabled:opacity-50"
          >
            Назад
          </button>
        </div>
      )}
    />
  );
}
