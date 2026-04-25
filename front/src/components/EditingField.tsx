"use client";

import { type ElementType, useEffect, useState } from "react";

type EditingFieldProps = {
  isEdited: boolean;
  value: string;
  onApply: (nextValue: string) => void;
  editBehavior?: "click" | "always";
  className?: string;
  multiline?: boolean;
  readTag?: ElementType;
  inputClassName?: string;
};

const EditingField = ({
  isEdited,
  value,
  onApply,
  editBehavior = "click",
  className,
  multiline = true,
  readTag: ReadTag = "p",
  inputClassName,
}: EditingFieldProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draftValue, setDraftValue] = useState(value);

  useEffect(() => {
    setDraftValue(value);
    setIsEditing(false);
  }, [value]);

  const handleApply = () => {
    onApply(draftValue);
    if (editBehavior === "click") {
      setIsEditing(false);
    }
  };

  const shouldRenderEditor = isEditing || (isEdited && editBehavior === "always");

  if (!shouldRenderEditor) {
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
    <div className="flex items-start">
      {multiline ? (
        <textarea
          value={draftValue}
          onChange={(event) => setDraftValue(event.target.value)}
          onBlur={handleApply}
          className={inputClassName ?? "min-h-24 w-full rounded-md border border-y-first bg-b-second px-2 py-1 text-pretty leading-relaxed text-w-first outline-none"}
          autoFocus
        />
      ) : (
        <input
          type="text"
          value={draftValue}
          onChange={(event) => setDraftValue(event.target.value)}
          onBlur={handleApply}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              handleApply();
            }
          }}
          className={inputClassName ?? "w-full rounded-md border border-y-first bg-b-second px-2 py-1 text-w-first outline-none"}
          autoFocus
        />
      )}
    </div>
  );
};

export default EditingField;
