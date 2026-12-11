import { ImageIcon, Store } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { AddToCartButton } from "@/components/store/add-to-cart-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { productToCartItem } from "@/lib/cart/product";
import { formatIDR } from "@/lib/format";
import type { PublicProduct } from "@/types/domain";

export function ProductCard({ product }: { product: PublicProduct }) {
  const item = productToCartItem(product);
  const store = product.stores;
  const images = [...(product.product_images ?? [])].sort((a, b) => {
    if (a.is_primary !== b.is_primary) {
      return a.is_primary ? -1 : 1;
    }

    return a.sort_order - b.sort_order;
  });
  const image = images[0] ?? null;
  const href = store ? `/toko/${store.slug}/produk/${product.slug}` : `/produk/${product.slug}`;

  return (
    <Card className="h-full overflow-hidden">
      <Link href={href} aria-label={`Lihat ${product.name}`} className="group block">
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
          {image ? (
            <Image
              src={image.url}
              alt={image.alt_text ?? product.name}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground">
              <ImageIcon className="size-8" aria-hidden="true" />
            </div>
          )}
          {product.stock <= 0 ? (
            <Badge variant="destructive" className="absolute top-2 left-2">
              Stok habis
            </Badge>
          ) : null}
        </div>
      </Link>

      <CardContent className="space-y-3">
        <div>
          {store ? (
            <Link
              href={`/toko/${store.slug}`}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <Store className="size-3" aria-hidden="true" />
              {store.name}
            </Link>
          ) : null}
          <Link href={href} className="mt-1 block">
            <h2 className="line-clamp-2 text-sm font-medium">{product.name}</h2>
          </Link>
        </div>

        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="font-semibold">{formatIDR(product.price)}</p>
            {product.compare_at_price ? (
              <p className="text-xs text-muted-foreground line-through">
                {formatIDR(product.compare_at_price)}
              </p>
            ) : null}
          </div>
          <AddToCartButton item={item} label="Tambah" />
        </div>
      </CardContent>
    </Card>
  );
}
