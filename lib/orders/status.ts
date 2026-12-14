import type { OrderStatus } from "@/types/domain";

/** Label status pesanan untuk pembeli. */
export const BUYER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Menunggu",
  whatsapp_sent: "Menunggu konfirmasi penjual",
  confirmed: "Dikonfirmasi",
  processing: "Diproses",
  shipped: "Dikirim",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

/** Kelas warna badge per status (tanpa bergantung varian Badge). */
export const BUYER_STATUS_TONE: Record<OrderStatus, string> = {
  pending: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  whatsapp_sent: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  confirmed: "bg-sky-500/10 text-sky-700 dark:text-sky-400",
  processing: "bg-sky-500/10 text-sky-700 dark:text-sky-400",
  shipped: "bg-violet-500/10 text-violet-700 dark:text-violet-400",
  completed: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  cancelled: "bg-destructive/10 text-destructive",
};

export function buyerStatusLabel(status: string): string {
  return BUYER_STATUS_LABEL[status as OrderStatus] ?? status;
}

export function buyerStatusTone(status: string): string {
  return BUYER_STATUS_TONE[status as OrderStatus] ?? "bg-muted text-muted-foreground";
}
