"use client";

import { type ElementType, useEffect, useState } from "react";
import { Check, X } from "lucide-react";

type EditingFieldProps = {
  isEdited: boolean;
  value: string;
  onApply: (nextValue: string) => void;
  className?: string;
  multiline?: boolean;
  readTag?: ElementType;
  inputClassName?: string;
  applyAriaLabel?: string;
  cancelAriaLabel?: string;
};

const EditingField = ({
  isEdited,
  value,
  onApply,
  className,
  multiline = true,
  readTag: ReadTag = "p",
  inputClassName,
  applyAriaLabel = "Применить изменения",
  cancelAriaLabel = "Отменить изменения",
}: EditingFieldProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draftValue, setDraftValue] = useState(value);

  useEffect(() => {
    setDraftValue(value);
    setIsEditing(false);
  }, [value]);

  const handleApply = () => {
    onApply(draftValue);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setDraftValue(value);
    setIsEditing(false);
  };

  if (!isEditing) {
    return (
      <ReadTag
        className={`${className ?? ""} ${isEdited ? "cursor-text" : ""}`.trim()}
        onClick={() => {
          if (!isEdited) return;
          setDraftValue(value);
          setIsEditing(true);
        }}
      >
        {value}
      </ReadTag>
    );
  }

  return (
    <div className="flex items-start gap-1">
      {multiline ? (
        <textarea
          value={draftValue}
          onChange={(event) => setDraftValue(event.target.value)}
          className={inputClassName ?? "min-h-24 w-full rounded-md border border-y-first bg-b-second px-2 py-1 text-pretty leading-relaxed text-w-first outline-none"}
          autoFocus
        />
      ) : (
        <input
          type="text"
          value={draftValue}
          onChange={(event) => setDraftValue(event.target.value)}
          className={inputClassName ?? "w-full rounded-md border border-y-first bg-b-second px-2 py-1 text-w-first outline-none"}
          autoFocus
        />
      )}
      <div className="flex gap-1 flex-col">
        <button
          type="button"
          onClick={handleApply}
          className="rounded-md border border-y-first bg-b-second p-1 text-w-first hover:bg-b-first"
          aria-label={applyAriaLabel}
        >
          <Check className="size-4" />
        </button>
        <button
          type="button"
          onClick={handleCancel}
          className="rounded-md border border-y-first bg-b-second p-1 text-w-first hover:bg-b-first"
          aria-label={cancelAriaLabel}
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
};

export default EditingField;
