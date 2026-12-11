import { randomUUID } from "node:crypto";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { broadcastDashboard } from "@/lib/realtime/broadcast";
import { storeRealtimeTopic } from "@/lib/realtime/topics";
import { getAnonClient } from "./helpers/clients";
import { integrationEnabled } from "./setup";

const describeDb = integrationEnabled ? describe : describe.skip;

describeDb("realtime dashboard broadcast", () => {
  const storeId = randomUUID();
  let client: ReturnType<typeof getAnonClient>;

  beforeAll(() => {
    client = getAnonClient();
  });

  afterAll(async () => {
    await client?.removeAllChannels();
  });

  it("mengirim sinyal refresh ke channel toko", async () => {
    const topic = storeRealtimeTopic(storeId);
    const channel = client.channel(topic, {
      config: { broadcast: { self: false } },
    });
    const received = new Promise<{ at?: string }>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Broadcast timeout")), 15_000);

      channel.on("broadcast", { event: "refresh" }, (payload) => {
        clearTimeout(timer);
        resolve(payload.payload as { at?: string });
      });
    });

    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Subscribe timeout")), 15_000);

      channel.subscribe((status) => {
        if (status === "SUBSCRIBED") {
          clearTimeout(timer);
          resolve();
        }

        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          clearTimeout(timer);
          reject(new Error(`Realtime ${status}`));
        }
      });
    });

    await broadcastDashboard({ storeIds: [storeId], platform: false });
    const payload = await received;

    expect(payload.at).toBeTruthy();
    await client.removeChannel(channel);
  });
});
