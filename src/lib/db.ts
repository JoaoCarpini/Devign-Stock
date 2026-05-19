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

type TableColumn = {
  name: string;
};

type BackupData = {
  products: Product[];
  movements: Movement[];
};

const DB_FILE_NAME = "estoque.db";
const DB_URL = `sqlite:./${DB_FILE_NAME}`;

let db: Database | null = null;

function notifyChanged() {
  window.dispatchEvent(new CustomEvent("estoque:changed"));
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

  await renameColumnIfNeeded(database, "products", "minStock", "min_stock");
  await renameColumnIfNeeded(database, "movements", "productId", "product_id");
  await renameColumnIfNeeded(database, "movements", "productName", "product_name");

  const movementColumns = await database.select<TableColumn[]>("PRAGMA table_info(movements)");
  console.log("[db:initSchema] colunas movements:", movementColumns.map((column) => column.name));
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
    },
    null,
    2
  );
}

export async function importBackup(json: string): Promise<void> {
  const parsed = JSON.parse(json) as BackupData;
  if (!Array.isArray(parsed.products) || !Array.isArray(parsed.movements)) {
    throw new Error("Arquivo invalido");
  }

  const products = parsed.products.map(assertProduct);
  const movements = parsed.movements.map(assertMovement);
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

    await database.execute("COMMIT");
    notifyChanged();
  } catch (error) {
    await database.execute("ROLLBACK");
    throw error;
  }
}
