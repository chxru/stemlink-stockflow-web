import { useState } from "react";

import { fetchWarehouses } from "@/api/reference";
import { fetchStockSummary } from "@/api/stockSummary";
import LoadState from "@/components/LoadState";
import { useApi } from "@/hooks/useApi";
import SMLayout from "@/layouts/SMLayout";

import GreetingBanner from "./com/GreetingBanner";
import MonthlyStockMovement from "./com/MonthlyStockMovement";
import ProductStock from "./com/ProductStock";
import StockOverview from "./com/StockOverview";
import StockSummaryFilters from "./com/StockSummaryFilters";

const currentMonth = new Date().toISOString().slice(0, 7);

function StockSummary() {
  const [warehouse, setWarehouse] = useState("all");
  const [month, setMonth] = useState(currentMonth);

  const { data: warehouses } = useApi(fetchWarehouses, [], []);
  const {
    data: summary,
    loading,
    error,
    reload,
  } = useApi(() => fetchStockSummary({ warehouse, month }), [warehouse, month]);

  const warehouseOptions = [
    { label: "All Warehouses", value: "all" },
    ...warehouses.map((item) => ({ label: item.name, value: item.code })),
  ];
  const warehouseLabel =
    warehouseOptions.find((option) => option.value === warehouse)?.label ?? warehouse;

  return (
    <SMLayout>
      <div className="mx-auto w-full max-w-6xl space-y-5">
        <StockSummaryFilters
          warehouseOptions={warehouseOptions}
          warehouse={warehouse}
          month={month}
          onWarehouseChange={setWarehouse}
          onMonthChange={setMonth}
        />
        <GreetingBanner />
        <LoadState loading={loading} error={error} loadingText="Loading stock summary..." />
        {!loading && !error && summary && (
          <>
            <StockOverview
              totals={summary.totals}
              warehouse={warehouseLabel}
              month={month}
              onStockAdded={reload}
            />
            <MonthlyStockMovement
              data={summary.movement.map((entry) => ({
                ...entry,
                // "2026-08" -> "Aug 2026"
                month: new Date(`${entry.month}-01T00:00:00Z`).toLocaleString("en-US", {
                  month: "short",
                  year: "numeric",
                  timeZone: "UTC",
                }),
              }))}
            />
            {summary.products.length === 0 ? (
              <p className="rounded-lg border p-6 text-center text-sm text-muted-foreground">
                No stock records for this selection.
              </p>
            ) : (
              <ProductStock products={summary.products} />
            )}
          </>
        )}
      </div>
    </SMLayout>
  );
}

export default StockSummary;
