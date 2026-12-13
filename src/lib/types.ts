export type CartLine = {
  productId: number;
  slug: string;
  name: string;
  brand: string;
  category: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  stock: number;
  isActive: boolean;
};

export type CartState = {
  lines: CartLine[];
  labelName: string | null;
};

export type ActionResult<T = undefined> =
  | ({ ok: true; message?: string } & (T extends undefined ? { data?: undefined } : { data: T }))
  | { ok: false; error: string; needsLogin?: boolean };

export type ProductCardData = {
  id: number;
  slug: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  stock: number;
  imageUrl: string;
  ratingAvg: number;
  reviewCount: number;
};
