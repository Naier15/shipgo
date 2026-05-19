"use client";

import { type ElementType, useEffect, useRef, useState } from "react";

type EditingFieldProps = {
  isEdited: boolean;
  value: string;
  onApply: (nextValue: string) => void;
  editBehavior?: "click" | "always";
  containerClassName?: string;
  className?: string;
  multiline?: boolean;
  readTag?: ElementType;
  inputClassName?: string;
  placeholder?: string;
};

const EditingField = ({
  isEdited,
  value,
  onApply,
  editBehavior = "click",
  containerClassName,
  className,
  multiline = true,
  readTag: ReadTag = "p",
  inputClassName,
  placeholder,
}: EditingFieldProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draftValue, setDraftValue] = useState(value);
  const isFocusedRef = useRef(false);

  useEffect(() => {
    if (!isFocusedRef.current) {
      setDraftValue(value);
    }
  }, [value]);

  const handleApply = (nextValue: string = draftValue) => {
    onApply(nextValue);
    if (editBehavior === "click") {
      setIsEditing(false);
    }
  };

  const handleDraftChange = (nextValue: string) => {
    setDraftValue(nextValue);
    if (editBehavior === "always") {
      onApply(nextValue);
    }
  };

  const shouldRenderEditor = isEditing || (isEdited && editBehavior === "always");

  if (!shouldRenderEditor) {
    return (
      <div className={containerClassName}>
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
      </div>
    );
  }

  const focusHandlers = {
    onFocus: () => {
      isFocusedRef.current = true;
    },
    onBlur: () => {
      isFocusedRef.current = false;
      handleApply();
    },
  };

  return (
    <div className={`${containerClassName ?? ""} flex items-start`}>
      {multiline ? (
        <textarea
          value={draftValue}
          onChange={(event) => handleDraftChange(event.target.value)}
          {...focusHandlers}
          placeholder={placeholder}
          className={inputClassName ?? "min-h-24 w-full rounded-md border border-y-first bg-b-second px-2 py-1 text-pretty leading-relaxed text-w-first outline-none"}
          autoFocus
        />
      ) : (
        <input
          type="text"
          value={draftValue}
          onChange={(event) => handleDraftChange(event.target.value)}
          {...focusHandlers}
          placeholder={placeholder}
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
