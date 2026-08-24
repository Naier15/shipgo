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
    user_id?: number | null;
    title: string;
    inn: string | number;
    kpp?: string | null;
    orgn?: string | null;
    bank_name?: string | null;
    bank_account?: string | null;
    bik?: string | null;
    corr_account?: string | null;
    address?: string | null;
    phone: string;
    director?: string | null;
    license?: string | null;
    comment?: string | null;
    visibles?: string[] | null;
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
    phone: string | null;
    admin?: boolean;
  };
  