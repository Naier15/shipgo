"use client";

import { Package, Plus } from "lucide-react";
import ProfileServiceCard from "@/components/profile/ProfileServiceCard";
import type { Service } from "@/dto/document";

type ProfileServicesSectionProps = {
  services: Service[];
  isLoading: boolean;
  onCreate: () => void;
  onView: (serviceId: number) => void;
  onEdit: (serviceId: number) => void;
  onDelete: (service: Service) => void;
};

export function ProfileServicesSection({
  services,
  isLoading,
  onCreate,
  onView,
  onEdit,
  onDelete,
}: ProfileServicesSectionProps) {
  return (
    <div className="glass-card p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div />
        <div className="flex items-center justify-center gap-3">
          <Package className="h-5 w-5 text-y-first" />
          <h3 className="text-lg font-semibold text-y-first">Мои услуги</h3>
        </div>
        <button
          type="button"
          onClick={onCreate}
          className="inline-flex cursor-pointer items-center justify-center rounded-full border border-y-hover/40 p-2 text-y-first hover:bg-b-second hover:text-y-hover"
          aria-label="Создать новую услугу"
        >
          <Plus className="size-5 stroke-3" />
        </button>
      </div>

      <div className="grid max-h-none grid-cols-1 gap-4 overflow-visible lg:grid-cols-2 lg:border-t lg:p-5 lg:shadow-[0_-30px_30px_-40px_#FFD400] border-y-hover/80 md:max-h-[calc(100dvh-20rem)] md:overflow-y-auto">
        {isLoading ? (
          <p className="col-span-2 text-center text-sm text-w-second">Загружаем услуги...</p>
        ) : services.length === 0 ? (
          <p className="col-span-2 text-center text-sm text-w-second">У вас пока нет услуг</p>
        ) : (
          services.map((service) => (
            <ProfileServiceCard
              key={service.id}
              service={service}
              onView={onView}
              onEdit={onEdit}
              onDelete={() => onDelete(service)}
            />
          ))
        )}
      </div>
    </div>
  );
}
