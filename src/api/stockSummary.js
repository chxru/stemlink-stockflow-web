import { api } from "./client";

/** `warehouse` is "all" or a warehouse code (WH-1), `month` is YYYY-MM. */
export async function fetchStockSummary({ warehouse, month }) {
  const { data } = await api.get("/stock-summary", {
    params: { warehouse, month },
  });
  return data;
}

export async function createStockReceipt({ warehouseCode, sku, quantity, reference }) {
  const { data } = await api.post("/stock-receipts", {
    warehouseCode,
    sku,
    quantity,
    reference: reference || undefined,
  });
  return data;
}
