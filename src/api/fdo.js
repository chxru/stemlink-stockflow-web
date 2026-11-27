import { api } from "./client";
import {
  deliveryCode,
  formatDate,
  formatDateTime,
  requestCode,
  runCode,
  toId,
  toKebab,
} from "./format";

// The FDO screens treat "revision requested" like "in progress": the FDO
// can record deliveries and submit the return again.
function fdoRunStatus(status) {
  return status === "revision_requested" ? "in-progress" : toKebab(status);
}

/** API stock request -> the shape the FDO Stock Requests page uses. */
export function toFdoRequest(request) {
  return {
    id: requestCode(request.id),
    requestedDate: formatDate(request.requestedAt),
    warehouse: request.warehouse.name,
    status: toKebab(request.status),
    runStatus: request.run ? fdoRunStatus(request.run.status) : null,
    decisionDate: formatDate(request.rejectedAt ?? request.acceptedAt),
    allocationDate: formatDate(request.allocatedAt),
    decidedBy: request.decidedBy?.name ?? null,
    distributionRun: request.run ? runCode(request.run.id) : null,
    note: request.note ?? "",
    allocationNote: request.allocationNote ?? "",
    rejectionReason: request.rejectionReason,
    totalUnits: request.totalRequested,
    allocatedTotalUnits: request.totalAllocated,
    products: request.products.map((product) => ({
      productId: product.productId,
      name: product.name,
      sku: product.sku,
      requested: product.requested,
      allocated: product.allocated,
      available: product.available,
    })),
  };
}

/** API delivery -> a row in the FDO delivery history. */
export function toFdoDelivery(delivery) {
  return {
    id: deliveryCode(delivery.id),
    dateTime: formatDateTime(delivery.deliveredAt),
    outletId: delivery.outlet.id,
    outlet: delivery.outlet.name,
    area: delivery.outlet.area,
    note: delivery.note ?? "",
    products: delivery.products.map((product) => ({
      productId: product.productId,
      sku: product.sku,
      name: product.name,
      quantity: product.quantity,
    })),
    totalUnits: delivery.totalUnits,
  };
}

/** API run -> the FDO's active run on the Distributions page. */
export function toFdoRun(run) {
  return {
    id: runCode(run.id),
    requestId: requestCode(run.requestId),
    warehouse: run.warehouse.name,
    route: run.route ?? "—",
    issuedDate: formatDate(run.createdAt),
    collectedAt: formatDateTime(run.collectedAt),
    status: fdoRunStatus(run.status),
    products: run.products.map((product) => ({
      productId: product.productId,
      name: product.name,
      sku: product.sku,
      collected: product.issued,
    })),
    deliveries: run.deliveries.map(toFdoDelivery),
  };
}

/** API run -> a row on the Run History page. */
export function toFdoHistoryRun(run) {
  return {
    id: runCode(run.id),
    warehouse: run.warehouse.name,
    collectionDate: formatDate(run.collectedAt),
    collectedAt: formatDateTime(run.collectedAt),
    returnSubmittedAt: formatDateTime(run.returnSubmittedAt),
    closedDate: formatDate(run.closedAt),
    closedAt: formatDateTime(run.closedAt),
    acceptedBy: run.closedBy?.name ?? "—",
    returnNote: run.returnNote ?? "",
    status: "Closed",
    products: run.products.map((product) => ({
      name: product.name,
      collected: product.issued,
      delivered: product.delivered,
      verifiedReturn: product.verifiedReturn ?? 0,
    })),
  };
}

// TODO(auth): every /fdo endpoint currently returns mock data from the API.

export async function fetchFdoSummary() {
  const { data } = await api.get("/fdo/summary");
  return data;
}

export async function fetchFdoStockRequests() {
  const { data } = await api.get("/fdo/stock-requests");
  return data.map(toFdoRequest);
}

/** `products`: [{ productId, requested }] */
export async function createFdoStockRequest({ warehouseCode, note, products }) {
  const { data } = await api.post("/fdo/stock-requests", {
    warehouseCode,
    note: note || undefined,
    products: products.map(({ productId, requested }) => ({ productId, quantity: requested })),
  });
  return data;
}

export async function acceptAllocation(requestId) {
  const { data } = await api.post(`/fdo/stock-requests/${toId(requestId)}/acceptance`);
  return data;
}

export async function confirmCollection(runId) {
  const { data } = await api.post(`/fdo/distribution-runs/${toId(runId)}/collection`);
  return data;
}

/** The FDO's current run, or null when there is none. */
export async function fetchActiveRun() {
  const { data } = await api.get("/fdo/distribution-runs/active");
  return data ? toFdoRun(data) : null;
}

export async function fetchRunHistory() {
  const { data } = await api.get("/fdo/distribution-runs/history");
  return data.map(toFdoHistoryRun);
}

/** `products`: [{ productId, quantity }] */
export async function recordDelivery(runId, { outletId, note, products }) {
  const { data } = await api.post(`/fdo/distribution-runs/${toId(runId)}/deliveries`, {
    outletId,
    note: note || undefined,
    products: products.map(({ productId, quantity }) => ({ productId, quantity })),
  });
  return data;
}

/** `products`: [{ productId, declaredReturn }] */
export async function submitReturn(runId, { note, products }) {
  const { data } = await api.post(`/fdo/distribution-runs/${toId(runId)}/return`, {
    note: note || undefined,
    products,
  });
  return data;
}
