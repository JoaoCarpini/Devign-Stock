import { useEffect, useState, type FormEvent } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { addMovement, type MovementType, type Product } from "@/lib/db";
import { toast } from "sonner";
import { ArrowDownToLine, ArrowUpFromLine, Settings2 } from "lucide-react";

type Props = {
  product: Product | null;
  initialType?: MovementType;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export default function MovementDialog({ product, initialType = "entrada", open, onOpenChange }: Props) {
  console.log("[MovementDialog] render", { open, productId: product?.id, initialType });
  console.log("[MovementDialog] product recebido:", product);

  const [type, setType] = useState<MovementType>(initialType);
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setType(initialType);
      setQuantity("");
      setNote("");
    }
  }, [initialType, open]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    event.stopPropagation();
    console.log("[MovementDialog] submit iniciado");

    if (!product) {
      console.log("[MovementDialog] submit bloqueado: produto ausente");
      toast.error("Produto nao encontrado");
      return;
    }

    const qty = Number(quantity);
    const data = {
      productId: product.id,
      type,
      quantity: qty,
      note: note.trim() || undefined,
    };
    console.log("[MovementDialog] dados:", data);

    if (!qty || qty < 0) {
      console.log("[MovementDialog] submit bloqueado: quantidade invalida", quantity);
      toast.error("Informe uma quantidade valida");
      return;
    }

    setSaving(true);
    try {
      console.log("[MovementDialog] antes addMovement");
      const created = await addMovement(data);
      console.log("[MovementDialog] depois addMovement", created);
      console.log("[MovementDialog] movimento concluido", created);
      toast.success(
        type === "entrada" ? "Entrada registrada!" :
        type === "saida" ? "Saida registrada!" : "Estoque ajustado!"
      );
      onOpenChange(false);
    } catch (error) {
      console.error("[MovementDialog] erro ao registrar movimentacao:", error);
      toast.error(error instanceof Error ? error.message : "Erro ao registrar movimentacao");
    } finally {
      setSaving(false);
    }
  };

  const typeBtn = (t: MovementType, label: string, Icon: typeof ArrowDownToLine, classes: string) => (
    <button
      type="button"
      onClick={() => setType(t)}
      className={`flex-1 flex flex-col items-center gap-1 p-3 rounded-lg border-2 transition-all ${
        type === t ? classes : "border-border bg-card hover:border-muted-foreground/30"
      }`}
    >
      <Icon className="h-5 w-5" />
      <span className="text-sm font-medium">{label}</span>
    </button>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Movimentar: {product?.name}</DialogTitle>
        </DialogHeader>

        <form onSubmit={submit}>
          <div className="space-y-5 py-2">
            <div>
              <Label className="mb-2 block">Tipo</Label>
              <div className="flex gap-2">
                {typeBtn("entrada", "Entrada", ArrowDownToLine, "border-success bg-success-soft text-success")}
                {typeBtn("saida", "Saida", ArrowUpFromLine, "border-danger bg-danger-soft text-danger")}
                {typeBtn("ajuste", "Ajuste", Settings2, "border-primary bg-primary-soft text-primary")}
              </div>
            </div>

            <div>
              <Label htmlFor="qty">
                {type === "ajuste" ? "Nova quantidade total" : "Quantidade"}
              </Label>
              <Input
                id="qty"
                type="number"
                min={0}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="0"
                className="text-lg h-12"
                autoFocus
              />
              {product && (
                <p className="text-xs text-muted-foreground mt-1">
                  Estoque atual: {product.quantity}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="note">Observacao (opcional)</Label>
              <Textarea
                id="note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ex: Compra do fornecedor X"
                rows={2}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={saving}
              onClick={() => console.log("[MovementDialog] clique confirmar")}
            >
              {saving ? "Salvando..." : "Confirmar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
