import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, CalendarDays, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getInvoices, type Invoice } from "@/lib/db";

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

function formatMonthLabel(monthKey: string) {
  const [year, month] = monthKey.split("-").map(Number);
  return new Date(year, month - 1).toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
}

export default function Historico() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [search, setSearch] = useState("");
  const [month, setMonth] = useState("all");
  const [loading, setLoading] = useState(false);

  const refreshInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getInvoices();
      setInvoices(data);
    } catch (error) {
      console.error("Erro ao carregar historico de notas fiscais:", error);
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshInvoices();
    window.addEventListener("estoque:changed", refreshInvoices);

    return () => {
      window.removeEventListener("estoque:changed", refreshInvoices);
    };
  }, [refreshInvoices]);

  const months = useMemo(() => {
    const monthSet = new Set<string>();

    for (const invoice of invoices) {
      const date = new Date(invoice.date);
      if (Number.isNaN(date.getTime())) continue;
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      monthSet.add(monthKey);
    }

    return [...monthSet].sort((a, b) => b.localeCompare(a));
  }, [invoices]);

  const filteredInvoices = useMemo(() => {
    const query = search.toLowerCase().trim();

    return invoices.filter((invoice) => {
      if (month !== "all") {
        const date = new Date(invoice.date);
        const invoiceMonth = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
        if (invoiceMonth !== month) return false;
      }

      if (!query) return true;

      const dateText = formatDate(invoice.date);
      const totalText = formatCurrency(invoice.total);
      return (
        invoice.number.toLowerCase().includes(query) ||
        dateText.toLowerCase().includes(query) ||
        totalText.toLowerCase().includes(query)
      );
    });
  }, [invoices, month, search]);

  const totalSum = filteredInvoices.reduce((sum, invoice) => sum + invoice.total, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Histórico</h1>
        <p className="text-muted-foreground mt-1">
          Base de pesquisa das notas fiscais registradas. Filtre por mês ou número da NF.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por número, data ou valor"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="pl-10 h-12"
          />
        </div>

        <Select value={month} onValueChange={(value) => setMonth(value)}>
          <SelectTrigger className="h-12">
            <span className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-muted-foreground" />
              <SelectValue placeholder="Todas os meses" />
            </span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os meses</SelectItem>
            {months.map((monthKey) => (
              <SelectItem key={monthKey} value={monthKey}>
                {formatMonthLabel(monthKey)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex items-stretch">
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => {
              setSearch("");
              setMonth("all");
            }}
          >
            Limpar filtros
          </Button>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-xl border bg-card p-4 shadow-[var(--shadow-soft)]">
          <p className="text-sm text-muted-foreground">Notas encontradas</p>
          <p className="text-2xl font-semibold">{filteredInvoices.length}</p>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-[var(--shadow-soft)] md:col-span-2">
          <p className="text-sm text-muted-foreground">Total filtrado</p>
          <p className="text-2xl font-semibold tabular-nums">{formatCurrency(totalSum)}</p>
        </div>
      </div>

      {loading ? (
        <div className="bg-card border rounded-xl p-12 text-center">Carregando histórico...</div>
      ) : filteredInvoices.length === 0 ? (
        <div className="bg-card border rounded-xl p-12 text-center">
          <AlertTriangle className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
          <p className="font-medium">
            {invoices.length === 0
              ? "Nenhuma nota fiscal registrada ainda"
              : "Nenhuma nota fiscal encontrada para sua pesquisa"}
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            {invoices.length === 0
              ? "Cadastre notas fiscais para começar a pesquisar o histórico."
              : "Tente outro termo ou selecione outro mês."}
          </p>
        </div>
      ) : (
        <div className="bg-card border rounded-xl overflow-hidden shadow-[var(--shadow-soft)]">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/40">
              <tr>
                <th className="px-4 py-3 font-medium">Nº NF</th>
                <th className="px-4 py-3 font-medium">Data</th>
                <th className="px-4 py-3 text-right font-medium">Valor total</th>
              </tr>
            </thead>
            <tbody>
              {filteredInvoices.map((invoice) => (
                <tr key={invoice.id} className="border-t hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3 font-medium">{invoice.number}</td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDate(invoice.date)}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">
                    {formatCurrency(invoice.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
