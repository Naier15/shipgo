"use client";

import { QRCodeSVG } from "qrcode.react";
import { X } from "lucide-react";

type ServiceShareModalProps = {
  open: boolean;
  shareUrl: string;
  onClose: () => void;
};

const ServiceShareModal = ({ open, shareUrl, onClose }: ServiceShareModalProps) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-250 flex items-center justify-center bg-black/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Поделиться страницей услуги"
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
          aria-label="Закрыть окно шаринга"
        >
          <X className="size-5" />
        </button>

        <h3 className="mb-2 text-center text-xl font-semibold text-w-first">Поделиться услугой</h3>
        <p className="mb-5 text-center text-sm text-w-second">
          Отсканируйте QR-код, чтобы открыть текущую страницу.
        </p>

        <div className="mx-auto flex w-fit items-center justify-center rounded-2xl bg-white p-4">
          <QRCodeSVG value={shareUrl} size={240} />
        </div>
      </div>
    </div>
  );
};

export default ServiceShareModal;
