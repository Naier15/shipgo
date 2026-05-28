"use client";

import { QRCodeSVG } from "qrcode.react";
import { Modal } from "@/ui/modal";

type ServiceShareModalProps = {
  open: boolean;
  shareUrl: string;
  onClose: () => void;
};

const ServiceShareModal = ({ open, shareUrl, onClose }: ServiceShareModalProps) => {
  return (
    <Modal
      open={open}
      ariaLabel="Поделиться страницей услуги"
      title="Поделиться услугой"
      subtitle="Отсканируйте QR-код, чтобы открыть текущую страницу."
      onClose={onClose}
    >
      <div className="mx-auto flex w-fit items-center justify-center rounded-2xl bg-white p-4">
        <QRCodeSVG value={shareUrl} size={240} />
      </div>
    </Modal>
  );
};

export default ServiceShareModal;
