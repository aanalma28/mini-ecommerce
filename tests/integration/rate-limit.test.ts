import { randomUUID } from "node:crypto";

import { afterAll, describe, expect, it } from "vitest";

import { getServiceClient } from "./helpers/clients";
import { integrationEnabled } from "./setup";

const describeDb = integrationEnabled ? describe : describe.skip;

describeDb("rate limit bucket", () => {
  const key = `itest-rate-${randomUUID()}`;

  afterAll(async () => {
    await getServiceClient().from("rate_limit_buckets").delete().eq("key", key);
  });

  it("mengizinkan sampai batas lalu menolak permintaan berikutnya", async () => {
    const supabase = getServiceClient();

    const first = await supabase.rpc("consume_rate_limit", {
      p_key: key,
      p_limit: 2,
      p_window_seconds: 60,
    });
    const second = await supabase.rpc("consume_rate_limit", {
      p_key: key,
      p_limit: 2,
      p_window_seconds: 60,
    });
    const third = await supabase.rpc("consume_rate_limit", {
      p_key: key,
      p_limit: 2,
      p_window_seconds: 60,
    });

    expect(first.error).toBeNull();
    expect(second.error).toBeNull();
    expect(third.error).toBeNull();
    expect(first.data?.[0]?.allowed).toBe(true);
    expect(second.data?.[0]?.allowed).toBe(true);
    expect(third.data?.[0]?.allowed).toBe(false);
    expect(third.data?.[0]?.remaining).toBe(0);
  });
});
