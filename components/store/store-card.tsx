import { MapPin, Store as StoreIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Card, CardContent } from "@/components/ui/card";
import type { Store } from "@/types/domain";

export function StoreCard({ store }: { store: Store }) {
  return (
    <Card className="h-full">
      <CardContent className="space-y-3 pt-4">
        <div className="flex items-start gap-3">
          {store.logo_url ? (
            <span className="relative size-12 shrink-0 overflow-hidden rounded-xl">
              <Image
                src={store.logo_url}
                alt={`Logo ${store.name}`}
                fill
                sizes="48px"
                className="object-cover"
              />
            </span>
          ) : (
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-muted">
              <StoreIcon className="size-5" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0">
            <Link href={`/toko/${store.slug}`} className="font-medium hover:underline">
              {store.name}
            </Link>
            <p className="line-clamp-2 text-sm text-muted-foreground">
              {store.tagline ?? store.description ?? "Toko di Mini E-Commerce"}
            </p>
          </div>
        </div>

        {store.origin_city || store.origin_province ? (
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="size-3" aria-hidden="true" />
            {[store.origin_city, store.origin_province].filter(Boolean).join(", ")}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
