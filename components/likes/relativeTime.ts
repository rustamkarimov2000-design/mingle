/** Как давно поставлен лайк: «только что», «5 мин назад», «3 ч назад», «2 дн назад», дальше дата. Тот же текст, что и на прежней странице. */
export function formatRelativeTime(dateStr: string): string {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diffMs / 60000);

  if (minutes < 1) return "только что";
  if (minutes < 60) return minutes + " мин назад";

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours + " ч назад";

  const days = Math.floor(hours / 24);
  if (days < 7) return days + " дн назад";

  return new Date(dateStr).toLocaleDateString("ru-RU");
}