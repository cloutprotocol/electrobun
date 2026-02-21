/* ------------------------------------------------------------------ */
/*  Client-side smart defaults (mirrors Bun-side defaults.ts)           */
/*  Used for instant UI pre-population before orchestrator responds     */
/* ------------------------------------------------------------------ */

import type { DataPoint } from "../../shared/types";

export function defaultSentiment(dp: DataPoint): "bullish" | "bearish" | "neutral" {
	if (dp.priceChange24h > 5) return "bullish";
	if (dp.priceChange24h < -5) return "bearish";
	return "neutral";
}

export function defaultScore(dp: DataPoint): number {
	return Math.max(0, Math.min(100, Math.round(50 + dp.priceChange24h * 2)));
}

export function defaultRiskLevel(dp: DataPoint): string {
	if (dp.top10HolderPct > 80 || dp.liquidity < 1000) return "critical";
	if (dp.top10HolderPct > 60 || dp.holderCount < 20) return "high";
	if (dp.top10HolderPct > 40) return "medium";
	return "low";
}

export function defaultRiskFactors(dp: DataPoint): string[] {
	const factors: string[] = [];
	if (dp.top10HolderPct > 80) factors.push("whale_dominance");
	if (dp.top10HolderPct > 50) factors.push("high_concentration");
	if (dp.liquidity < 5000) factors.push("low_liquidity");
	if (dp.holderCount < 50) factors.push("declining_holders");
	if (!dp.bondingComplete) factors.push("bonding_curve_risk");
	if (dp.volume24h < 100) factors.push("dead_volume");
	if (dp.buys24h > dp.sells24h * 3) factors.push("smart_money_inflow");
	if (dp.holderCount > 500 && dp.top10HolderPct < 30) factors.push("healthy_distribution");
	if (dp.volume24h > dp.liquidity * 2) factors.push("organic_volume");
	if (factors.length === 0) factors.push("healthy_distribution");
	return factors.slice(0, 8);
}
