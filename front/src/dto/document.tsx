export type Document = {
    id: number;
    title: string;
    type: string;
    size: number;
    primary: boolean;
    storagePath?: string;
    storage_path?: string;
}