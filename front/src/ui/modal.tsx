"use client";

import { X } from "lucide-react";
import { type ReactNode } from "react";
import { cn } from "@/lib/utils";

type ModalSize = "md" | "lg" | "4xl";

const SIZE_CLASS: Record<ModalSize, string> = {
  md: "max-w-md",
  lg: "max-w-lg",
  "4xl": "max-w-4xl",
};

type ModalProps = {
  open: boolean;
  ariaLabel: string;
  title?: ReactNode;
  subtitle?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  onClose?: () => void;
  closeOnBackdrop?: boolean;
  showCloseButton?: boolean;
  size?: ModalSize;
  panelClassName?: string;
  contentClassName?: string;
};

export function Modal({
  open,
  ariaLabel,
  title,
  subtitle,
  children,
  footer,
  onClose,
  closeOnBackdrop = true,
  showCloseButton = true,
  size = "md",
  panelClassName,
  contentClassName,
}: ModalProps) {
  if (!open) return null;

  const handleBackdropClick = () => {
    if (closeOnBackdrop) {
      onClose?.();
    }
  };

  return (
    <div
      className="fixed inset-0 z-250 flex items-center justify-center bg-black/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      onClick={handleBackdropClick}
    >
      <div
        className={cn(
          "relative w-full rounded-2xl border border-y-hover/40 bg-b-first p-6 shadow-xl",
          SIZE_CLASS[size],
          panelClassName,
        )}
        onClick={(event) => event.stopPropagation()}
      >
        {showCloseButton && onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 rounded-full p-1 text-w-second transition-colors hover:bg-b-second hover:text-w-first"
            aria-label="Закрыть"
          >
            <X className="size-5" />
          </button>
        ) : null}

        {title ? (
          <h3 className="mb-4 text-center text-xl font-semibold text-w-first">{title}</h3>
        ) : null}
        {subtitle ? (
          <p className="mb-5 text-center text-sm text-w-second">{subtitle}</p>
        ) : null}

        <div className={contentClassName}>{children}</div>

        {footer ? <div className="mt-6">{footer}</div> : null}
      </div>
    </div>
  );
}
