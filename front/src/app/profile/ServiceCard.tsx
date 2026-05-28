"use client";

import { Eye, Pencil, Trash2 } from "lucide-react";
import Viewer from "@/components/Viewer";
import type { Document } from "@/dto/document";
import type { Service } from "@/dto/document";

type ServiceCardProps = {
  service: Pick<Service, "id" | "title" | "category" | "documents">;
  onView: (serviceId: number) => void;
  onEdit: (serviceId: number) => void;
  onDelete: () => void;
};

const ServiceCard = ({ service, onView, onEdit, onDelete }: ServiceCardProps) => {
  const primaryDocument = service.documents?.find((doc) => doc.primary) ?? service.documents?.[0];
  const previewDocument: Document | undefined = primaryDocument
    ? {
      id: primaryDocument.id,
      title: "Основной документ",
      type: "",
      size: 0,
      primary: primaryDocument.primary,
      storagePath: primaryDocument.storagePath,
      storage_path: primaryDocument.storage_path,
    }
    : undefined;

  return (
    <div
      className="min-h-28 bg-w-first/6 glass-card p-6 hover-scale hover:border border-y-first rounded-2xl transition-all duration-200 hover:scale-105 hover:shadow-[0_0_8px_#FFEA70] hover:bg-b-first"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium">{service.title}</p>
          <p className="text-sm text-slate-500">
            {service.category?.title ?? "Без категории"}
          </p>
        </div>
        <div className="h-15 w-15 shrink-0 overflow-hidden rounded-md">
          <Viewer
            document={previewDocument}
            isFullscreen
            emptyClassName="h-full w-full items-center justify-center text-y-first"
            emptyIconClassName="size-full p-2"
            imageClassName="h-full w-full object-cover"
          />
        </div>
      </div>
      <div className="mt-2 flex w-full items-center gap-2">
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onView(service.id);
          }}
          className="cursor-pointer inline-flex flex-1 items-center justify-center rounded-md border border-y-hover/40 p-1.5 text-w-second hover:bg-b-second hover:text-w-first"
          aria-label="Открыть услугу"
        >
          <Eye className="size-4" />
        </button>
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onEdit(service.id);
          }}
          className="cursor-pointer inline-flex flex-1 items-center justify-center rounded-md border border-y-hover/40 p-1.5 text-w-second hover:bg-b-second hover:text-w-first"
          aria-label="Редактировать услугу"
        >
          <Pencil className="size-4" />
        </button>
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onDelete();
          }}
          className="cursor-pointer inline-flex flex-1 items-center justify-center rounded-md border border-y-hover/40 p-1.5 text-red-400 hover:bg-b-second hover:text-red-300"
          aria-label="Удалить услугу"
        >
          <Trash2 className="size-4" />
        </button>
      </div>
    </div>
  );
};

export default ServiceCard;
