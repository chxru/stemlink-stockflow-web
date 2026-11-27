import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
// The last 12 months, newest first: { label: "August 2026", value: "2026-08" }
const monthOptions = Array.from({ length: 12 }, (_, index) => {
  const date = new Date();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() - index);
  return {
    label: date.toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }),
    value: date.toISOString().slice(0, 7),
  };
});

function StockSummaryFilters({
  warehouseOptions,
  warehouse,
  month,
  onWarehouseChange,
  onMonthChange,
}) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-3">
      <Select
        items={warehouseOptions}
        value={warehouse}
        onValueChange={onWarehouseChange}
      >
        <SelectTrigger className="w-full sm:min-w-60 sm:w-auto">
          <SelectValue placeholder="Select a Warehouse" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Warehouses</SelectLabel>
            {warehouseOptions.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>

      <Select items={monthOptions} value={month} onValueChange={onMonthChange}>
        <SelectTrigger className="w-full sm:min-w-40 sm:w-auto">
          <SelectValue placeholder="Select a Month" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Months</SelectLabel>
            {monthOptions.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  );
}

export default StockSummaryFilters;
