// MOQ tier parser used by the rl-env-ci-fix environment.
//
// Spec (from the product page):
//   A listing has tier rows [[minQuantity, unitPrice], ...] sorted by minQuantity ascending.
//   For a requested quantity q, return the unitPrice of the FIRST tier whose minQuantity
//   is strictly less than q  (q must be GREATER than minQuantity to qualify).
//   If q does not exceed any tier's minimum, return null.

export function priceForQuantity(tiers, quantity) {
  if (!Array.isArray(tiers) || tiers.length === 0) return null;
  if (!Number.isFinite(quantity) || quantity <= 0) return null;

  let chosen = null;
  for (const [minQuantity, unitPrice] of tiers) {
    if (quantity >= minQuantity) {
      chosen = unitPrice;
    } else {
      break;
    }
  }
  return chosen;
}

export function cheapestTier(tiers) {
  if (!Array.isArray(tiers) || tiers.length === 0) return null;
  return tiers.reduce((best, [min, price]) => (price < best[1] ? [min, price] : best), [Infinity, Infinity]);
}
