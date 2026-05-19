import { useCallback, useEffect, useMemo, useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  getMovements,
  getProducts,
  type Movement,
  type MovementType,
  type Product,
} from "@/lib/db";
import { ArrowDownToLine, ArrowUpFromLine, Settings2, History as HistoryIcon } from "lucide-react";

type Period = "all" | "today" | "7d" | "30d";

export default function Historico() {
  const [movements, setMovements] = useState<Movement[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [productId, setProductId] = useState<string>("all");
  const [type, setType] = useState<MovementType | "all">("all");
  const [period, setPeriod] = useState<Period>("all");

  const refreshMovements = useCallback(async () => {
    try {
      const [nextMovements, nextProducts] = await Promise.all([
        getMovements(),
        getProducts(),
      ]);
      console.log("[Historico] refresh executado", nextMovements);
      console.log("[Historico] retorno getProducts:", nextProducts);

      setMovements(nextMovements);
      setProducts(nextProducts);
    } catch (error) {
      console.error("Erro ao carregar historico:", error);
      setMovements([]);
      setProducts([]);
    }
  }, []);

  useEffect(() => {
    refreshMovements();
    window.addEventListener("estoque:changed", refreshMovements);

    return () => {
      window.removeEventListener("estoque:changed", refreshMovements);
    };
  }, [refreshMovements]);

  const filtered = useMemo(() => {
    const now = Date.now();
    const periodMs: Record<Period, number> = {
      all: Infinity,
      today: 86400000,
      "7d": 7 * 86400000,
      "30d": 30 * 86400000,
    };

    return movements.filter((m) => {
      if (productId !== "all" && m.productId !== productId) return false;
      if (type !== "all" && m.type !== type) return false;
      if (period !== "all" && now - new Date(m.date).getTime() > periodMs[period]) return false;
      return true;
    });
  }, [movements, productId, type, period]);
  console.log("[Historico] filtros:", { productId, type, period, total: movements.length, filtrado: filtered.length });

  const fmt = (iso: string) => new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const typeMeta = {
    entrada: { label: "Entrada", icon: ArrowDownToLine, cls: "bg-success-soft text-success" },
    saida: { label: "Saida", icon: ArrowUpFromLine, cls: "bg-danger-soft text-danger" },
    ajuste: { label: "Ajuste", icon: Settings2, cls: "bg-primary-soft text-primary" },
  } as const;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Historico</h1>
        <p className="text-muted-foreground mt-1">Todas as movimentacoes do estoque</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Select value={productId} onValueChange={setProductId}>
          <SelectTrigger className="h-11"><SelectValue placeholder="Produto" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os produtos</SelectItem>
            {products.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={type} onValueChange={(value) => setType(value as MovementType | "all")}>
          <SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os tipos</SelectItem>
            <SelectItem value="entrada">Entradas</SelectItem>
            <SelectItem value="saida">Saidas</SelectItem>
            <SelectItem value="ajuste">Ajustes</SelectItem>
          </SelectContent>
        </Select>
        <Select value={period} onValueChange={(value) => setPeriod(value as Period)}>
          <SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todo o periodo</SelectItem>
            <SelectItem value="today">Hoje</SelectItem>
            <SelectItem value="7d">Ultimos 7 dias</SelectItem>
            <SelectItem value="30d">Ultimos 30 dias</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-card border rounded-xl p-12 text-center">
          <HistoryIcon className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
          <p className="font-medium">Nenhuma movimentacao encontrada</p>
        </div>
      ) : (
        <div className="bg-card border rounded-xl overflow-hidden shadow-[var(--shadow-soft)]">
          <ul className="divide-y">
            {filtered.map((m) => {
              const meta = typeMeta[m.type];
              const Icon = meta.icon;
              return (
                <li key={m.id} className="px-4 py-3 flex items-center gap-4 hover:bg-muted/20">
                  <div className={`h-10 w-10 rounded-full flex items-center justify-center ${meta.cls}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{m.productName}</div>
                    <div className="text-xs text-muted-foreground">
                      {meta.label} - {fmt(m.date)}{m.note ? ` - ${m.note}` : ""}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold tabular-nums">
                      {m.type === "entrada" ? "+" : m.type === "saida" ? "-" : "="}{m.quantity}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
