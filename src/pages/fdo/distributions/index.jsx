import { useMemo, useState } from "react";
import { Plus } from "lucide-react";

import { getErrorMessage } from "@/api/client";
import { fetchActiveRun, recordDelivery as recordDeliveryRequest, submitReturn as submitReturnRequest } from "@/api/fdo";
import { deliveryCode } from "@/api/format";
import { fetchOutlets } from "@/api/reference";
import LoadState from "@/components/LoadState";
import { Button } from "@/components/ui/button";
import { useApi } from "@/hooks/useApi";
import FDOLayout from "@/layouts/FDOLayout";

import DeliveryHistoryTable from "./com/delivery-history/DeliveryHistoryTable";
import FinishRunDialog from "./com/dialogs/FinishRunDialog";
import RecordDeliveryDialog from "./com/dialogs/RecordDeliveryDialog";
import SubmitReturnDialog from "./com/dialogs/SubmitReturnDialog";
import DistributionRunCard from "./com/run-summary/DistributionRunCard";
import ReturnSubmittedNotice from "./com/run-summary/ReturnSubmittedNotice";
import RemainingStockTable from "./com/stock/RemainingStockTable";

function FDODistributions() {
  function formatDateTime(date) {
    return new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(date);
  }

  function getStockRows(products, recordedDeliveries) {
    return products.map((product) => {
      const delivered = recordedDeliveries.reduce(
        (total, delivery) =>
          total +
          (delivery.products.find((item) => item.sku === product.sku)?.quantity ?? 0),
        0,
      );

      return { ...product, delivered, remaining: product.collected - delivered };
    });
  }

  const { data: activeRun, setData: setActiveRun, loading, error } = useApi(fetchActiveRun);
  const { data: outlets } = useApi(fetchOutlets, [], []);
  const [returnSubmission, setReturnSubmission] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [actionError, setActionError] = useState("");

  const deliveries = activeRun?.deliveries ?? [];
  const status = activeRun?.status;
  const stockRows = useMemo(
    () => (activeRun ? getStockRows(activeRun.products, activeRun.deliveries) : []),
    [activeRun],
  );
  const run = activeRun;

  function productIdFor(sku) {
    return activeRun.products.find((product) => product.sku === sku)?.productId;
  }

  async function saveDelivery(delivery) {
    try {
      const saved = await recordDeliveryRequest(run.id, {
        outletId: delivery.outletId,
        note: delivery.note,
        products: delivery.products.map((product) => ({
          productId: productIdFor(product.sku),
          quantity: product.quantity,
        })),
      });
      setActionError("");
      setActiveRun((current) => ({
        ...current,
        deliveries: [{ ...delivery, id: deliveryCode(saved.id) }, ...current.deliveries],
      }));
    } catch (requestError) {
      setActionError(getErrorMessage(requestError));
    }
  }

  // Checks the delivery, saves it in the background and returns true so the
  // dialog can close straight away.
  function recordDelivery({ outletId, products, note }) {
    if (status !== "in-progress" || !products.length) return false;

    const outlet = outlets.find((item) => item.id === outletId);
    const uniqueSkus = new Set(products.map((product) => product.sku));
    if (!outlet || uniqueSkus.size !== products.length) return false;

    const validProducts = products.every((product) => {
      const stock = stockRows.find((item) => item.sku === product.sku);
      return stock && Number.isSafeInteger(product.quantity) &&
        product.quantity > 0 && product.quantity <= stock.remaining;
    });
    if (!validProducts) return false;

    saveDelivery({
      dateTime: formatDateTime(new Date()),
      outletId,
      outlet: outlet.name,
      area: outlet.area,
      note,
      products: products.map((product) => ({
        ...product,
        name: stockRows.find((item) => item.sku === product.sku).name,
      })),
      totalUnits: products.reduce((total, product) => total + product.quantity, 0),
    });
    return true;
  }

  async function submitReturn({ note, products }) {
    if (status !== "in-progress" || deliveries.length === 0) return;

    try {
      await submitReturnRequest(run.id, {
        note,
        products: products.map((product) => ({
          productId: productIdFor(product.sku),
          declaredReturn: product.actualReturn,
        })),
      });
      setActionError("");
    } catch (requestError) {
      setActionError(getErrorMessage(requestError));
      return;
    }

    setReturnSubmission({ submittedAt: formatDateTime(new Date()), note, products });
    setActiveRun((current) => ({ ...current, status: "return-submitted" }));
    setDialog(null);
  }

  const header = (
    <header>
      <h1 className="text-lg font-semibold">Distributions</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Manage your active distribution run, record deliveries, and submit returns.
      </p>
    </header>
  );

  if (!run) {
    return (
      <FDOLayout>
        <div className="mx-auto w-full max-w-6xl space-y-6">
          {header}
          <LoadState loading={loading} error={error} loadingText="Loading your distribution run..." />
          {!loading && !error ? (
            <p className="rounded-xl border bg-white p-6 text-center text-sm text-muted-foreground">
              You have no active distribution run. Accept a stock allocation to start one.
            </p>
          ) : null}
        </div>
      </FDOLayout>
    );
  }

  return (
    <FDOLayout>
      <div className="mx-auto w-full max-w-6xl space-y-6">
        {header}
        <LoadState error={actionError} />

        <DistributionRunCard
          run={run}
          stockRows={stockRows}
          deliveries={deliveries}
          onFinishRun={() => setDialog("finish")}
        />

        {status === "in-progress" && stockRows.some((product) => product.remaining > 0) ? (
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-orange-200 bg-white px-5 py-4">
            <div>
              <h2 className="font-semibold">Ready to deliver to an outlet?</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Record each outlet delivery as you complete it during the distribution run.
              </p>
            </div>
            <Button type="button" onClick={() => setDialog("delivery")} className="bg-[#f25522] text-white hover:bg-[#dd4617]">
              <Plus aria-hidden="true" />
              Record Outlet Delivery
            </Button>
          </section>
        ) : null}

        {returnSubmission ? (
          <ReturnSubmittedNotice submittedAt={returnSubmission.submittedAt} />
        ) : null}

        <RemainingStockTable products={stockRows} />
        <DeliveryHistoryTable deliveries={deliveries} />
      </div>

      <RecordDeliveryDialog
        open={dialog === "delivery"}
        onOpenChange={(open) => setDialog(open ? "delivery" : null)}
        run={run}
        outlets={outlets}
        stockRows={stockRows}
        onRecord={recordDelivery}
      />
      {dialog === "finish" ? (
        <FinishRunDialog
          onClose={() => setDialog(null)}
          onPrepareReturn={() => setDialog("return")}
        />
      ) : null}
      {dialog === "return" ? (
        <SubmitReturnDialog
          run={run}
          stockRows={stockRows}
          onClose={() => setDialog(null)}
          onSubmit={submitReturn}
        />
      ) : null}
    </FDOLayout>
  );
}

export default FDODistributions;
