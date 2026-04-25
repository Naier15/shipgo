"use client";

import { X } from "lucide-react";
import type { CategoryOption } from "@/hooks/useCategories";

type ServiceCategoryModalProps = {
  open: boolean;
  categoryId: number;
  categories: CategoryOption[];
  isLoading: boolean;
  onSelect: (option: CategoryOption) => void;
  onClose: () => void;
};

const ServiceCategoryModal = ({
  open,
  categoryId,
  categories,
  isLoading,
  onSelect,
  onClose,
}: ServiceCategoryModalProps) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-250 flex items-center justify-center bg-black/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Выбор категории услуги"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-y-hover/40 bg-b-first p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 rounded-full p-1 text-w-second transition-colors hover:bg-b-second hover:text-w-first"
          aria-label="Закрыть окно выбора категории"
        >
          <X className="size-5" />
        </button>

        <h3 className="mb-5 text-center text-xl font-semibold text-w-first">Выберите категорию</h3>

        {isLoading ? (
          <p className="text-center text-sm text-w-second">Загружаем категории...</p>
        ) : (
          <ul className="space-y-2">
            {categories.map((option) => (
              <li key={option.id}>
                <button
                  type="button"
                  onClick={() => onSelect(option)}
                  className={`w-full rounded-lg border px-3 py-2 text-left text-sm transition-colors ${categoryId === option.id
                    ? "border-y-first bg-y-first/10 text-y-first"
                    : "border-y-hover/30 text-w-first hover:bg-b-second"
                    }`}
                >
                  {option.title}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default ServiceCategoryModal;
