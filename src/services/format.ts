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

/** Capitalises the first letter (dataset labels are often lowercase). */
export function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase('fr-FR') + text.slice(1);
}

/** "1 avis" / "6 927 avis" style pluralisation helper. */
export function plural(count: number, singular: string, pluralForm: string): string {
  return `${formatNumber(count, 0)} ${count > 1 ? pluralForm : singular}`;
}
