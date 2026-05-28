"use client";

import { Modal } from "@/ui/modal";

type EditDocumentModalProps = {
  open: boolean;
  title: string;
  primary: boolean;
  onTitleChange: (value: string) => void;
  onPrimaryChange: (value: boolean) => void;
  onApply: () => void;
  onClose: () => void;
};

export default function EditDocumentModal({
  open,
  title,
  primary,
  onTitleChange,
  onPrimaryChange,
  onApply,
  onClose,
}: EditDocumentModalProps) {
  return (
    <Modal
      open={open}
      ariaLabel="Изменение документа"
      title="Изменить документ"
      onClose={onClose}
      footer={(
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onApply}
            className="rounded-md border border-y-hover/40 px-4 py-2 text-sm font-medium text-w-first hover:bg-b-second"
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

        <label className="flex items-center gap-2 text-sm text-w-first">
          <input
            type="checkbox"
            checked={primary}
            onChange={(event) => onPrimaryChange(event.target.checked)}
            className="accent-y-first size-4"
          />
          Сделать основным
        </label>
      </div>
    </Modal>
  );
}
