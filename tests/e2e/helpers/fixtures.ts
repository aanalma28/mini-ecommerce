import { randomUUID } from "node:crypto";

import { hash } from "bcryptjs";
import { config as loadEnv } from "dotenv";
import { Client } from "pg";

loadEnv({ path: ".env.local", quiet: true });

export const E2E_PASSWORD = "E2e1234!";

export type E2eSeller = {
  email: string;
  storeId: string;
  slug: string;
  productId: string;
  productSlug: string;
  productName: string;
};

export type E2eSuperadmin = {
  email: string;
};

export function e2eEnabled(): boolean {
  return process.env.ALLOW_DB_TESTS === "1" && Boolean(process.env.SUPABASE_DB_URL);
}

export async function connectTestDb(): Promise<Client> {
  const db = new Client({
    connectionString: process.env.SUPABASE_DB_URL,
    ssl: { rejectUnauthorized: false },
  });
  await db.connect();

  return db;
}

export function makeRunId(prefix = "e2e-s9"): string {
  return `${prefix}-${Date.now()}-${randomUUID().slice(0, 6)}`;
}

export async function createE2eSeller(
  db: Client,
  runId: string,
  options: {
    approve?: boolean;
    suffix?: string;
    productName?: string;
    price?: number;
    stock?: number;
  } = {},
): Promise<E2eSeller> {
  const suffix = options.suffix ?? "seller";
  const email = `${runId}-${suffix}@itest.local`;
  const slug = `${runId}-${suffix}`;
  const productName = options.productName ?? `Produk ${suffix}`;
  const productSlug = `${runId}-${suffix}-produk`;
  const passwordHash = await hash(E2E_PASSWORD, 12);
  const { rows } = await db.query(
    `select public.register_seller($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) as id`,
    [
      `Seller ${suffix}`,
      email,
      passwordHash,
      `Toko ${suffix}`,
      slug,
      "628111111111",
      "1571",
      "Jakarta Pusat",
      "DKI Jakarta",
      "10110",
      `Jl. ${runId}`,
    ],
  );
  const storeId = rows[0].id as string;

  if (options.approve !== false) {
    await db.query(
      `select public.set_store_status($1,'active',(select id from public.admins where role='superadmin' limit 1))`,
      [storeId],
    );
  }

  const { rows: products } = await db.query(
    `insert into public.products (store_id,name,slug,price,stock,weight_grams,status,description)
     values ($1,$2,$3,$4,$5,500,'active',$6) returning id`,
    [
      storeId,
      productName,
      productSlug,
      options.price ?? 25_000,
      options.stock ?? 10,
      "Produk untuk pengujian E2E S9.",
    ],
  );

  return {
    email,
    storeId,
    slug,
    productId: products[0].id as string,
    productSlug,
    productName,
  };
}

export async function createE2eSuperadmin(db: Client, runId: string): Promise<E2eSuperadmin> {
  const email = `${runId}-super@itest.local`;
  const passwordHash = await hash(E2E_PASSWORD, 12);

  await db.query(
    `insert into public.admins (email,password_hash,full_name,role,is_active)
     values ($1,$2,'Superadmin E2E','superadmin',true)`,
    [email, passwordHash],
  );

  return { email };
}

export async function cleanupE2e(db: Client, runId: string): Promise<void> {
  const emails = [`${runId}-%`];

  await db.query(
    `delete from public.orders where store_id in (select id from public.stores where slug like $1)`,
    [`${runId}%`],
  );
  await db.query(`delete from public.stores where slug like $1`, [`${runId}%`]);

  for (const pattern of emails) {
    await db.query(
      `delete from public.auth_attempts where identifier_hash in (
        select encode(digest(lower(email),'sha256'),'hex') from public.admins where email like $1
      )`,
      [pattern],
    );
    await db.query(`delete from public.admins where email like $1`, [pattern]);
  }

  await db.query(`delete from public.postal_codes where village like $1`, [`${runId}%`]);
}
