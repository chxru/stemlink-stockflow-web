import { api } from "./client";
import { formatDate, formatDateTime, requestCode, runCode, toId, toKebab } from "./format";

/**
 * Run status for the stock manager screens. The UI shows "Stock Received"
 * for a run that is in progress but has no deliveries yet.
 */
function smRunStatus(run) {
  if (run.status === "in_progress" && run.deliveries.length === 0) {
    return "stock-received";
  }
  return toKebab(run.status);
}

function describeDelivery(delivery) {
  return delivery.products
    .map((product) => `${product.name} ×${product.quantity}`)
    .join(", ");
}

/** API run -> the shape the Distribution Runs page uses. */
export function toSmRun(run) {
  const outletNames = [...new Set(run.deliveries.map((d) => d.outlet.name))];
  return {
    id: runCode(run.id),
    requestId: requestCode(run.requestId),
    fdo: run.fdo.name,
    warehouse: run.warehouse.name,
    route: run.route ?? "—",
    issuedDate: formatDate(run.createdAt),
    issued: run.totals.issued,
    delivered: run.totals.delivered,
    expectedReturn: run.totals.expectedReturn,
    status: smRunStatus(run),
    assignedOutlets: outletNames.length > 0 ? outletNames.join(", ") : "None yet",
    closedDate: formatDate(run.closedAt),
    acceptedBy: run.closedBy?.name ?? null,
    products: run.products.map((product) => ({
      name: product.name,
      issued: product.issued,
      delivered: product.delivered,
      expectedReturn: product.expectedReturn,
      actualReturn: product.verifiedReturn ?? product.declaredReturn,
    })),
    deliveries: run.deliveries.map((delivery) => ({
      outlet: delivery.outlet.name,
      date: formatDate(delivery.deliveredAt),
      products: describeDelivery(delivery),
      totalUnits: delivery.totalUnits,
    })),
  };
}

/** API run -> a row in Return Approvals > Pending Verification. */
export function toPendingApproval(run) {
  const declared = run.totals.declaredReturn ?? 0;
  return {
    id: runCode(run.id),
    fdo: run.fdo.name,
    warehouse: run.warehouse.name,
    route: run.route ?? "—",
    issued: run.totals.issued,
    delivered: run.totals.delivered,
    expectedReturn: run.totals.expectedReturn,
    declaredReturn: declared,
    variance: run.totals.expectedReturn - declared,
    submittedAt: formatDateTime(run.returnSubmittedAt),
    note: run.returnNote ?? "",
    products: run.products.map((product) => ({
      productId: product.productId,
      name: product.name,
      issued: product.issued,
      delivered: product.delivered,
      expectedReturn: product.expectedReturn,
      declaredReturn: product.declaredReturn ?? 0,
    })),
  };
}

/** API run -> a row in Return Approvals > Accepted Returns. */
export function toAcceptedReturn(run) {
  return {
    id: runCode(run.id),
    fdo: run.fdo.name,
    warehouse: run.warehouse.name,
    issued: run.totals.issued,
    delivered: run.totals.delivered,
    returned: run.totals.verifiedReturn ?? 0,
    variance: run.totals.variance ?? 0,
    acceptedDate: formatDate(run.closedAt),
    acceptedBy: run.closedBy?.name ?? "—",
    verificationNote: run.verificationNote ?? "",
    products: run.products.map((product) => ({
      name: product.name,
      issued: product.issued,
      delivered: product.delivered,
      expectedReturn: product.expectedReturn,
      verifiedReturn: product.verifiedReturn ?? 0,
    })),
  };
}

export async function fetchDistributionRuns() {
  const { data } = await api.get("/distribution-runs");
  return data.map(toSmRun);
}

export async function fetchPendingReturns() {
  const { data } = await api.get("/distribution-runs", {
    params: { status: "return_submitted" },
  });
  return data.map(toPendingApproval);
}

export async function fetchAcceptedReturns() {
  const { data } = await api.get("/distribution-runs", {
    params: { status: "closed" },
  });
  return data.map(toAcceptedReturn);
}

export async function requestReturnRevision(runId, feedback) {
  const { data } = await api.post(`/distribution-runs/${toId(runId)}/revision-request`, {
    feedback,
  });
  return data;
}

/** `products`: [{ productId, verifiedReturn }] */
export async function acceptReturn(runId, products, note) {
  const { data } = await api.post(`/distribution-runs/${toId(runId)}/acceptance`, {
    note: note || undefined,
    products,
  });
  return data;
}
