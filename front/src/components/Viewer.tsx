"use client";

import { useEffect, useState } from "react";
import { apiUrl } from "@/lib/api";
import { Document } from "@/dto/document";
import { CameraOff } from "lucide-react";


function getStoragePath(doc: Document | undefined): string | undefined {
  if (!doc) return undefined;
  return doc.storagePath ?? doc.storage_path;
}

export function getSource(doc: Document | undefined): string | undefined {
  const path = getStoragePath(doc);
  if (!path) return undefined;
  return apiUrl(`/v1/documents/files?storage_path=${encodeURIComponent(path)}`);
}

export function isPdf(doc: Document | undefined): boolean {
  if (!doc) return false;
  const type = (doc.type ?? "").toLowerCase();
  if (type.includes("pdf")) return true;
  const path = (getStoragePath(doc) ?? "").toLowerCase();
  return path.endsWith(".pdf");
}

const PREVIEW_EMPTY_CLASS = "flex h-20 w-full items-center justify-center rounded-xl text-y-first";
const PREVIEW_IMAGE_CLASS = "h-auto min-h-20 w-full rounded-xl object-cover";
const FULLSCREEN_EMPTY_CLASS = "flex h-full w-full items-center justify-center rounded-xl text-y-first";
const FULLSCREEN_IMAGE_CLASS = "h-full w-full object-cover";
const THUMBNAIL_EMPTY_CLASS = "flex h-20 w-20 items-center justify-center rounded-xl bg-b-second text-y-first sm:h-24 sm:w-24";
const THUMBNAIL_IMAGE_CLASS = "h-20 w-20 object-cover sm:h-24 sm:w-24";
export const THUMBNAIL_DOC_ICON_CLASS = "size-7 shrink-0";
const PREVIEW_DOC_ICON_CLASS = "size-10 shrink-0";

function previewEmptyClass(isFullscreen: boolean, className?: string) {
  if (className !== undefined) return className;
  return isFullscreen ? FULLSCREEN_EMPTY_CLASS : PREVIEW_EMPTY_CLASS;
}

function previewImageClass(
  isFullscreen: boolean,
  className?: string,
  variant: "preview" | "thumbnail" = "preview",
) {
  if (className !== undefined) return className;
  if (variant === "thumbnail") return THUMBNAIL_IMAGE_CLASS;
  return isFullscreen ? FULLSCREEN_IMAGE_CLASS : PREVIEW_IMAGE_CLASS;
}

export function DocumentEmptyState({
  isFullscreen = false,
  className,
  variant = "preview",
  iconClassName,
}: {
  isFullscreen?: boolean;
  className?: string;
  variant?: "preview" | "thumbnail";
  iconClassName?: string;
}) {
  const emptyStateClassName = className ?? (
    variant === "thumbnail"
      ? THUMBNAIL_EMPTY_CLASS
      : previewEmptyClass(isFullscreen)
  );
  const resolvedIconClassName = iconClassName ?? (
    variant === "thumbnail" ? THUMBNAIL_DOC_ICON_CLASS : PREVIEW_DOC_ICON_CLASS
  );

  return (
    <div className={emptyStateClassName}>
      <CameraOff className={resolvedIconClassName} />
    </div>
  );
}

/** null — проверка, true — файл доступен, false — ошибка загрузки (404/500 и т.д.) */
export function useStorageResourceAvailable(src: string | undefined): boolean | null {
  const [available, setAvailable] = useState<boolean | null>(null);

  useEffect(() => {
    if (!src) {
      setAvailable(false);
      return;
    }

    let cancelled = false;
    setAvailable(null);

    const finish = (ok: boolean) => {
      if (!cancelled) {
        setAvailable(ok);
      }
    };

    const isPdfResource = decodeURIComponent(src).toLowerCase().includes(".pdf");
    if (isPdfResource) {
      fetch(src, { credentials: "include" })
        .then((response) => finish(response.ok))
        .catch(() => finish(false));
      return () => {
        cancelled = true;
      };
    }

    const image = new Image();
    const handleLoad = () => finish(true);
    const handleError = () => finish(false);
    image.onload = handleLoad;
    image.onerror = handleError;
    image.src = src;

    if (image.complete) {
      if (image.naturalWidth > 0) {
        handleLoad();
      } else {
        handleError();
      }
    }

    return () => {
      cancelled = true;
      image.onload = null;
      image.onerror = null;
    };
  }, [src]);

  return available;
}

type StorageImageLoadStatus = "loading" | "loaded" | "failed";

export function StorageImage({
  src,
  alt,
  imageClassName,
  emptyClassName,
  emptyIconClassName,
  isFullscreen = false,
  variant = "preview",
}: {
  src: string;
  alt: string;
  imageClassName?: string;
  emptyClassName?: string;
  emptyIconClassName?: string;
  isFullscreen?: boolean;
  variant?: "preview" | "thumbnail";
}) {
  const [status, setStatus] = useState<StorageImageLoadStatus>("loading");

  useEffect(() => {
    setStatus("loading");

    const image = new Image();
    const handleLoad = () => setStatus("loaded");
    const handleError = () => setStatus("failed");

    image.onload = handleLoad;
    image.onerror = handleError;
    image.src = src;

    if (image.complete) {
      if (image.naturalWidth > 0) {
        handleLoad();
      } else {
        handleError();
      }
    }

    return () => {
      image.onload = null;
      image.onerror = null;
    };
  }, [src]);

  const imageClass = previewImageClass(isFullscreen, imageClassName, variant);

  if (status === "loaded") {
    return <img src={src} alt={alt} className={imageClass} />;
  }

  const wrapperClassName = variant === "thumbnail"
    ? "relative h-20 w-20 sm:h-24 sm:w-24"
    : isFullscreen
      ? "relative h-full w-full"
      : "relative w-full";

  return (
    <div className={wrapperClassName}>
      <DocumentEmptyState
        isFullscreen={isFullscreen}
        variant={variant}
        className={emptyClassName}
        iconClassName={emptyIconClassName}
      />
    </div>
  );
}

const Viewer = (
  props: {
    isFullscreen?: boolean;
    document?: Document;
    imageClassName?: string;
    emptyClassName?: string;
    emptyIconClassName?: string;
    variant?: "preview" | "thumbnail";
  }
) => {
  const {
    document,
    isFullscreen = false,
    imageClassName,
    emptyClassName,
    emptyIconClassName,
    variant = "preview",
  } = props;

  if (!document) {
    return (
      <DocumentEmptyState
        isFullscreen={isFullscreen}
        className={emptyClassName}
        iconClassName={emptyIconClassName}
        variant={variant}
      />
    );
  }

  const storagePath = getStoragePath(document);
  const imageSrc = storagePath !== undefined
    ? apiUrl(`/v1/documents/files?storage_path=${encodeURIComponent(storagePath)}`)
    : undefined;

  if (imageSrc) {
    return (
      <StorageImage
        src={imageSrc}
        alt={document.title}
        isFullscreen={isFullscreen}
        imageClassName={imageClassName}
        emptyClassName={emptyClassName}
        emptyIconClassName={emptyIconClassName}
        variant={variant}
      />
    );
  }

  return (
    <DocumentEmptyState
      isFullscreen={isFullscreen}
      className={emptyClassName}
      iconClassName={emptyIconClassName}
      variant={variant}
    />
  );
};

export default Viewer;
