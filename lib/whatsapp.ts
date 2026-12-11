import { formatIDR } from "@/lib/format";
import type { OrderWithStore } from "@/types/domain";

function addressLine(order: OrderWithStore): string {
  return [
    order.address_line,
    order.village,
    order.district,
    order.city,
    order.province,
    order.postal_code,
  ]
    .filter(Boolean)
    .join(", ");
}

export function buildOrderMessage(order: OrderWithStore): string {
  const storeName = order.stores?.name ?? "Toko";
  const lines: string[] = [`Halo ${storeName}, saya ingin memesan:`, "", `#${order.order_number}`];

  order.order_items.forEach((item, index) => {
    lines.push(
      `${index + 1}. ${item.product_name} x${item.quantity} — ${formatIDR(
        item.unit_price * item.quantity,
      )}`,
    );
  });

  lines.push("");
  lines.push(`Subtotal: ${formatIDR(order.subtotal)}`);

  if (order.shipping_pending) {
    lines.push("Ongkir: dikonfirmasi penjual");
  } else {
    const service = [order.shipping_courier, order.shipping_service]
      .filter(Boolean)
      .join(" ")
      .toUpperCase();
    lines.push(`Ongkir${service ? ` (${service})` : ""}: ${formatIDR(order.shipping_cost)}`);
  }

  lines.push(`Total: ${formatIDR(order.total)}`);
  lines.push("");
  lines.push(`Nama: ${order.customer_name}`);
  lines.push(`No. HP: ${order.customer_phone}`);
  lines.push(`Email: ${order.customer_email}`);
  lines.push(`Alamat: ${addressLine(order)}`);

  if (order.notes) {
    lines.push(`Catatan: ${order.notes}`);
  }

  return lines.join("\n");
}

export function buildWhatsAppUrl(whatsappNumber: string, message: string): string {
  const digits = whatsappNumber.replace(/\D/g, "");

  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildOrderWhatsAppUrl(
  order: OrderWithStore,
): { url: string; message: string } | null {
  if (!order.stores?.whatsapp_number) {
    return null;
  }

  const message = buildOrderMessage(order);

  return {
    url: buildWhatsAppUrl(order.stores.whatsapp_number, message),
    message,
  };
}
