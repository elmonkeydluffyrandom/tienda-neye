export interface Product {
  id: string;
  name: string;
  price: number;
}

export interface SaleItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  subtotal: number;
}

export interface CompletedSale {
  id: string;
  date: string; // ISO string format
  items: SaleItem[];
  total: number;
}
