import { useMemo, useState } from "react";

import { getErrorMessage } from "@/api/client";
import {
  acceptAllocation as acceptAllocationRequest,
  confirmCollection as confirmCollectionRequest,
  createFdoStockRequest,
  fetchFdoStockRequests,
} from "@/api/fdo";
import { formatDate, requestCode, runCode, toFilterOptions } from "@/api/format";
import LoadState from "@/components/LoadState";
import { Card } from "@/components/ui/card";
import { useApi } from "@/hooks/useApi";

import RequestStockDialog from "../dialogs/RequestStockDialog";
import StockRequestFilters from "./StockRequestFilters";
import StockRequestsTable from "./StockRequestsTable";

const initialFilters = { query: "", warehouse: "all", status: "all" };

function StockRequestsSection() {
  const { data: requests, setData: setRequests, loading, error } = useApi(fetchFdoStockRequests, [], []);
  const [actionError, setActionError] = useState("");
  const [filters, setFilters] = useState(initialFilters);
  const [expandedRequestKey, setExpandedRequestKey] = useState(null);

  const visibleRequests = useMemo(() => {
    const query = filters.query.trim().toLowerCase();

    return requests.filter((request) =>
      (!query || request.id.toLowerCase().includes(query)) &&
      (filters.warehouse === "all" || request.warehouse === filters.warehouse) &&
      (filters.status === "all" || request.status === filters.status),
    );
  }, [filters, requests]);

  // Runs an API call; on failure shows the error and returns null.
  async function callApi(request) {
    try {
      const result = await request();
      setActionError("");
      return result;
    } catch (requestError) {
      setActionError(getErrorMessage(requestError));
      return null;
    }
  }

  async function confirmCollection(requestId) {
    const request = requests.find((item) => item.id === requestId);
    if (!request?.distributionRun) return;
    if (!(await callApi(() => confirmCollectionRequest(request.distributionRun)))) return;

    setRequests((current) =>
      current.map((item) =>
        item.id === requestId && item.runStatus === "awaiting-collection"
          ? { ...item, runStatus: "in-progress" }
          : item,
      ),
    );
    setExpandedRequestKey(`${requestId}-in-progress`);
  }

  async function acceptAllocation(requestId) {
    const result = await callApi(() => acceptAllocationRequest(requestId));
    if (!result) return;

    setRequests((current) => {
      const accepted = current.find((request) => request.id === requestId && request.status === "allocation-ready");
      if (!accepted) return current;

      return [
        {
          ...accepted,
          status: "approved",
          runStatus: "awaiting-collection",
          decisionDate: formatDate(result.acceptedAt),
          distributionRun: result.run ? runCode(result.run.id) : null,
        },
        ...current.filter((request) => request !== accepted),
      ];
    });
    setExpandedRequestKey(`${requestId}-awaiting-collection`);
  }

  async function submitRequest({ warehouseCode, warehouse, note, products }) {
    const created = await callApi(() => createFdoStockRequest({ warehouseCode, note, products }));
    if (!created) return;

    const newRequest = {
      id: requestCode(created.id),
      requestedDate: formatDate(created.requestedAt),
      warehouse,
      status: "pending",
      runStatus: null,
      note,
      totalUnits: products.reduce((total, product) => total + product.requested, 0),
      products,
    };

    setRequests((current) => [newRequest, ...current]);
    setFilters(initialFilters);
    setExpandedRequestKey(`${newRequest.id}-none`);
  }

  function changeFilter(name, value) {
    setFilters((current) => ({ ...current, [name]: value }));
    setExpandedRequestKey(null);
  }

  function toggleRequest(requestKey) {
    setExpandedRequestKey((currentKey) =>
      currentKey === requestKey ? null : requestKey,
    );
  }

  return (
    <section aria-labelledby="fdo-stock-requests-heading" className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="fdo-stock-requests-heading" className="text-lg font-semibold">
            Stock Requests
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Request stock from a warehouse and track approval status.
          </p>
        </div>
        <RequestStockDialog onSubmitRequest={submitRequest} />
      </div>

      <LoadState loading={loading} error={error || actionError} loadingText="Loading your stock requests..." />

      {!loading && !error ? (
        <Card className="gap-0 rounded-xl bg-white py-0 shadow-none">
          <StockRequestFilters
            filters={filters}
            onFilterChange={changeFilter}
            warehouseOptions={toFilterOptions(requests, (request) => request.warehouse, "All Warehouses")}
          />
          <StockRequestsTable
            requests={visibleRequests}
            expandedRequestKey={expandedRequestKey}
            onToggleRequest={toggleRequest}
            onConfirmCollection={confirmCollection}
            onAcceptAllocation={acceptAllocation}
          />
        </Card>
      ) : null}
    </section>
  );
}

export default StockRequestsSection;
