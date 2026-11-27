import { useState } from "react";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { getErrorMessage } from "@/api/client";
import { fetchProducts, fetchWarehouses } from "@/api/reference";
import { createStockReceipt } from "@/api/stockSummary";
import { useApi } from "@/hooks/useApi";

const initialForm = {
  warehouse: "",
  product: "",
  quantity: "",
  reference: "",
};

function UpdateStockDialog({ onStockAdded }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const { data: warehouses } = useApi(fetchWarehouses, [], []);
  const { data: products } = useApi(fetchProducts, [], []);
  const warehouseOptions = warehouses.map((w) => ({ label: w.name, value: w.code }));
  const productOptions = products.map((p) => ({ label: p.name, value: p.sku }));

  function resetForm() {
    setForm(initialForm);
    setError("");
  }

  function handleOpenChange(nextOpen) {
    setOpen(nextOpen);

    if (!nextOpen) {
      resetForm();
    }
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    try {
      await createStockReceipt({
        warehouseCode: form.warehouse,
        sku: form.product,
        quantity: Number(form.quantity),
        reference: form.reference.trim(),
      });
      setOpen(false);
      resetForm();
      onStockAdded?.();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button className="bg-[#f25522] text-white hover:bg-[#dd4617]" />
        }
      >
        <Plus className="size-4" />
        Update Stock
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Update Stock</DialogTitle>
          <DialogDescription className="sr-only">
            Record stock received for a warehouse and product.
          </DialogDescription>
        </DialogHeader>

        <form className="grid gap-3" onSubmit={handleSubmit}>
          <div className="grid gap-1.5">
            <Label htmlFor="stock-warehouse">Warehouse</Label>
            <Select
              items={warehouseOptions}
              value={form.warehouse || null}
              onValueChange={(value) =>
                setForm((currentForm) => ({
                  ...currentForm,
                  warehouse: value,
                }))
              }
            >
              <SelectTrigger id="stock-warehouse" className="w-full">
                <SelectValue placeholder="Select a warehouse" />
              </SelectTrigger>
              <SelectContent>
                {warehouseOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="stock-product">Product</Label>
            <Select
              items={productOptions}
              value={form.product || null}
              onValueChange={(value) =>
                setForm((currentForm) => ({
                  ...currentForm,
                  product: value,
                }))
              }
            >
              <SelectTrigger id="stock-product" className="w-full">
                <SelectValue placeholder="Select a product" />
              </SelectTrigger>
              <SelectContent>
                {productOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="stock-quantity">Quantity Received</Label>
            <Input
              id="stock-quantity"
              name="quantity"
              type="number"
              min="1"
              step="1"
              value={form.quantity}
              onChange={handleChange}
              placeholder="e.g. 200"
              required
            />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="stock-reference">Reference / Note</Label>
            <Textarea
              id="stock-reference"
              name="reference"
              value={form.reference}
              onChange={handleChange}
              placeholder="e.g. GRN-2026-0806"
              rows={3}
            />
          </div>

          {error ? (
            <p role="alert" className="text-sm text-red-600">{error}</p>
          ) : null}

          <DialogFooter className="mt-1">
            <DialogClose render={<Button type="button" variant="outline" />}>
              Cancel
            </DialogClose>
            <Button
              type="submit"
              disabled={submitting || !form.warehouse || !form.product}
              className="bg-[#f25522] text-white hover:bg-[#dd4617]"
            >
              Add Stock
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default UpdateStockDialog;
