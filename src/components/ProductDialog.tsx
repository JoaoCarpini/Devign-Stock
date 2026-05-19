import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createProduct, deleteProduct, updateProduct, type Product } from "@/lib/db";
import { toast } from "sonner";

type Props = {
  product: Product | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export default function ProductDialog({ product, open, onOpenChange }: Props) {
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [minStock, setMinStock] = useState("");
  const [initialQty, setInitialQty] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(product?.name ?? "");
      setSku(product?.sku ?? "");
      setMinStock(product ? String(product.minStock) : "5");
      setInitialQty(product ? String(product.quantity) : "0");
    }
  }, [open, product]);

  const submit = async () => {
    if (!name.trim()) {
      toast.error("Informe o nome do produto");
      return;
    }

    const parsedMinStock = Number(minStock);
    const parsedInitialQty = Number(initialQty);
    if (Number.isNaN(parsedMinStock) || parsedMinStock < 0) {
      toast.error("Informe um estoque minimo valido");
      return;
    }
    if (!product && (Number.isNaN(parsedInitialQty) || parsedInitialQty < 0)) {
      toast.error("Informe uma quantidade inicial valida");
      return;
    }

    setSaving(true);
    try {
      if (product) {
        await updateProduct({
          ...product,
          name: name.trim(),
          sku: sku.trim() || undefined,
          minStock: parsedMinStock,
        });
      } else {
        await createProduct({
          name: name.trim(),
          sku: sku.trim() || undefined,
          minStock: parsedMinStock,
          quantity: parsedInitialQty,
        });
      }
      toast.success(product ? "Produto atualizado!" : "Produto cadastrado!");
      onOpenChange(false);
    } catch (error) {
      console.error("Erro ao salvar produto:", error);
      toast.error("Nao foi possivel salvar o produto");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!product) return;
    if (!confirm(`Excluir "${product.name}"? Essa acao nao pode ser desfeita.`)) return;

    setSaving(true);
    try {
      await deleteProduct(product.id);
      toast.success("Produto excluido");
      onOpenChange(false);
    } catch (error) {
      console.error("Erro ao excluir produto:", error);
      toast.error("Nao foi possivel excluir o produto");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{product ? "Editar produto" : "Novo produto"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div>
            <Label htmlFor="name">Nome</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Camiseta branca" />
          </div>
          <div>
            <Label htmlFor="sku">Codigo / SKU (opcional)</Label>
            <Input id="sku" value={sku} onChange={(e) => setSku(e.target.value)} placeholder="Ex: CB-001" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            {!product && (
              <div>
                <Label htmlFor="qty">Quantidade inicial</Label>
                <Input id="qty" type="number" min={0} value={initialQty} onChange={(e) => setInitialQty(e.target.value)} />
              </div>
            )}
            <div className={product ? "col-span-2" : ""}>
              <Label htmlFor="min">Estoque minimo</Label>
              <Input id="min" type="number" min={0} value={minStock} onChange={(e) => setMinStock(e.target.value)} />
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          {product ? (
            <Button variant="outline" onClick={remove} className="text-danger hover:text-danger" disabled={saving}>
              Excluir
            </Button>
          ) : <span />}
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Cancelar</Button>
            <Button onClick={submit} disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
