import { balances } from "./payments.js";

export function tripPerformance(trip, expenseTotalPaise) {
  if (trip.status !== "completed") return null;
  const { agreedPaise, paidPaise, balancePaise } = balances(trip);
  const distances = [trip.loadedKm, trip.additionalKm];
  const totalKm = distances.every(n => Number.isFinite(n) && n >= 0) ? distances[0] + distances[1] : null;
  const rate = totalKm > 0 ? Math.round(agreedPaise / totalKm) : null;
  return { estimatedCostPaise: trip.quoteSnapshot?.breakdown.costPaise ?? null,
    agreedPaise, paidPaise, balancePaise, expenseTotalPaise,
    recordedExpenseSurplusPaise: agreedPaise - expenseTotalPaise,
    plannedTotalKm: totalKm, revenuePerKmPaise: Number.isSafeInteger(rate) ? rate : null };
}
