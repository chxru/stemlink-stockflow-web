import { useState } from "react";

import { getErrorMessage } from "@/api/client";
import { fetchStockRequests, rejectStockRequest, sendAllocation as sendAllocationRequest } from "@/api/stockRequests";
import LoadState from "@/components/LoadState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { useApi } from "@/hooks/useApi";

import PendingRequestsTable from "./pending-request/PendingRequestsTable";
import RequestHistoryTable from "./request-history/RequestHistoryTable";

const activeStatuses = ["pending", "awaiting-fdo-acceptance"];

function today() {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric", month: "short", year: "numeric",
  }).format(new Date());
}

function StockRequestsTable() {
  const [view, setView] = useState("pending");
  const [actionError, setActionError] = useState("");
  const { data: allRequests, setData: setRequests, loading, error } = useApi(fetchStockRequests, [], []);
  const isPending = view === "pending";

  const requests = allRequests.filter((request) => activeStatuses.includes(request.status));
  const history = allRequests.filter((request) => !activeStatuses.includes(request.status));

  async function sendAllocation(requestId, products, note) {
    try {
      await sendAllocationRequest(requestId, products, note);
      setActionError("");
    } catch (requestError) {
      setActionError(getErrorMessage(requestError));
      return;
    }

    setRequests((current) => current.map((request) =>
      request.id === requestId && request.status === "pending"
        ? {
            ...request,
            status: "awaiting-fdo-acceptance",
            allocationDate: today(),
            allocationNote: note,
            allocatedTotalUnits: products.reduce((total, product) => total + product.allocated, 0),
            products,
          }
        : request,
    ));
  }

  async function rejectRequest(requestId, reason) {
    try {
      await rejectStockRequest(requestId, reason);
      setActionError("");
    } catch (requestError) {
      setActionError(getErrorMessage(requestError));
      return;
    }

    // moves the request from Active Requests to Request History
    setRequests((current) => current.map((request) =>
      request.id === requestId
        ? { ...request, status: "rejected", decisionDate: today(), rejectionReason: reason }
        : request,
    ));
  }

  return (
    <Card className="gap-0 rounded-2xl py-0 shadow-none">
      <CardHeader className="border-b px-4 py-4">
        <div role="tablist" aria-label="Stock request views" className="flex w-fit rounded-xl bg-muted p-1">
          <Button
            type="button"
            role="tab"
            size="sm"
            variant={isPending ? "outline" : "ghost"}
            aria-selected={isPending}
            className={isPending ? "bg-background shadow-sm" : "text-muted-foreground"}
            onClick={() => setView("pending")}
          >
            Active Requests
            <Badge className="bg-[#f25522] px-1.5 text-white">
              {requests.length}
            </Badge>
          </Button>
          <Button
            type="button"
            role="tab"
            size="sm"
            variant={!isPending ? "outline" : "ghost"}
            aria-selected={!isPending}
            className={!isPending ? "bg-background shadow-sm" : "text-muted-foreground"}
            onClick={() => setView("history")}
          >
            Request History
          </Button>
        </div>
      </CardHeader>

      <div className="p-4 empty:hidden">
        <LoadState loading={loading} error={error || actionError} loadingText="Loading stock requests..." />
      </div>

      {loading || error ? null : isPending ? (
        requests.length > 0 ? (
          <PendingRequestsTable
            requests={requests}
            onSendAllocation={sendAllocation}
            onReject={rejectRequest}
          />
        ) : (
          <p className="h-28 content-center text-center text-sm text-muted-foreground">
            No active stock requests.
          </p>
        )
      ) : <RequestHistoryTable requests={history} />}
    </Card>
  );
}

export default StockRequestsTable;
