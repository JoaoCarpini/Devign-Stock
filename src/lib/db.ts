import Database from "@tauri-apps/plugin-sql";
import { appDataDir, join } from "@tauri-apps/api/path";
import { copyFile, exists, readFile, remove } from "@tauri-apps/plugin-fs";

export type Product = {
  id: string;
  name: string;
  sku?: string;
  quantity: number;
  minStock: number;
};

export type MovementType = "entrada" | "saida" | "ajuste";

export type Movement = {
  id: string;
  productId: string;
  productName: string;
  type: MovementType;
  quantity: number;
  note?: string;
  date: string;
};

export type Invoice = {
  id: string;
  number: string;
  date: string;
  total: number;
};

type ProductRow = {
  id: string;
  name: string;
  sku: string | null;
  quantity: number;
  min_stock: number;
};

type MovementRow = {
  id: string;
  product_id: string;
  product_name: string;
  type: MovementType;
  quantity: number;
  note: string | null;
  date: string;
};

type InvoiceRow = {
  id: string;
  invoice_number: string;
  date: string;
  total: number;
};

type TableColumn = {
  name: string;
};

type BackupData = {
  products: Product[];
  movements: Movement[];
  invoices: Invoice[];
};

const DB_FILE_NAME = "estoque.db";
const DB_URL = `sqlite:./${DB_FILE_NAME}`;

let db: Database | null = null;

function notifyChanged() {
  window.dispatchEvent(new CustomEvent("estoque:changed"));
}

const INVOICE_STORAGE_KEY = "nf_invoices";

function isTauriAvailable() {
  return (
    typeof window !== "undefined" &&
    typeof (window as any).__TAURI_INVOKE__ === "function"
  );
}

function readLocalInvoices(): Invoice[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(INVOICE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.map((item) => ({
      id: typeof item.id === "string" ? item.id : crypto.randomUUID(),
      number: typeof item.number === "string" ? item.number : "",
      date: typeof item.date === "string" ? item.date : new Date().toISOString(),
      total: typeof item.total === "number" ? item.total : Number(item.total) || 0,
    }));
  } catch {
    return [];
  }
}

