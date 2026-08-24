"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

export const NEW_SUPPLIER_OPTION_ID = 0;
export const NEW_SUPPLIER_OPTION_LABEL = "Новый исполнитель";

export type SupplierTitleOption = {
  id: number;
  title: string;
};

type SupplierPickerProps = {
  options: SupplierTitleOption[];
  /** 0 = «Новый исполнитель» */
  selectedId: number;
  onSelect: (option: { id: number; title: string }) => void;
  disabled?: boolean;
  isLoading?: boolean;
};

const VISIBLE_ROWS = 7;
const ROW_HEIGHT_PX = 36;

const SupplierPicker = ({
  options,
  selectedId,
  onSelect,
  disabled = false,
  isLoading = false,
}: SupplierPickerProps) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selectedLabel =
    selectedId === NEW_SUPPLIER_OPTION_ID
      ? NEW_SUPPLIER_OPTION_LABEL
      : options.find((option) => option.id === selectedId)?.title ?? NEW_SUPPLIER_OPTION_LABEL;

  useEffect(() => {
    if (!open) {
      setQuery("");
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const filteredOptions = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    const supplierRows = options.filter((option) => option.title.trim().length > 0);
    if (!normalizedQuery) {
      return supplierRows;
    }
    return supplierRows.filter((option) =>
      option.title.toLocaleLowerCase().includes(normalizedQuery),
    );
  }, [options, query]);

  const showNewOption =
    !query.trim() ||
    NEW_SUPPLIER_OPTION_LABEL.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());

  const handlePick = (id: number, title: string) => {
    onSelect({ id, title });
    setOpen(false);
    setQuery("");
  };

  return (
    <div ref={rootRef} className="relative w-52 min-w-0 max-w-[calc(100vw-4rem)]">
      <button
        type="button"
        disabled={disabled || isLoading}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          if (disabled || isLoading) return;
          setOpen((previous) => !previous);
          window.setTimeout(() => inputRef.current?.focus(), 0);
        }}
        className="flex w-full min-w-0 items-center gap-2 rounded-full border border-y-hover/40 bg-b-first px-3 py-1 text-left text-xs text-w-first hover:bg-b-second disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="min-w-0 flex-1 truncate">
          {isLoading ? "Загрузка…" : selectedLabel}
        </span>
        <ChevronDown className="size-3.5 shrink-0 text-y-first" aria-hidden />
      </button>

      {open ? (
        <div className="absolute top-full right-0 left-0 z-40 mt-1 overflow-hidden rounded-xl border border-y-hover/40 bg-b-first shadow-xl">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Поиск…"
            className="w-full border-b rounded-xl border-y-hover/25 bg-transparent px-3 py-2 text-xs text-w-first outline-none placeholder:text-w-second"
            aria-label="Поиск исполнителя"
          />
          <ul
            role="listbox"
            className="overflow-y-auto"
            style={{ maxHeight: VISIBLE_ROWS * ROW_HEIGHT_PX }}
          >
            {showNewOption ? (
              <li role="option" aria-selected={selectedId === NEW_SUPPLIER_OPTION_ID}>
                <button
                  type="button"
                  className={`flex h-9 w-full items-center px-3 text-left text-xs hover:bg-b-second ${
                    selectedId === NEW_SUPPLIER_OPTION_ID ? "text-y-first" : "text-w-first"
                  }`}
                  onClick={() => handlePick(NEW_SUPPLIER_OPTION_ID, NEW_SUPPLIER_OPTION_LABEL)}
                >
                  {NEW_SUPPLIER_OPTION_LABEL}
                </button>
              </li>
            ) : null}
            {filteredOptions.map((option) => (
              <li key={option.id} role="option" aria-selected={selectedId === option.id}>
                <button
                  type="button"
                  className={`flex h-9 w-full items-center px-3 text-left text-xs hover:bg-b-second ${
                    selectedId === option.id ? "text-y-first" : "text-w-first"
                  }`}
                  onClick={() => handlePick(option.id, option.title)}
                >
                  <span className="truncate">{option.title}</span>
                </button>
              </li>
            ))}
            {!showNewOption && filteredOptions.length === 0 ? (
              <li className="px-3 py-2 text-xs text-w-second">Ничего не найдено</li>
            ) : null}
          </ul>
        </div>
      ) : null}
    </div>
  );
};

export default SupplierPicker;
