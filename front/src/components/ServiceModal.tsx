"use client";

import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { Service } from '@/components/ServiceSection';
import Viewer from "@/components/Viewer";
import { telHref } from "@/lib/utils";
import { Button } from "@/ui/button";

const ServiceModal = (
  props: {
    isOpen: boolean;
    onClose: () => void;
    service?: Service;
  }
) => {
  if (!props.service) return null;

  return (
    <AnimatePresence>
      {props.isOpen && (
        <>
          {/* Modal */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={props.onClose}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs"
          >
            <div
              className="bg-b-first rounded-2xl shadow-lg max-w-md w-full p-6 relative"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={props.onClose}
                className="absolute top-3 right-3 text-y-first text-xl font-bold"
              >
                ×
              </button>

              <Viewer document={props.service.documents.find(doc => doc.primary)} />
              <h2 className="text-2xl font-bold mb-2 mt-4">{props.service.title}</h2>
              <p className="text-w-second mb-2 whitespace-pre-line leading-relaxed">{props.service.description}</p>

              {props.service.supplier.phone && (
                <p className="text-center">
                  <a
                    href={`tel:${telHref(props.service.supplier.phone)}`}
                    className="text-y-first font-bold underline-offset-2 hover:underline"
                    aria-label={`Позвонить: ${props.service.supplier.phone}`}
                  >
                    {props.service.supplier.phone}
                  </a>
                </p>
              )}

              <div className="mt-6 pt-4 border-t border-y-hover/30">
                <Button asChild className="w-full cursor-pointer bg-y-first hover:bg-y-hover text-b-first">
                  <Link href={`/service/${props.service.id}`} onClick={props.onClose}>
                    Полная информация
                  </Link>
                </Button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default ServiceModal;