"use client";

import Logo from "@/components/header/Logo";

type ServiceSaveOverlaysProps = {
  saveNotice?: string;
  createError?: string;
  isCreatingService?: boolean;
};

export function ServiceSaveOverlays({
  saveNotice,
  createError,
  isCreatingService,
}: ServiceSaveOverlaysProps) {
  return (
    <>
      {saveNotice ? (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-250 flex justify-center px-4">
          <div className="pointer-events-auto w-full max-w-md rounded-2xl border border-y-hover/40 bg-b-first/95 px-6 py-4 shadow-xl backdrop-blur-sm">
            <p className="text-center text-lg font-semibold text-red-400">{saveNotice}</p>
          </div>
        </div>
      ) : null}
      {(isCreatingService || createError) ? (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-250 flex justify-center px-4">
          <div className="pointer-events-auto w-full max-w-md rounded-2xl border border-y-hover/40 bg-b-first/95 p-6 shadow-xl backdrop-blur-sm">
            {createError ? (
              <p className="text-center text-lg font-semibold text-red-400">Произошла ошибка</p>
            ) : (
              <div className="flex flex-col items-center justify-center gap-4">
                <p className="text-center text-lg font-semibold text-w-first">Услуга создается...</p>
                <Logo />
              </div>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
