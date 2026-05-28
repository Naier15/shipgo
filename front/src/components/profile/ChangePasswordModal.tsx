"use client";

import { Modal } from "@/ui/modal";

type ChangePasswordModalProps = {
  open: boolean;
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
  error: string;
  isPending: boolean;
  onCurrentPasswordChange: (value: string) => void;
  onNewPasswordChange: (value: string) => void;
  onConfirmNewPasswordChange: (value: string) => void;
  onClose: () => void;
  onSubmit: () => void;
};

export function ChangePasswordModal({
  open,
  currentPassword,
  newPassword,
  confirmNewPassword,
  error,
  isPending,
  onCurrentPasswordChange,
  onNewPasswordChange,
  onConfirmNewPasswordChange,
  onClose,
  onSubmit,
}: ChangePasswordModalProps) {
  return (
    <Modal
      open={open}
      ariaLabel="Смена пароля"
      title="Смена пароля"
      onClose={onClose}
      footer={(
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-y-hover/40 px-4 py-2 text-sm font-medium text-w-first hover:bg-b-second"
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={isPending}
            className="rounded-md border border-y-hover/40 px-4 py-2 text-sm font-medium text-w-first hover:bg-b-second disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPending ? "Сохраняем..." : "Сменить пароль"}
          </button>
        </div>
      )}
    >
      <div className="space-y-4">
        <label className="block space-y-2">
          <span className="text-sm text-w-second">Текущий пароль</span>
          <input
            type="password"
            value={currentPassword}
            onChange={(event) => onCurrentPasswordChange(event.target.value)}
            className="w-full rounded-md border border-y-hover/40 bg-b-second px-3 py-2 text-w-first outline-none"
          />
        </label>
        <label className="block space-y-2">
          <span className="text-sm text-w-second">Новый пароль</span>
          <input
            type="password"
            value={newPassword}
            onChange={(event) => onNewPasswordChange(event.target.value)}
            className="w-full rounded-md border border-y-hover/40 bg-b-second px-3 py-2 text-w-first outline-none"
          />
        </label>
        <label className="block space-y-2">
          <span className="text-sm text-w-second">Подтверждение нового пароля</span>
          <input
            type="password"
            value={confirmNewPassword}
            onChange={(event) => onConfirmNewPasswordChange(event.target.value)}
            className="w-full rounded-md border border-y-hover/40 bg-b-second px-3 py-2 text-w-first outline-none"
          />
        </label>
        {error ? <p className="text-sm text-red-400">{error}</p> : null}
      </div>
    </Modal>
  );
}