function writeLocalInvoices(invoices: Invoice[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(INVOICE_STORAGE_KEY, JSON.stringify(invoices));
}

function assertProduct(value: unknown): Product {
  const product = value as Product;
  if (
    !product ||
    typeof product.id !== "string" ||
    typeof product.name !== "string" ||
    typeof product.quantity !== "number" ||
    typeof product.minStock !== "number"
  ) {
    throw new Error("Produto invalido no arquivo de backup");
  }

  return {
    id: product.id,
    name: product.name,
    sku: product.sku || undefined,
    quantity: product.quantity,
    minStock: product.minStock,
  };
}

function assertMovement(value: unknown): Movement {
  const movement = value as Movement;
  if (
    !movement ||
    typeof movement.id !== "string" ||
    typeof movement.productId !== "string" ||
    typeof movement.productName !== "string" ||
    !["entrada", "saida", "ajuste"].includes(movement.type) ||
    typeof movement.quantity !== "number" ||
    typeof movement.date !== "string"
  ) {
    throw new Error("Movimentacao invalida no arquivo de backup");
  }

  return {
    id: movement.id,
    productId: movement.productId,
    productName: movement.productName,
    type: movement.type,
    quantity: movement.quantity,
    note: movement.note || undefined,
    date: movement.date,
  };
}

function assertInvoice(value: unknown): Invoice {
  const invoice = value as Invoice;
  if (
    !invoice ||
    typeof invoice.id !== "string" ||
    typeof invoice.number !== "string" ||
    typeof invoice.date !== "string" ||
    typeof invoice.total !== "number"
  ) {
    throw new Error("Nota fiscal invalida no arquivo de backup");
  }

  return {
    id: invoice.id,
    number: invoice.number,
    date: invoice.date,
    total: invoice.total,
  };
}

async function hasColumn(database: Database, table: string, column: string) {
  const columns = await database.select<TableColumn[]>(`PRAGMA table_info(${table})`);
  return columns.some((item) => item.name === column);
}

async function renameColumnIfNeeded(
  database: Database,
  table: string,
  from: string,
  to: string
) {
  const hasOld = await hasColumn(database, table, from);
  const hasNew = await hasColumn(database, table, to);
  if (hasOld && !hasNew) {
    await database.execute(`ALTER TABLE ${table} RENAME COLUMN ${from} TO ${to}`);
  }
}

async function initSchema(database: Database) {
  console.log("[db:initSchema] garantindo tabelas SQLite");

  await database.execute(
    `CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      sku TEXT,
      quantity INTEGER NOT NULL DEFAULT 0,
      min_stock INTEGER NOT NULL DEFAULT 0
    )`
  );

  await database.execute(
    `CREATE TABLE IF NOT EXISTS movements (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      type TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      note TEXT,
      date TEXT NOT NULL,
      FOREIGN KEY(product_id) REFERENCES products(id)
    )`
  );

  await database.execute(
    `CREATE TABLE IF NOT EXISTS invoices (
      id TEXT PRIMARY KEY,
      invoice_number TEXT NOT NULL,
      date TEXT NOT NULL,
      total REAL NOT NULL
    )`
  );

  await renameColumnIfNeeded(database, "products", "minStock", "min_stock");
  await renameColumnIfNeeded(database, "movements", "productId", "product_id");
  await renameColumnIfNeeded(database, "movements", "productName", "product_name");

  const movementColumns = await database.select<TableColumn[]>("PRAGMA table_info(movements)");
  const invoiceColumns = await database.select<TableColumn[]>("PRAGMA table_info(invoices)");
  console.log("[db:initSchema] colunas movements:", movementColumns.map((column) => column.name));
  console.log("[db:initSchema] colunas invoices:", invoiceColumns.map((column) => column.name));
}

export async function getDb() {
  if (!db) {
    db = await Database.load(DB_URL);
    await initSchema(db);
  }

  return db;
}

export async function closeDb(): Promise<void> {
  if (!db) return;

  try {
    await db.execute("PRAGMA wal_checkpoint(TRUNCATE)");
  } catch (error) {
    console.warn("[db:closeDb] nao foi possivel executar checkpoint:", error);
  }

  await db.close();
  db = null;
}

export async function reopenDb(): Promise<void> {
  db = null;
  await getDb();
  notifyChanged();
}

export async function getDbFilePath(): Promise<string> {
  return join(await appDataDir(), DB_FILE_NAME);
}

async function getDbSidecarPaths(): Promise<string[]> {
  const dbPath = await getDbFilePath();
  return [`${dbPath}-wal`, `${dbPath}-shm`, `${dbPath}-journal`];
}

async function removeIfExists(path: string) {
  if (await exists(path)) {
    await remove(path);
  }
}

async function validateSqliteFile(path: string): Promise<void> {
  const bytes = await readFile(path);
  const header = new TextDecoder().decode(bytes.slice(0, 16));
  if (header !== "SQLite format 3\0") {
    throw new Error("Arquivo selecionado nao e um banco SQLite valido");
  }

  const tempName = `restore-validate-${Date.now()}.db`;
  const tempPath = await join(await appDataDir(), tempName);
  await removeIfExists(tempPath);
  await copyFile(path, tempPath);

  const validationDb = await Database.load(`sqlite:./${tempName}`);
  try {
    const rows = await validationDb.select<Array<{ integrity_check: string }>>(
      "PRAGMA integrity_check"
    );
    if (rows[0]?.integrity_check !== "ok") {
      throw new Error("Falha no integrity_check do SQLite");
    }
  } finally {
    await validationDb.close();
    await removeIfExists(tempPath);
  }
}

export async function createDatabaseBackup(destinationPath: string): Promise<void> {
  const dbPath = await getDbFilePath();
  await closeDb();

  try {
    await copyFile(dbPath, destinationPath);
    console.log("[Backup] backup criado", { origem: dbPath, destino: destinationPath });
  } finally {
    await getDb();
  }
}

export async function restoreDatabaseBackup(sourcePath: string): Promise<void> {
  console.log("[Backup] restauracao iniciada", sourcePath);
  await validateSqliteFile(sourcePath);

  const dbPath = await getDbFilePath();
  if (sourcePath.toLowerCase() === dbPath.toLowerCase()) {
    throw new Error("O arquivo selecionado ja e o banco atual");
  }

  await closeDb();

  try {
    for (const sidecarPath of await getDbSidecarPaths()) {
      await removeIfExists(sidecarPath);
    }

    await copyFile(sourcePath, dbPath);
    await reopenDb();
    console.log("[Backup] banco restaurado", { origem: sourcePath, destino: dbPath });
  } catch (error) {
    db = null;
    throw error;
  }
}

export async function getProducts(): Promise<Product[]> {
  const database = await getDb();
  const rows = await database.select<ProductRow[]>(
    "SELECT id, name, sku, quantity, min_stock FROM products ORDER BY name ASC"
  );

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    sku: row.sku ?? undefined,
    quantity: row.quantity,
    minStock: row.min_stock,
  }));
}

