"use client";

import { Clock, Truck } from "lucide-react";
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { cn } from "cn";
import { formatIDR } from "@/lib/format";
import { etdMinDays } from "@/lib/shipping/etd";
import type { ShippingRateOption } from "@/lib/validation/checkout";

type SortMode = "cheapest" | "fastest";

const INITIAL_VISIBLE = 5;

function rateKey(rate: Pick<ShippingRateOption, "courier" | "service">): string {
  return `${rate.courier}|${rate.service}`;
}

/** Deskripsi API kadang hanya kode angka (mis. POS "240"); jangan tampilkan itu. */
function serviceLabel(rate: ShippingRateOption): string {
  const description = rate.description.trim();

  if (
    !description ||
    /^\d+$/.test(description) ||
    description.toLowerCase() === rate.service.toLowerCase()
  ) {
    return rate.service;
  }

  return `${rate.service} · ${description}`;
}

function compareFastest(a: ShippingRateOption, b: ShippingRateOption): number {
  return etdMinDays(a.etd) - etdMinDays(b.etd) || a.cost - b.cost;
}

export function ShippingOptions({
  storeId,
  rates,
  selectedKey,
  onSelect,
}: {
  storeId: string;
  rates: ShippingRateOption[];
  selectedKey: string | null;
  onSelect: (rate: ShippingRateOption) => void;
}) {
  const [sortMode, setSortMode] = useState<SortMode>("cheapest");
  const [courierFilter, setCourierFilter] = useState<string>("all");
  const [expanded, setExpanded] = useState(false);

  const { cheapestKey, fastestKey, couriers } = useMemo(() => {
    const byCost = [...rates].sort((a, b) => a.cost - b.cost);
    const bySpeed = [...rates].sort(compareFastest);
    const courierMap = new Map<string, { name: string; minCost: number }>();

    for (const rate of rates) {
      const current = courierMap.get(rate.courier);

      if (!current || rate.cost < current.minCost) {
        courierMap.set(rate.courier, { name: rate.courierName, minCost: rate.cost });
      }
    }

    const fastest = bySpeed[0];

    return {
      cheapestKey: byCost[0] ? rateKey(byCost[0]) : null,
      // Tanpa estimasi waktu, label "Tercepat" tidak bermakna.
      fastestKey: fastest && Number.isFinite(etdMinDays(fastest.etd)) ? rateKey(fastest) : null,
      couriers: [...courierMap.entries()]
        .map(([code, info]) => ({ code, ...info }))
        .sort((a, b) => a.minCost - b.minCost),
    };
  }, [rates]);

  const activeCourier = couriers.some((courier) => courier.code === courierFilter)
    ? courierFilter
    : "all";

  const sorted = useMemo(() => {
    const filtered =
      activeCourier === "all" ? rates : rates.filter((rate) => rate.courier === activeCourier);

    return [...filtered].sort(
      sortMode === "cheapest" ? (a, b) => a.cost - b.cost || compareFastest(a, b) : compareFastest,
    );
  }, [rates, activeCourier, sortMode]);

  const visible =
    expanded || sorted.length <= INITIAL_VISIBLE
      ? sorted
      : sorted.filter((rate, index) => index < INITIAL_VISIBLE || rateKey(rate) === selectedKey);
  const hiddenCount = sorted.length - visible.length;

  const chipClass = (active: boolean) =>
    cn(
      "inline-flex h-7 shrink-0 items-center gap-1 rounded-full border px-3 text-xs font-medium transition-colors",
      active
        ? "border-primary bg-primary text-primary-foreground"
        : "border-border bg-background hover:bg-muted",
    );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">Pilih pengiriman</p>
        <div className="flex gap-1" role="group" aria-label="Urutkan ongkir">
          <button
            type="button"
            className={chipClass(sortMode === "cheapest")}
            aria-pressed={sortMode === "cheapest"}
            onClick={() => setSortMode("cheapest")}
          >
            Termurah
          </button>
          <button
            type="button"
            className={chipClass(sortMode === "fastest")}
            aria-pressed={sortMode === "fastest"}
            onClick={() => setSortMode("fastest")}
          >
            Tercepat
          </button>
        </div>
      </div>

      {couriers.length > 1 ? (
        <div
          className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1"
          role="group"
          aria-label="Saring kurir"
        >
          <button
            type="button"
            className={chipClass(activeCourier === "all")}
            aria-pressed={activeCourier === "all"}
            onClick={() => setCourierFilter("all")}
          >
            Semua kurir
          </button>
          {couriers.map((courier) => (
            <button
              key={courier.code}
              type="button"
              className={chipClass(activeCourier === courier.code)}
              aria-pressed={activeCourier === courier.code}
              onClick={() => {
                setCourierFilter(courier.code);
                setExpanded(false);
              }}
            >
              {courier.name}
              <span className="opacity-70">· {formatIDR(courier.minCost)}</span>
            </button>
          ))}
        </div>
      ) : null}

      <fieldset id={`shipping-${storeId}`} className="space-y-2">
        <legend className="sr-only">Layanan pengiriman</legend>
        {visible.map((rate) => {
          const key = rateKey(rate);
          const checked = key === selectedKey;

          return (
            <label
              key={key}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors",
                checked ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-muted/50",
              )}
            >
              <input
                type="radio"
                name={`shipping-${storeId}`}
                value={key}
                checked={checked}
                onChange={() => onSelect(rate)}
                className="size-4 shrink-0 accent-primary"
              />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-medium">{rate.courierName}</span>
                  {key === cheapestKey ? <Badge variant="secondary">Termurah</Badge> : null}
                  {key === fastestKey ? <Badge variant="outline">Tercepat</Badge> : null}
                </span>
                <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Truck className="size-3 shrink-0" aria-hidden="true" />
                    {serviceLabel(rate)}
                  </span>
                  {rate.etd ? (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3 shrink-0" aria-hidden="true" />
                      Estimasi {rate.etd}
                    </span>
                  ) : null}
                </span>
              </span>
              <span className="shrink-0 text-sm font-semibold">{formatIDR(rate.cost)}</span>
            </label>
          );
        })}
      </fieldset>

      {hiddenCount > 0 || (expanded && sorted.length > INITIAL_VISIBLE) ? (
        <button
          type="button"
          className="text-sm font-medium text-primary hover:underline"
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? "Tampilkan lebih sedikit" : `Lihat ${hiddenCount} layanan lainnya`}
        </button>
      ) : null}
    </div>
  );
}
