"use client";

import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import type { Service } from "@/dto/document";
import Viewer from "@/components/document/Viewer";
import { normalizeSupplierVisibles } from "@/lib/supplierFields";
import { telHref, cn } from "@/lib/utils";
import { getServicePagePath } from "@/lib/welcomeService";
import { Button } from "@/ui/button";

const MODAL_IMAGE_CLASS = "max-h-[38vh] w-full max-w-full rounded-xl object-contain";

const ServiceModal = (
  props: {
    isOpen: boolean;
    onClose: () => void;
    service?: Service;
  }
) => {
  const primaryDocument = props.service?.documents.find((doc) => doc.primary);
  const showPhone = props.service
    ? normalizeSupplierVisibles(props.service.supplier.visibles).includes("phone")
      && Boolean(props.service.supplier.phone)
    : false;

  if (!props.service) return null;

  return (
    <AnimatePresence>
      {props.isOpen && (
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.8, opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={props.onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs"
        >
          <div
            className={cn(
              "relative grid h-auto max-h-[70vh] grid-rows-[auto_0fr_minmax(0,1fr)] min-w-0 w-full max-w-md overflow-hidden rounded-2xl bg-b-first p-4 shadow-lg"
            )}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={props.onClose}
              className="absolute top-3 right-3 z-10 text-2xl font-medium text-y-first"
              aria-label="Закрыть"
            >
              ×
            </button>

            <div className="relative flex min-h-0 min-w-0 items-center justify-center overflow-hidden rounded-xl">
              <Viewer
                isFullscreen
                document={primaryDocument}
                imageClassName={MODAL_IMAGE_CLASS}
              />
            </div>

            <div aria-hidden />

            <div className="flex min-h-0 min-w-0 flex-col overflow-hidden mt-3">
              <h2 className="line-clamp-2 shrink-0 text-xl font-bold leading-snug text-center">
                {props.service.title}
              </h2>
              <p className="mt-1 min-h-0 min-w-0 max-w-full flex-1 overflow-x-hidden overflow-y-auto wrap-break-word text-justify text-sm text-w-second whitespace-pre-line leading-relaxed">
                {props.service.description}
              </p>

              {showPhone ? (
                <p className="mt-5 shrink-0 text-center">
                  <a
                    href={`tel:${telHref(props.service.supplier.phone)}`}
                    className="text-y-first font-bold underline-offset-2 hover:underline"
                    aria-label={`Позвонить: ${props.service.supplier.phone}`}
                  >
                    {props.service.supplier.phone}
                  </a>
                </p>
              ) : null}

              <div className="mt-3 shrink-0 border-t border-y-hover/30 pt-3">
                <Button asChild className="w-full cursor-pointer bg-y-first hover:bg-y-hover text-b-first">
                  <Link href={getServicePagePath(props.service)} onClick={props.onClose}>
                    Полная информация
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ServiceModal;
