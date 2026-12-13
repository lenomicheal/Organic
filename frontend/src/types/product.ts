export interface Product {
  id: number;
  name: string;
  description: string | null;
  price: string;
  stockQuantity: number;
  imageUrl: string | null;
}

export interface ProductInput {
  name: string;
  description: string | null;
  price: number;
  stockQuantity: number;
  imageUrl: string | null;
}