export async function createProduct(product: Omit<Product, "id">): Promise<Product> {
  const database = await getDb();
  const id = crypto.randomUUID();

  await database.execute(
    "INSERT INTO products (id, name, sku, quantity, min_stock) VALUES (?, ?, ?, ?, ?)",
    [id, product.name, product.sku ?? null, product.quantity, product.minStock]
  );

  const created = { id, ...product };
  notifyChanged();
  return created;
}

export async function updateProduct(product: Product): Promise<Product> {
  const database = await getDb();

  await database.execute(
    "UPDATE products SET name = ?, sku = ?, quantity = ?, min_stock = ? WHERE id = ?",
    [product.name, product.sku ?? null, product.quantity, product.minStock, product.id]
  );

  notifyChanged();
  return product;
}

export async function upsertProduct(
  product: Omit<Product, "id"> & { id?: string }
): Promise<Product> {
  if (product.id) {
    return updateProduct(product as Product);
  }

  return createProduct(product);
}

export async function deleteProduct(id: string): Promise<void> {
  const database = await getDb();

  await database.execute("DELETE FROM movements WHERE product_id = ?", [id]);
  await database.execute("DELETE FROM products WHERE id = ?", [id]);
  notifyChanged();
}

export async function createInvoice(invoice: Omit<Invoice, "id">): Promise<Invoice> {
  if (!isTauriAvailable()) {
    const id = crypto.randomUUID();
    const created: Invoice = { id, ...invoice };
    const invoices = readLocalInvoices();
    invoices.unshift(created);
    writeLocalInvoices(invoices);
    notifyChanged();
    return created;
  }

  const database = await getDb();
  const id = crypto.randomUUID();

  await database.execute(
    "INSERT INTO invoices (id, invoice_number, date, total) VALUES (?, ?, ?, ?)",
    [id, invoice.number, invoice.date, invoice.total]
  );

  const created = { id, ...invoice };
  notifyChanged();
  return created;
}

export async function getInvoices(): Promise<Invoice[]> {
  if (!isTauriAvailable()) {
    return readLocalInvoices().sort((a, b) => b.date.localeCompare(a.date));
  }

  const database = await getDb();
  const rows = await database.select<InvoiceRow[]>(
    "SELECT id, invoice_number, date, total FROM invoices ORDER BY date DESC"
  );

  return rows.map((row) => ({
    id: row.id,
    number: row.invoice_number,
    date: row.date,
    total: row.total,
  }));
}

