"use client";

import { Modal } from "@/ui/modal";

type AddDocumentModalProps = {
  open: boolean;
  title: string;
  primary: boolean;
  canChoosePrimary: boolean;
  onTitleChange: (value: string) => void;
  onFileChange: (file: File | null) => void;
  onPrimaryChange: (value: boolean) => void;
  onSave: () => void;
  onClose: () => void;
  saveDisabled: boolean;
};

export default function AddDocumentModal({
  open,
  title,
  primary,
  canChoosePrimary,
  onTitleChange,
  onFileChange,
  onPrimaryChange,
  onSave,
  onClose,
  saveDisabled,
}: AddDocumentModalProps) {
  return (
    <Modal
      open={open}
      ariaLabel="Добавление нового документа"
      title="Новый документ"
      onClose={onClose}
      footer={(
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onSave}
            disabled={saveDisabled}
            className="rounded-md border border-y-hover/40 px-4 py-2 text-sm font-medium text-w-first hover:bg-b-second disabled:cursor-not-allowed disabled:opacity-50"
          >
            Сохранить
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-y-hover/40 px-4 py-2 text-sm font-medium text-w-first hover:bg-b-second"
          >
            Закрыть
          </button>
        </div>
      )}
    >
      <div className="space-y-4">
        <label className="block space-y-2">
          <span className="text-sm text-w-second">Название</span>
          <input
            type="text"
            value={title}
            onChange={(event) => onTitleChange(event.target.value)}
            placeholder="Введите название документа"
            className="w-full rounded-md border border-y-hover/40 bg-b-second px-3 py-2 text-w-first outline-none"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm text-w-second">Файл</span>
          <input
            type="file"
            accept=".png,.jpg,.jpeg,.pdf,.gif,.webp,.bmp"
            onChange={(event) => onFileChange(event.target.files?.[0] ?? null)}
            className="w-full rounded-md border border-y-hover/40 bg-b-second px-3 py-2 text-w-first file:mr-3 file:rounded-md file:border-0 file:bg-y-first file:px-3 file:py-1 file:text-b-first"
          />
        </label>

        {canChoosePrimary ? (
          <label className="flex items-center gap-2 text-sm text-w-first">
            <input
              type="checkbox"
              checked={primary}
              onChange={(event) => onPrimaryChange(event.target.checked)}
              className="accent-y-first size-4"
            />
            Сделать основным
          </label>
        ) : null}
      </div>
    </Modal>
  );
}
