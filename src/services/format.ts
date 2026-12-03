/** French display formatting (fr-FR, Paris time). */

const TIME_ZONE = 'Europe/Paris';

export function formatPrice(value: number, currency: string): string {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency }).format(value);
}

export function formatNumber(value: number, maximumFractionDigits = 2): string {
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits }).format(value);
}

/** "16 novembre 2026" */
export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: TIME_ZONE }).format(
    new Date(iso),
  );
}

/** "6 décembre 2026 à 00:00" (Paris time) */
export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: TIME_ZONE,
  }).format(new Date(iso));
}

/**
 * End of an offer, phrased without ambiguity: an end at 00:00 (Paris) means the
 * offer covers the whole previous day, e.g. "5 décembre 2026 inclus".
 */
export function formatOfferEnd(iso: string): string {
  const date = new Date(iso);
  const parts = new Intl.DateTimeFormat('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: TIME_ZONE,
  }).formatToParts(date);
  const hour = parts.find((p) => p.type === 'hour')?.value;
  const minute = parts.find((p) => p.type === 'minute')?.value;
  if (hour === '00' && minute === '00') {
    const lastDay = new Date(date.getTime() - 60_000);
    return `${new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: TIME_ZONE }).format(lastDay)} inclus`;
  }
  return formatDateTime(iso);
}

/** Capitalises the first letter (dataset labels are often lowercase). */
export function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase('fr-FR') + text.slice(1);
}

/** "1 avis" / "6 927 avis" style pluralisation helper. */
export function plural(count: number, singular: string, pluralForm: string): string {
  return `${formatNumber(count, 0)} ${count > 1 ? pluralForm : singular}`;
}
