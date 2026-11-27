import { api } from "./client";
import { formatDate, requestCode, runCode, toId } from "./format";

// The stock manager screens call "allocation_ready" "awaiting-fdo-acceptance".
const smStatus = {
  pending: "pending",
  allocation_ready: "awaiting-fdo-acceptance",
  approved: "approved",
  rejected: "rejected",
};

/** API stock request -> the shape the stock manager components use. */
export function toSmRequest(request) {
  return {
    id: requestCode(request.id),
    fdo: request.fdo.name,
    warehouse: request.warehouse.name,
    route: request.route ?? "—",
    requestedDate: formatDate(request.requestedAt),
    plannedDistribution: formatDate(request.plannedDate) ?? "—",
    note: request.note ?? "",
    status: smStatus[request.status],
    totalUnits: request.totalRequested,
    allocationDate: formatDate(request.allocatedAt),
    allocationNote: request.allocationNote ?? "",
    allocatedTotalUnits: request.totalAllocated,
    decisionDate: formatDate(request.rejectedAt ?? request.acceptedAt ?? request.allocatedAt),
    rejectedBy: request.decidedBy?.name ?? null,
    rejectionReason: request.rejectionReason,
    distributionRun: request.run ? runCode(request.run.id) : null,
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

export async function fetchStockRequests() {
  const { data } = await api.get("/stock-requests");
  return data.map(toSmRequest);
}

/** `products`: [{ productId, allocated }] */
export async function sendAllocation(requestId, products, note) {
  const { data } = await api.post(`/stock-requests/${toId(requestId)}/allocation`, {
    note: note || undefined,
    products: products.map(({ productId, allocated }) => ({ productId, allocated })),
  });
  return data;
}

export async function rejectStockRequest(requestId, reason) {
  const { data } = await api.post(`/stock-requests/${toId(requestId)}/rejection`, {
    reason,
  });
  return data;
}
