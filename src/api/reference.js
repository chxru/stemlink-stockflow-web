import { api } from "./client";

export async function fetchWarehouses() {
  const { data } = await api.get("/warehouses");
  return data;
}

export async function fetchProducts() {
  const { data } = await api.get("/products");
  return data;
}

export async function fetchOutlets() {
  const { data } = await api.get("/outlets");
  return data;
}

/** Available stock per product in one warehouse: [{ productId, sku, name, available }] */
export async function fetchWarehouseStock(warehouseCode) {
  const { data } = await api.get(`/warehouses/${warehouseCode}/stock`);
  return data;
}
