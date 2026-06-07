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

function seed() {
  try {
    // Simular dados que serão salvos no localStorage
    const jsonData = JSON.stringify(invoices.map((inv) => ({
      id: crypto.randomUUID(),
      ...inv,
    })));

    console.log("📝 Dados para localStorage:");
    console.log(jsonData);
    console.log("\n📋 Copie e cole este JSON no console do navegador:");
    console.log(
      'localStorage.setItem("nf_invoices", \'' + jsonData + "')"
    );

    // Também salvar em um arquivo JSON para facilitar
    const fs = require("fs");
    const dataWithIds = invoices.map((inv) => ({
      id: crypto.randomUUID(),
      ...inv,
    }));

    fs.writeFileSync(
      join(process.cwd(), "invoices-data.json"),
      JSON.stringify(dataWithIds, null, 2)
    );

    console.log("\n✅ Arquivo invoices-data.json criado!");
    console.log(
      `${dataWithIds.length} notas fiscais prontas para serem adicionadas.`
    );
  } catch (error) {
    console.error("❌ Erro:", error);
    process.exit(1);
  }
}

seed();
