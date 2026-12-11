"use client";

import type { RealtimeChannel } from "@supabase/supabase-js";
import { Wifi, WifiOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type ConnectionStatus = "connecting" | "live" | "polling";

export function RealtimeRefresher() {
  const router = useRouter();
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const refreshTimer = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    let channel: RealtimeChannel | null = null;
    let interval: number | null = null;

    function scheduleRefresh() {
      if (refreshTimer.current) {
        window.clearTimeout(refreshTimer.current);
      }

      refreshTimer.current = window.setTimeout(() => {
        router.refresh();
      }, 500);
    }

    async function start() {
      let topic: string | null = null;

      try {
        const response = await fetch("/api/admin/realtime-token");

        if (response.ok) {
          const body = (await response.json()) as { topic?: string };
          topic = body.topic ?? null;
        }
      } catch {
        // Fallback polling.
      }

      if (!active) {
        return;
      }

      if (topic) {
        try {
          const supabase = getSupabaseBrowserClient();
          channel = supabase.channel(topic, {
            config: { broadcast: { self: false } },
          });
          channel.on("broadcast", { event: "refresh" }, scheduleRefresh);
          channel.subscribe((state) => {
            if (!active) {
              return;
            }

            setStatus(state === "SUBSCRIBED" ? "live" : "polling");
          });
        } catch {
          setStatus("polling");
        }
      } else {
        setStatus("polling");
      }

      interval = window.setInterval(() => {
        router.refresh();
      }, 15_000);
    }

    void start();

    return () => {
      active = false;

      if (channel) {
        getSupabaseBrowserClient().removeChannel(channel);
      }

      if (interval) {
        window.clearInterval(interval);
      }

      if (refreshTimer.current) {
        window.clearTimeout(refreshTimer.current);
      }
    };
  }, [router]);

  return (
    <Badge variant={status === "live" ? "default" : "secondary"} className="gap-1">
      {status === "live" ? (
        <Wifi className="size-3" aria-hidden="true" />
      ) : (
        <WifiOff className="size-3" aria-hidden="true" />
      )}
      {status === "connecting" ? "Menghubungkan" : status === "live" ? "Live" : "Polling"}
    </Badge>
  );
}
