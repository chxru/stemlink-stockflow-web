import { useState } from "react";

import { getErrorMessage } from "@/api/client";
import {
  acceptReturn,
  fetchAcceptedReturns,
  fetchPendingReturns,
  requestReturnRevision,
} from "@/api/distributionRuns";
import LoadState from "@/components/LoadState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { useApi } from "@/hooks/useApi";

import AcceptedReturnsTable from "./accepted-returns/AcceptedReturnsTable";
import PendingVerificationTable from "./pending-verification/PendingVerificationTable";

function EmptyMessage({ children }) {
  return (
    <p className="h-28 content-center text-center text-sm text-muted-foreground">{children}</p>
  );
}

function ReturnApprovalsTable() {
  const [view, setView] = useState("pending");
  const [actionError, setActionError] = useState("");
  const pending = useApi(fetchPendingReturns, [], []);
  const accepted = useApi(fetchAcceptedReturns, [], []);
  const isPending = view === "pending";
  const current = isPending ? pending : accepted;

  function removePending(runId) {
    pending.setData((approvals) => approvals.filter((approval) => approval.id !== runId));
  }

  async function handleRequestRevision(runId, feedback) {
    try {
      await requestReturnRevision(runId, feedback);
      setActionError("");
      removePending(runId); // it goes back to the FDO
    } catch (requestError) {
      setActionError(getErrorMessage(requestError));
    }
  }

  async function handleAccept(runId, products, note) {
    try {
      await acceptReturn(runId, products, note);
      setActionError("");
      removePending(runId);
      accepted.reload();
    } catch (requestError) {
      setActionError(getErrorMessage(requestError));
    }
  }

  return (
    <Card className="gap-0 rounded-2xl py-0 shadow-none">
      <CardHeader className="border-b px-4 py-4">
        <div role="tablist" aria-label="Return approval views" className="flex w-fit rounded-xl bg-muted p-1">
          <Button
            type="button"
            role="tab"
            size="sm"
            variant={isPending ? "outline" : "ghost"}
            aria-selected={isPending}
            className={isPending ? "bg-background shadow-sm" : "text-muted-foreground"}
            onClick={() => setView("pending")}
          >
            Pending Verification
            <Badge className="bg-[#f25522] px-1.5 text-white">
              {pending.data.length}
            </Badge>
          </Button>
          <Button
            type="button"
            role="tab"
            size="sm"
            variant={!isPending ? "outline" : "ghost"}
            aria-selected={!isPending}
            className={!isPending ? "bg-background shadow-sm" : "text-muted-foreground"}
            onClick={() => setView("accepted")}
          >
            Accepted Returns
          </Button>
        </div>
      </CardHeader>

      <div className="p-4 empty:hidden">
        <LoadState
          loading={current.loading}
          error={current.error || actionError}
          loadingText="Loading returns..."
        />
      </div>

      {current.loading || current.error ? null : isPending ? (
        pending.data.length > 0 ? (
          <PendingVerificationTable
            approvals={pending.data}
            onAccept={handleAccept}
            onRequestRevision={handleRequestRevision}
          />
        ) : (
          <EmptyMessage>No returns waiting for verification.</EmptyMessage>
        )
      ) : accepted.data.length > 0 ? (
        <AcceptedReturnsTable returns={accepted.data} />
      ) : (
        <EmptyMessage>No accepted returns yet.</EmptyMessage>
      )}
    </Card>
  );
}

export default ReturnApprovalsTable;
