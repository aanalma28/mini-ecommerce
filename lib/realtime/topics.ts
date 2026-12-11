import "server-only";

import { createHmac } from "node:crypto";

function secret(): string {
  const value = process.env.ADMIN_JWT_SECRET;

  if (!value) {
    throw new Error("ADMIN_JWT_SECRET belum diisi.");
  }

  return value;
}

function topic(scope: string): string {
  return createHmac("sha256", secret()).update(scope).digest("hex");
}

export function storeRealtimeTopic(storeId: string): string {
  return `store-${topic(`store:${storeId}`)}`;
}

export function platformRealtimeTopic(): string {
  return `platform-${topic("platform")}`;
}
