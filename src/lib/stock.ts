/** A listing at or below this many units (and above zero) is shown as low stock. */
export const LOW_STOCK_THRESHOLD = 5;

export const isLowStock = (stock: number) => stock > 0 && stock <= LOW_STOCK_THRESHOLD;
