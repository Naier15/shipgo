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

const Viewer = (
  props: {
    isFullscreen?: boolean;
    document?: Document;
  }
) => {
  const { document, isFullscreen = false } = props;
  const emptyStateClassName = isFullscreen ? "h-full w-full" : "h-20 w-auto";
  const emptyState = (
    <div className={`flex items-center justify-center rounded-xl text-y-first ${emptyStateClassName}`}>
      <CameraOff className="size-10" />
    </div>
  );

  if (!document) {
    return emptyState;
  }

  const storagePath = getStoragePath(document);
  const imageSrc = storagePath !== undefined
    ? apiUrl(`/v1/documents/files?storage_path=${encodeURIComponent(storagePath)}`)
    : undefined;

  if (imageSrc) {
    return (
      <img
        src={imageSrc}
        alt={document?.title}
        className="w-full h-auto object-cover rounded-xl"
      />
    );
  }

  return emptyState;
};

export default Viewer;