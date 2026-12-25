export function formatMoney(amount: number, currency = "TND"): string {
  return `${amount.toFixed(2)} ${currency}`;
}
