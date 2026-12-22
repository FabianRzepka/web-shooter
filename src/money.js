// Credits with thousands separators. Millions collapse to two decimals when space is short.
export function credits(n, compact = false) {
  const value = Math.round(Number(n) || 0);
  if (compact && Math.abs(value) >= 1e6)
    return (
      (value / 1e6).toLocaleString("en-US", { maximumFractionDigits: 2 }) +
      "M cr"
    );
  return value.toLocaleString("en-US") + " cr";
}
