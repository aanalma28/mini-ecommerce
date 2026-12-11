import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ProductForm } from "@/components/admin/product-form";
import { Button } from "@/components/ui/button";
import { requireSeller } from "@/lib/auth/context";
import { listCategories } from "@/lib/repositories/categories";

export const metadata: Metadata = {
  title: "Tambah Produk",
  robots: { index: false, follow: false },
};

export default async function NewProductPage() {
  await requireSeller();
  const categories = await listCategories();

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <Button asChild variant="ghost" size="icon-sm">
          <Link href="/admin/products" aria-label="Kembali ke daftar produk">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <div>
          <p className="text-sm text-muted-foreground">Katalog</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Tambah produk</h1>
        </div>
      </div>

      <ProductForm
        mode="create"
        categories={categories.map((category) => ({
          id: category.id,
          name: category.name,
        }))}
      />
    </div>
  );
}
