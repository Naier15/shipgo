import { apiUrl } from "@/lib/api";
import { Document } from "@/dto/document";
import { CameraOff } from "lucide-react";


export function documentStoragePath(doc: Document | undefined): string | undefined {
  if (!doc) return undefined;
  return doc.storagePath ?? doc.storage_path;
}

const Photo = (
  props: {
    document?: Document;
  }
) => {
  const storagePath = documentStoragePath(props.document);
  const imageSrc = storagePath !== undefined
    ? apiUrl(`/v1/documents/files?storage_path=${encodeURIComponent(storagePath)}`)
    : undefined;

  if (imageSrc) {
    return (
      <img
        src={imageSrc}
        alt={props.document?.title}
        className="w-full h-auto object-cover rounded-xl"
      />
    );
  }

  return (
    <div className="text-4xl text-y-first flex justify-center">
      <CameraOff className="w-10 h-10" />
    </div>
  );
};

export default Photo;