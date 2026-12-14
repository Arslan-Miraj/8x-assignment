export function formatPkr(amount: string | number) {
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    maximumFractionDigits: 0,
  }).format(Number(amount))
}

export function asMoney(amount: string | number) {
  const value = Number(amount)
  return Number.isFinite(value) ? value : 0
}
