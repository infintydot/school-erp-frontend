/** Opens WhatsApp with a message ready to send. Null when the number cannot be used. */
export function whatsappLink(phone: string | null | undefined, message: string): string | null {
  const digits = (phone ?? '').replace(/\D/g, '').replace(/^0+/, '');
  if (digits.length < 10) return null;
  // Numbers saved without a country code are Indian mobile numbers.
  const number = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
