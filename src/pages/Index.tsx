import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getInvoices, type Invoice } from "@/lib/db";
import InvoiceDialog from "@/components/InvoiceDialog";

function formatCurrency(value: number) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(value));
}

export default function Index() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  const refreshInvoices = useCallback(async () => {
    try {
      const data = await getInvoices();
      setInvoices(data);
    } catch (error) {
      console.error("Erro ao carregar notas fiscais:", error);
      setInvoices([]);
    }
  }, []);

  useEffect(() => {
    refreshInvoices();
    window.addEventListener("estoque:changed", refreshInvoices);

    return () => {
      window.removeEventListener("estoque:changed", refreshInvoices);
    };
  }, [refreshInvoices]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return invoices.filter((invoice) => {
      const dateText = formatDate(invoice.date);
      return (
        !q ||
        invoice.number.toLowerCase().includes(q) ||
        dateText.toLowerCase().includes(q)
      );
    });
  }, [invoices, search]);

  const totalSum = filtered.reduce((sum, invoice) => sum + invoice.total, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold">Notas fiscais</h1>
          <p className="text-muted-foreground mt-1">
            {invoices.length} nota{invoices.length === 1 ? "" : "s"} cadastrada{invoices.length === 1 ? "" : "s"}
          </p>
        </div>

        <Button size="lg" onClick={() => setDialogOpen(true)}>
          <Plus className="h-5 w-5 mr-1" /> Nova NF
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar por número ou data..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10 h-12"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="bg-card border rounded-xl p-12 text-center">
          <AlertTriangle className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
          <p className="font-medium">
            {invoices.length === 0
              ? "Nenhuma nota fiscal registrada ainda"
              : "Nenhuma nota encontrada"}
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            {invoices.length === 0
              ? 'Clique em "Nova NF" para cadastrar a primeira nota.'
              : "Tente outro termo de busca."}
          </p>
        </div>
      ) : (
        <div className="bg-card border rounded-xl overflow-hidden shadow-[var(--shadow-soft)]">
          <table className="w-full">
            <thead className="bg-muted/40 text-left text-sm">
              <tr>
                <th className="px-4 py-3 font-medium">Nº NF</th>
                <th className="px-4 py-3 font-medium">Data</th>
                <th className="px-4 py-3 font-medium text-right">Valor Total (R$)</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map((invoice) => (
                <tr key={invoice.id} className="border-t hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3 font-medium">{invoice.number}</td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDate(invoice.date)}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">
                    {formatCurrency(invoice.total)}
                  </td>
                </tr>
              ))}
            </tbody>

            <tfoot className="bg-muted/20 text-sm font-semibold">
              <tr>
                <td className="px-4 py-3">TOTAL</td>
                <td className="px-4 py-3" />
                <td className="px-4 py-3 text-right tabular-nums">
                  {formatCurrency(totalSum)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      <InvoiceDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onCreated={(invoice) => setInvoices((current) => [invoice, ...current])}
      />
    </div>
  );
}