export async function addMovement(
  movement: Omit<Movement, "id" | "productName" | "date">
): Promise<Movement> {
  const database = await getDb();
  console.log("[db:addMovement] movimentacao recebida:", movement);

  if (!["entrada", "saida", "ajuste"].includes(movement.type)) {
    throw new Error("Tipo de movimentacao invalido");
  }

  console.log(
    "[db:addMovement] SQL select produto:",
    "SELECT id, name, sku, quantity, min_stock FROM products WHERE id = ?",
    [movement.productId]
  );
  const rows = await database.select<ProductRow[]>(
    "SELECT id, name, sku, quantity, min_stock FROM products WHERE id = ?",
    [movement.productId]
  );
  console.log("[db:addMovement] retorno select produto:", rows);

  const product = rows[0];
  if (!product) {
    throw new Error("Produto nao encontrado");
  }

  let nextQuantity = product.quantity;
  if (movement.type === "entrada") {
    nextQuantity += movement.quantity;
  } else if (movement.type === "saida") {
    nextQuantity -= movement.quantity;
  } else {
    nextQuantity = movement.quantity;
  }

  if (nextQuantity < 0) {
    throw new Error("Quantidade nao pode ficar negativa");
  }

  const id = crypto.randomUUID();
  const date = new Date().toISOString();

  const created = {
    id,
    productId: movement.productId,
    productName: product.name,
    type: movement.type,
    quantity: movement.quantity,
    note: movement.note,
    date,
  };

  try {
    console.log("[db:addMovement] SQL update produto:", "UPDATE products SET quantity = ? WHERE id = ?", [
      nextQuantity,
      movement.productId,
    ]);
    await database.execute("UPDATE products SET quantity = ? WHERE id = ?", [
      nextQuantity,
      movement.productId,
    ]);

    console.log(
      "[db:addMovement] SQL insert movement:",
      "INSERT INTO movements (id, product_id, product_name, type, quantity, note, date) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [
        id,
        movement.productId,
        product.name,
        movement.type,
        movement.quantity,
        movement.note ?? null,
        date,
      ]
    );
    await database.execute(
      "INSERT INTO movements (id, product_id, product_name, type, quantity, note, date) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [
        id,
        movement.productId,
        product.name,
        movement.type,
        movement.quantity,
        movement.note ?? null,
        date,
      ]
    );

    console.log("[db:addMovement] movimentacao criada:", created);
    notifyChanged();
    return created;
  } catch (error) {
    console.error("[db:addMovement] erro ao inserir movimentacao:", error);
    throw error;
  }
}

export async function getMovements(): Promise<Movement[]> {
  const database = await getDb();
  console.log(
    "[db:getMovements] SQL select movements:",
    "SELECT id, product_id, product_name, type, quantity, note, date FROM movements ORDER BY date DESC"
  );
  const rows = await database.select<MovementRow[]>(
    "SELECT id, product_id, product_name, type, quantity, note, date FROM movements ORDER BY date DESC"
  );
  console.log("[db:getMovements] retorno select movements:", rows);

  const movements = rows.map((row) => ({
    id: row.id,
    productId: row.product_id,
    productName: row.product_name,
    type: row.type,
    quantity: row.quantity,
    note: row.note ?? undefined,
    date: row.date,
  }));
  console.log("[db:getMovements] movements normalizados:", movements);
  return movements;
}

export async function exportBackup() {
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      products: await getProducts(),
      movements: await getMovements(),
      invoices: await getInvoices(),
    },
    null,
    2
  );
}

export async function importBackup(json: string): Promise<void> {
  const parsed = JSON.parse(json) as BackupData;
  if (
    !Array.isArray(parsed.products) ||
    !Array.isArray(parsed.movements) ||
    !Array.isArray(parsed.invoices)
  ) {
    throw new Error("Arquivo invalido");
  }

  const products = parsed.products.map(assertProduct);
  const movements = parsed.movements.map(assertMovement);
  const invoices = parsed.invoices.map(assertInvoice);
  const database = await getDb();

  await database.execute("BEGIN TRANSACTION");
  try {
    await database.execute("DELETE FROM movements");
    await database.execute("DELETE FROM products");

    for (const product of products) {
      await database.execute(
        "INSERT INTO products (id, name, sku, quantity, min_stock) VALUES (?, ?, ?, ?, ?)",
        [product.id, product.name, product.sku ?? null, product.quantity, product.minStock]
      );
    }

    for (const movement of movements) {
      await database.execute(
        "INSERT INTO movements (id, product_id, product_name, type, quantity, note, date) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [
          movement.id,
          movement.productId,
          movement.productName,
          movement.type,
          movement.quantity,
          movement.note ?? null,
          movement.date,
        ]
      );
    }

    await database.execute("DELETE FROM invoices");
    for (const invoice of invoices) {
      await database.execute(
        "INSERT INTO invoices (id, invoice_number, date, total) VALUES (?, ?, ?, ?)",
        [invoice.id, invoice.number, invoice.date, invoice.total]
      );
    }

    await database.execute("COMMIT");
    notifyChanged();
  } catch (error) {
    await database.execute("ROLLBACK");
    throw error;
  }
}
