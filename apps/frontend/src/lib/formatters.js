export function formatCurrency(value, currency = "USD") {
  const numericValue = Number(value || 0);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: numericValue >= 100 ? 2 : 4
  }).format(numericValue);
}

export function formatNumber(value, options = {}) {
  const numericValue = Number(value || 0);
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 4,
    ...options
  }).format(numericValue);
}

export function shortAddress(address) {
  if (!address) {
    return "Not connected";
  }

  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

