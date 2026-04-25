export type Document = {
    id: number;
    title: string;
    type: string;
    size: number;
    primary: boolean;
    storagePath?: string;
    storage_path?: string;
  };
  
  export type Category = {
    id: number;
    title: string;
  };
  
  export type Supplier = {
    id: number;
    created_by_user_id?: number | null;
    title: string;
    inn: number;
    phone: string;
  };
  
  export type Service = {
    id: number;
    title: string;
    description: string | null;
    supplier: Supplier;
    category: Category;
    documents: Document[];
  };
  
  export type UserProfile = {
    id: number;
    surname: string | null;
    name: string;
    middle_name: string | null;
    email: string | null;
  };
  