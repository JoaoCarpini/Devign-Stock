import { useEffect, useState, type FormEvent } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createInvoice, type Invoice } from "@/lib/db";
import { toast } from "sonner";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (invoice: Invoice) => void;
};

export default function InvoiceDialog({ open, onOpenChange, onCreated }: Props) {
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [date, setDate] = useState("");
  const [total, setTotal] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setInvoiceNumber("");
      setDate("");
      setTotal("");
    }
  }, [open]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    event.stopPropagation();

    if (!invoiceNumber.trim()) {
      toast.error("Informe o numero da nota fiscal");
      return;
    }

    if (!date) {
      toast.error("Informe a data da nota");
      return;
    }

    const amount = Number(total.replace(",", "."));
    if (Number.isNaN(amount) || amount < 0) {
      toast.error("Informe um valor total valido");
      return;
    }

    setSaving(true);

    try {
      const invoice = await createInvoice({
        number: invoiceNumber.trim(),
        date,
        total: amount,
      });

      toast.success("Nota fiscal registrada com sucesso!");
      onCreated(invoice);
      onOpenChange(false);
    } catch (error) {
      console.error("Erro ao salvar nota fiscal:", error);
      toast.error(error instanceof Error ? error.message : String(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nova Nota Fiscal</DialogTitle>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4 py-2">
          <div>
            <Label htmlFor="invoice-number">Nº NF</Label>
            <Input
              id="invoice-number"
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              placeholder="Ex: NF-001"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="invoice-date">Data</Label>
              <Input
                id="invoice-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="invoice-total">Valor Total (R$)</Label>
              <Input
                id="invoice-total"
                type="number"
                min={0}
                step="0.01"
                value={total}
                onChange={(e) => setTotal(e.target.value)}
                placeholder="0,00"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:justify-between">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Salvando..." : "Salvar NF"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
