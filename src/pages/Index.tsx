import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  PackageOpen,
  Pencil,
  Plus,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getProducts } from "@/lib/db";
import type { MovementType, Product } from "@/lib/db";
import MovementDialog from "@/components/MovementDialog";
import ProductDialog from "@/components/ProductDialog";

export default function Index() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [selectedMovement, setSelectedMovement] = useState<{
    product: Product;
    type: MovementType;
  } | null>(null);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  const refreshProducts = useCallback(async () => {
    try {
      const data = await getProducts();
      console.log("[Produtos] refresh executado", data);
      setProducts(data);
    } catch (error) {
      console.error("Erro ao carregar produtos:", error);
      setProducts([]);
    }
  }, []);

  useEffect(() => {
    refreshProducts();

    window.addEventListener("estoque:changed", refreshProducts);

    return () => {
      window.removeEventListener("estoque:changed", refreshProducts);
    };
  }, [refreshProducts]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return products.filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku?.toLowerCase().includes(q)
    );
  }, [products, search]);

  const lowCount = products.filter((p) => p.quantity <= p.minStock).length;

  const openMove = (p: Product, t: MovementType) => {
    console.log("[Produtos] produto selecionado:", p);
    console.log("[Produtos] abrindo modal:", t);

    if (!p?.id) {
      console.error("[Produtos] produto sem id, modal nao sera aberto:", p);
      return;
    }

    setSelectedMovement({ product: p, type: t });
  };

  const openEdit = (p: Product | null) => {
    setEditProduct(p);
    setEditOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold">Produtos</h1>
          <p className="text-muted-foreground mt-1">
            {products.length}{" "}
            {products.length === 1
              ? "produto cadastrado"
              : "produtos cadastrados"}
            {lowCount > 0 && (
              <span className="ml-2 inline-flex items-center gap-1 text-warning-foreground bg-warning-soft px-2 py-0.5 rounded-full text-xs font-medium">
                <AlertTriangle className="h-3 w-3" /> {lowCount} com estoque baixo
              </span>
            )}
          </p>
        </div>

        <Button size="lg" onClick={() => openEdit(null)}>
          <Plus className="h-5 w-5 mr-1" /> Novo produto
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar por nome ou codigo..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10 h-12"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="bg-card border rounded-xl p-12 text-center">
          <PackageOpen className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
          <p className="font-medium">
            {products.length === 0
              ? "Nenhum produto cadastrado ainda"
              : "Nada encontrado"}
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            {products.length === 0
              ? 'Clique em "Novo produto" para comecar.'
              : "Tente outro termo de busca."}
          </p>
        </div>
      ) : (
        <div className="bg-card border rounded-xl overflow-hidden shadow-[var(--shadow-soft)]">
          <table className="w-full">
            <thead className="bg-muted/40 text-left text-sm">
              <tr>
                <th className="px-4 py-3 font-medium">Produto</th>
                <th className="px-4 py-3 font-medium">Quantidade</th>
                <th className="px-4 py-3 font-medium">Minimo</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Acoes</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map((p) => {
                const low = p.quantity <= p.minStock;

                return (
                  <tr
                    key={p.id}
                    className="border-t hover:bg-muted/20 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium">{p.name}</div>
                      {p.sku && (
                        <div className="text-xs text-muted-foreground">
                          {p.sku}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3 font-semibold tabular-nums">
                      {p.quantity}
                    </td>

                    <td className="px-4 py-3 text-muted-foreground tabular-nums">
                      {p.minStock}
                    </td>

                    <td className="px-4 py-3">
                      {low ? (
                        <span className="inline-flex items-center gap-1 bg-warning-soft text-warning-foreground px-2.5 py-1 rounded-full text-xs font-medium">
                          <AlertTriangle className="h-3 w-3" /> Estoque baixo
                        </span>
                      ) : (
                        <span className="inline-flex items-center bg-success-soft text-success px-2.5 py-1 rounded-full text-xs font-medium">
                          Normal
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex gap-2 justify-end">
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-success/30 text-success hover:bg-success-soft"
                          onClick={() => openMove(p, "entrada")}
                        >
                          <ArrowDownToLine className="h-4 w-4 mr-1" />
                          Entrada
                        </Button>

                        <Button
                          size="sm"
                          variant="outline"
                          className="border-danger/30 text-danger hover:bg-danger-soft"
                          onClick={() => openMove(p, "saida")}
                        >
                          <ArrowUpFromLine className="h-4 w-4 mr-1" />
                          Saida
                        </Button>

                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openEdit(p)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <MovementDialog
        product={selectedMovement?.product ?? null}
        initialType={selectedMovement?.type ?? "entrada"}
        open={selectedMovement !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedMovement(null);
        }}
      />

      <ProductDialog
        product={editProduct}
        open={editOpen}
        onOpenChange={setEditOpen}
      />
    </div>
  );
}
