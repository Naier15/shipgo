"use client";

import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { Service } from '@/components/ServiceSection';
import Viewer, { getSource, useStorageResourceAvailable } from "@/components/Viewer";
import { telHref, cn } from "@/lib/utils";
import { Button } from "@/ui/button";

const GRID_WITH_IMAGE = "grid-rows-[10fr_0fr_7fr]";
const GRID_WITH_PLACEHOLDER = "grid-rows-[4fr_0fr_10fr]";

const ServiceModal = (
  props: {
    isOpen: boolean;
    onClose: () => void;
    service?: Service;
  }
) => {
  const primaryDocument = props.service?.documents.find((doc) => doc.primary);
  const primaryImageSrc = getSource(primaryDocument);
  const hasLoadedImage = useStorageResourceAvailable(primaryImageSrc) === true;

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
              "relative grid h-[70vh] max-h-[70vh] w-full max-w-md overflow-hidden rounded-2xl bg-b-first p-4 shadow-lg",
              hasLoadedImage ? GRID_WITH_IMAGE : GRID_WITH_PLACEHOLDER,
            )}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={props.onClose}
              className="absolute top-3 right-3 z-10 text-xl font-bold text-y-first"
              aria-label="Закрыть"
            >
              ×
            </button>

            <div className="relative min-h-0 overflow-hidden rounded-xl">
              <div className="absolute inset-0">
                <Viewer isFullscreen document={primaryDocument} />
              </div>
            </div>

            <div aria-hidden />

            <div className="flex min-h-0 min-w-0 flex-col overflow-hidden">
              <h2 className="line-clamp-2 shrink-0 text-xl font-bold leading-snug">
                {props.service.title}
              </h2>
              <p className="mt-1 min-h-0 min-w-0 max-w-full flex-1 overflow-x-hidden overflow-y-auto break-words text-justify text-sm text-w-second whitespace-pre-line leading-relaxed">
                {props.service.description}
              </p>

              {props.service.supplier.phone ? (
                <p className="mt-2 shrink-0 text-center">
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
                  <Link href={`/service/${props.service.id}`} onClick={props.onClose}>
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
