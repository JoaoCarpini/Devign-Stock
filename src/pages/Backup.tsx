import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  createDatabaseBackup,
  getDbFilePath,
  restoreDatabaseBackup,
} from "@/lib/db";
import { Download, Upload, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { open, save } from "@tauri-apps/plugin-dialog";
import { downloadDir, join } from "@tauri-apps/api/path";

export default function Backup() {
  const [busy, setBusy] = useState(false);

  const createBackup = async () => {
    setBusy(true);
    try {
      const date = new Date().toISOString().slice(0, 10);
      const defaultPath = await join(await downloadDir(), `backup-estoque-${date}.db`);
      const destinationPath = await save({
        title: "Criar Backup",
        defaultPath,
        filters: [{ name: "Banco SQLite", extensions: ["db"] }],
      });

      if (!destinationPath) return;

      await createDatabaseBackup(destinationPath);
      toast.success("Backup criado com sucesso!");
    } catch (error) {
      console.error("Erro ao criar backup:", error);
      toast.error(error instanceof Error ? error.message : "Nao foi possivel criar o backup");
    } finally {
      setBusy(false);
    }
  };

  const restoreBackup = async () => {
    const currentDbPath = await getDbFilePath();
    const confirmed = confirm(
      `Restaurar um backup substituira o banco atual:\n\n${currentDbPath}\n\nContinuar?`
    );
    if (!confirmed) return;

    setBusy(true);
    try {
      const selectedPath = await open({
        title: "Restaurar Backup",
        multiple: false,
        directory: false,
        filters: [{ name: "Banco SQLite", extensions: ["db"] }],
      });

      if (!selectedPath || Array.isArray(selectedPath)) return;

      await restoreDatabaseBackup(selectedPath);
      console.log("[Backup] refresh executado");
      toast.success("Banco restaurado com sucesso!");
    } catch (error) {
      console.error("Erro ao restaurar backup:", error);
      toast.error(error instanceof Error ? error.message : "Nao foi possivel restaurar o backup");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-3xl font-bold">Backup</h1>
        <p className="text-muted-foreground mt-1">Salve uma copia local do banco SQLite ou restaure um arquivo .db</p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="bg-card border rounded-xl p-6 shadow-[var(--shadow-soft)]">
          <div className="h-12 w-12 rounded-lg bg-primary-soft text-primary flex items-center justify-center mb-3">
            <Download className="h-6 w-6" />
          </div>
          <h3 className="font-semibold text-lg">Criar Backup</h3>
          <p className="text-sm text-muted-foreground mt-1 mb-4">
            Salva uma copia segura do arquivo estoque.db.
          </p>
          <Button onClick={createBackup} size="lg" className="w-full" disabled={busy}>
            {busy ? "Aguarde..." : "Criar Backup"}
          </Button>
        </div>

        <div className="bg-card border rounded-xl p-6 shadow-[var(--shadow-soft)]">
          <div className="h-12 w-12 rounded-lg bg-primary-soft text-primary flex items-center justify-center mb-3">
            <Upload className="h-6 w-6" />
          </div>
          <h3 className="font-semibold text-lg">Restaurar Backup</h3>
          <p className="text-sm text-muted-foreground mt-1 mb-4">
            Seleciona um arquivo .db, valida e substitui o banco atual.
          </p>
          <Button onClick={restoreBackup} size="lg" variant="outline" className="w-full" disabled={busy}>
            {busy ? "Aguarde..." : "Restaurar Backup"}
          </Button>
        </div>
      </div>

      <div className="bg-primary-soft/50 border border-primary/20 rounded-xl p-4 flex gap-3">
        <ShieldCheck className="h-5 w-5 text-primary shrink-0 mt-0.5" />
        <div className="text-sm">
          <p className="font-medium text-primary">Dica de seguranca</p>
          <p className="text-muted-foreground mt-1">
            O backup e local e offline. Feche outras instancias do app antes de restaurar para evitar conflitos.
          </p>
        </div>
      </div>
    </div>
  );
}
