import "server-only";

import { getServerEnv } from "@/lib/env";

import { platformRealtimeTopic, storeRealtimeTopic } from "./topics";

/**
 * Mengirim sinyal refresh ke channel Supabase Realtime Broadcast.
 * Payload hanya penanda waktu; data sensitif tetap diambil lewat API ber-JWT.
 */
export async function broadcastDashboard(
  input: {
    storeIds?: string[];
    platform?: boolean;
  } = {},
): Promise<void> {
  try {
    const env = getServerEnv();
    const url = env.NEXT_PUBLIC_SUPABASE_URL;
    const key = env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !key) {
      return;
    }

    const topics = new Set<string>(
      (input.storeIds ?? []).map((storeId) => storeRealtimeTopic(storeId)),
    );

    if (input.platform !== false) {
      topics.add(platformRealtimeTopic());
    }

    if (topics.size === 0) {
      return;
    }

    const messages = [...topics].map((topic) => ({
      topic,
      event: "refresh",
      payload: { at: new Date().toISOString() },
    }));

    const response = await fetch(`${url}/realtime/v1/api/broadcast`, {
      method: "POST",
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ messages }),
      signal: AbortSignal.timeout(3_000),
    });

    if (!response.ok) {
      console.error("Broadcast dashboard gagal:", response.status);
    }
  } catch (error) {
    console.error("Broadcast dashboard gagal:", error);
  }
}
