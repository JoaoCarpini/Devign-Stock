import Database from "better-sqlite3";
import { homedir } from "os";
import { join } from "path";
import { mkdirSync } from "fs";

const invoices = [
  // Janeiro 2026
  { number: "2600001", date: "2026-01-05T10:30:00.000Z", total: 1250.50 },
  { number: "2600002", date: "2026-01-12T14:15:00.000Z", total: 3780.00 },
  { number: "2600003", date: "2026-01-20T09:45:00.000Z", total: 890.75 },
  { number: "2600004", date: "2026-01-28T16:20:00.000Z", total: 2150.25 },
  // Fevereiro 2026
  { number: "2600005", date: "2026-02-03T11:00:00.000Z", total: 1560.00 },
  { number: "2600006", date: "2026-02-10T13:30:00.000Z", total: 4200.50 },
  { number: "2600007", date: "2026-02-18T15:45:00.000Z", total: 780.99 },
  { number: "2600008", date: "2026-02-25T10:15:00.000Z", total: 3340.75 },
  // Março 2026
  { number: "2600009", date: "2026-03-05T09:20:00.000Z", total: 2890.00 },
  { number: "2600010", date: "2026-03-12T14:50:00.000Z", total: 5120.50 },
  { number: "2600011", date: "2026-03-22T11:30:00.000Z", total: 1450.25 },
  { number: "2600012", date: "2026-03-29T16:00:00.000Z", total: 3670.00 },
  // Abril 2026
  { number: "2600013", date: "2026-04-08T10:45:00.000Z", total: 2200.75 },
  { number: "2600014", date: "2026-04-15T13:15:00.000Z", total: 4890.50 },
  { number: "2600015", date: "2026-04-23T15:30:00.000Z", total: 1680.00 },
  // Maio 2026
  { number: "2600016", date: "2026-05-06T11:20:00.000Z", total: 3120.25 },
  { number: "2600017", date: "2026-05-14T14:40:00.000Z", total: 5640.00 },
  { number: "2600018", date: "2026-05-20T09:50:00.000Z", total: 2345.75 },
  // Junho 2026 (atual)
  { number: "2600019", date: "2026-06-01T10:00:00.000Z", total: 1890.50 },
  { number: "2600020", date: "2026-06-03T15:25:00.000Z", total: 4320.00 },
];

async function seed() {
  try {
    // Caminho para AppData/Roaming no Windows
    const appDataPath = join(
      homedir(),
      "AppData",
      "Roaming",
      "devign-stock"
    );
    const dbPath = join(appDataPath, "estoque.db");

    console.log(`📂 Banco de dados: ${dbPath}`);
    
    // Criar diretório se não existir
    mkdirSync(appDataPath, { recursive: true });

    const db = new Database(dbPath);

    console.log("Criando tabela invoices se não existir...");
    db.exec(`
      CREATE TABLE IF NOT EXISTS invoices (
        id TEXT PRIMARY KEY,
        invoice_number TEXT NOT NULL,
        date TEXT NOT NULL,
        total REAL NOT NULL
      )
    `);

    console.log("Inserindo notas fiscais de teste...");

    const stmt = db.prepare(
      "INSERT INTO invoices (id, invoice_number, date, total) VALUES (?, ?, ?, ?)"
    );

    for (const invoice of invoices) {
      const id = crypto.randomUUID();
      stmt.run(id, invoice.number, invoice.date, invoice.total);
      console.log(`✓ Inserida NF ${invoice.number}`);
    }

    console.log(`\n✅ ${invoices.length} notas fiscais inseridas com sucesso!`);
    db.close();
  } catch (error) {
    console.error("❌ Erro ao inserir notas:", error);
    process.exit(1);
  }
}

seed();
