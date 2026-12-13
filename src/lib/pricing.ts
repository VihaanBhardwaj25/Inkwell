/**
 * The single source of truth for InkWell pricing rules. Used by the cart drawer,
 * /cart, /checkout (client previews) and by placeOrder on the server, which
 * recomputes everything from database prices before charging.
 */
export const BULK_MIN_QTY = 10;
export const BULK_RATE = 0.1;
export const LABEL_FEE = 9900; // ₹99
export const LABEL_MAX_CHARS = 20;
export const FREE_SHIPPING_MIN = 49900; // ₹499
export const SHIPPING_FEE = 4900; // ₹49
export const MAX_LINE_QTY = 99;

export type PricedLine = {
  unitPrice: number;
  quantity: number;
  gross: number;
  discount: number;
  total: number;
  bulkApplied: boolean;
  /** How many more units would unlock the bulk discount (0 when already applied). */
  unitsToBulk: number;
  /** What the shopper would save on this line if they reached the bulk threshold. */
  potentialSaving: number;
};

export function priceLine(unitPrice: number, quantity: number): PricedLine {
  const gross = unitPrice * quantity;
  const bulkApplied = quantity >= BULK_MIN_QTY;
  const discount = bulkApplied ? Math.round(gross * BULK_RATE) : 0;
  const unitsToBulk = bulkApplied ? 0 : BULK_MIN_QTY - quantity;
  return {
    unitPrice,
    quantity,
    gross,
    discount,
    total: gross - discount,
    bulkApplied,
    unitsToBulk,
    potentialSaving: bulkApplied ? 0 : Math.round(unitPrice * BULK_MIN_QTY * BULK_RATE),
  };
}

export type CartTotals = {
  itemsSubtotal: number;
  bulkDiscount: number;
  merchandiseTotal: number;
  labelFee: number;
  shippingFee: number;
  total: number;
  itemCount: number;
  amountToFreeShipping: number;
};

export function priceCart(
  lines: { unitPrice: number; quantity: number }[],
  opts: { labelName?: string | null } = {},
): CartTotals {
  let itemsSubtotal = 0;
  let bulkDiscount = 0;
  let itemCount = 0;
  for (const l of lines) {
    const p = priceLine(l.unitPrice, l.quantity);
    itemsSubtotal += p.gross;
    bulkDiscount += p.discount;
    itemCount += l.quantity;
  }
  const merchandiseTotal = itemsSubtotal - bulkDiscount;
  const labelFee = opts.labelName && opts.labelName.trim() ? LABEL_FEE : 0;
  const shippingFee = merchandiseTotal === 0 || merchandiseTotal >= FREE_SHIPPING_MIN ? 0 : SHIPPING_FEE;
  return {
    itemsSubtotal,
    bulkDiscount,
    merchandiseTotal,
    labelFee,
    shippingFee,
    total: merchandiseTotal + labelFee + shippingFee,
    itemCount,
    amountToFreeShipping: Math.max(0, FREE_SHIPPING_MIN - merchandiseTotal),
  };
}

export function normalizeLabel(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.replace(/\s+/g, " ").trim();
  if (!cleaned) return null;
  return cleaned.slice(0, LABEL_MAX_CHARS);
}
