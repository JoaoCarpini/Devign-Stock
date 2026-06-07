import { useCallback, useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getInvoices, type Invoice } from "@/lib/db";
import { ChartContainer } from "@/components/ui/chart";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

function formatCurrency(value: number) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatMonthLabel(monthKey: string) {
  const [year, month] = monthKey.split("-").map(Number);
  return new Date(year, month - 1).toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
}

type MonthSummary = {
  key: string;
  label: string;
  total: number;
  count: number;
};

export default function Monthly() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(false);

  const refreshInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getInvoices();
      setInvoices(data);
    } catch (error) {
      console.error("Erro ao carregar notas fiscais:", error);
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

  const monthlyTotals = useMemo<MonthSummary[]>(() => {
    const totals = new Map<string, MonthSummary>();

    for (const invoice of invoices) {
      const date = new Date(invoice.date);
      if (Number.isNaN(date.getTime())) continue;

      const month = String(date.getMonth() + 1).padStart(2, "0");
      const key = `${date.getFullYear()}-${month}`;
      const label = formatMonthLabel(key);
      const current = totals.get(key);

      if (current) {
        totals.set(key, {
          ...current,
          total: current.total + invoice.total,
          count: current.count + 1,
        });
      } else {
        totals.set(key, {
          key,
          label,
          total: invoice.total,
          count: 1,
        });
      }
    }

    return Array.from(totals.values()).sort((a, b) => b.key.localeCompare(a.key));
  }, [invoices]);

  const chartData = useMemo(
    () =>
      [...monthlyTotals]
        .sort((a, b) => a.key.localeCompare(b.key))
        .map((month) => ({
          name: month.label,
          total: month.total,
        })),
    [monthlyTotals],
  );

  const overallTotal = monthlyTotals.reduce((sum, month) => sum + month.total, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Resumo mensal</h1>
        <p className="text-muted-foreground mt-1">
          Veja o total de cada mês e um gráfico com a evolução dos valores.
        </p>
      </div>

      <Tabs defaultValue="totals">
        <TabsList className="gap-2">
          <TabsTrigger value="totals">Totais mensais</TabsTrigger>
          <TabsTrigger value="chart">Gráfico</TabsTrigger>
        </TabsList>

        <TabsContent value="totals">
          <div className="space-y-4">
            <div className="rounded-xl border bg-card p-4 shadow-[var(--shadow-soft)]">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total geral</p>
                  <p className="text-2xl font-semibold">{formatCurrency(overallTotal)}</p>
                </div>
                <p className="text-sm text-muted-foreground">
                  {monthlyTotals.length} mês(es) com notas fiscais
                </p>
              </div>
            </div>

            {loading ? (
              <div className="bg-card border rounded-xl p-8 text-center">
                Carregando dados...
              </div>
            ) : monthlyTotals.length === 0 ? (
              <div className="bg-card border rounded-xl p-12 text-center">
                <p className="font-medium">Nenhum mês encontrado</p>
                <p className="text-sm text-muted-foreground mt-2">
                  Cadastre notas fiscais para ver o resumo mensal.
                </p>
              </div>
            ) : (
              <div className="bg-card border rounded-xl overflow-hidden shadow-[var(--shadow-soft)]">
                <table className="w-full text-left text-sm">
                  <thead className="bg-muted/40">
                    <tr>
                      <th className="px-4 py-3 font-medium">Mês</th>
                      <th className="px-4 py-3 font-medium text-right">Valor total</th>
                      <th className="px-4 py-3 font-medium text-right">Notas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyTotals.map((month) => (
                      <tr key={month.key} className="border-t hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-3">{month.label}</td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">
                          {formatCurrency(month.total)}
                        </td>
                        <td className="px-4 py-3 text-right text-muted-foreground">
                          {month.count}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="chart">
          {chartData.length === 0 ? (
            <div className="bg-card border rounded-xl p-12 text-center">
              <p className="font-medium">Nenhum dado para gerar o gráfico</p>
              <p className="text-sm text-muted-foreground mt-2">
                Cadastre notas fiscais para visualizar a evolução mensal.
              </p>
            </div>
          ) : (
            <div className="bg-card border rounded-xl p-4 shadow-[var(--shadow-soft)]">
              <ChartContainer config={{}} className="h-80">
                <BarChart data={chartData} margin={{ top: 24, right: 24, left: 0, bottom: 12 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="name" tick={{ fill: "#64748b", fontSize: 12 }} />
                  <YAxis
                    tick={{ fill: "#64748b", fontSize: 12 }}
                    tickFormatter={(value) => formatCurrency(value)}
                  />
                  <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  <Bar dataKey="total" fill="#2563eb" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ChartContainer>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
