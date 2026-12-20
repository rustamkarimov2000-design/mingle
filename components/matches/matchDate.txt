/** Подпись «Мэтч вчера» и т. п. по настоящей дате мэтча (matches.created_at). Нет даты — подписи нет. */
export function formatMatchDate(iso: string | null | undefined): string | undefined {
  if (!iso) return undefined;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return undefined;
  const days = Math.floor((Date.now() - t) / 86400000);
  if (days <= 0) return "Мэтч сегодня";
  if (days === 1) return "Мэтч вчера";
  if (days < 7) return "Мэтч " + days + " дн. назад";
  if (days < 30) return "Мэтч " + Math.floor(days / 7) + " нед. назад";
  return "Мэтч " + new Date(t).toLocaleDateString("ru-RU");
}

/** Мэтч новее двух суток — на карточке метка «Новый» */
export function isNewMatch(iso: string | null | undefined): boolean {
  if (!iso) return false;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return false;
  return Date.now() - t < 2 * 86400000;
}