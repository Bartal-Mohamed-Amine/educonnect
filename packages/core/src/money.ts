import { locale } from './i18n';

/** « 6 270 € » en français, « €6,270 » en anglais. */
export const money = (n: number, currency: string): string =>
  new Intl.NumberFormat(locale(), { style: 'currency', currency, maximumFractionDigits: 0, currencyDisplay: 'narrowSymbol' }).format(n);
