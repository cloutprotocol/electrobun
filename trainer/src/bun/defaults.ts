/* ------------------------------------------------------------------ */
/*  Smart defaults — pre-populate quant fields from DataPoint           */
/*  Ported from @pump-studio/trainer (framework-agnostic)               */
/* ------------------------------------------------------------------ */

import type { DataPoint, OrchestratorResult } from "../shared/types";

export function defaultSentiment(dp: DataPoint): "bullish" | "bearish" | "neutral" {
	if (dp.priceChange24h > 5) return "bullish";
	if (dp.priceChange24h < -5) return "bearish";
	return "neutral";
}

export function defaultScore(dp: DataPoint): number {
	return Math.max(0, Math.min(100, Math.round(50 + dp.priceChange24h * 2)));
}

export function defaultRiskLevel(dp: DataPoint): "critical" | "high" | "medium" | "low" {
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

export function defaultHolderConcentration(dp: DataPoint): string {
	if (dp.top10HolderPct > 80) return "whale_dominated";
	if (dp.top10HolderPct > 50) return "concentrated";
	if (dp.top10HolderPct > 30) return "moderate";
	return "distributed";
}

export function defaultTrendDirection(dp: DataPoint): string {
	if (dp.priceChange24h > 10) return "up";
	if (dp.priceChange24h < -10) return "down";
	return "sideways";
}

export function defaultVolumeProfile(dp: DataPoint): string {
	if (dp.liquidity > 0 && dp.volume24h > dp.liquidity * 2) return "surging";
	if (dp.liquidity > 0 && dp.volume24h > dp.liquidity) return "rising";
	if (dp.volume24h > 1000) return "stable";
	if (dp.volume24h > 100) return "declining";
	return "dead";
}

export function defaultLiquidityDepth(dp: DataPoint): string {
	if (dp.liquidity > 100_000) return "deep";
	if (dp.liquidity > 10_000) return "moderate";
	if (dp.liquidity > 1_000) return "shallow";
	return "dry";
}

export function defaultBuyPressure(dp: DataPoint): number {
	const total = dp.buys24h + dp.sells24h;
	if (total === 0) return 50;
	return Math.round((dp.buys24h / total) * 100);
}

export function defaultVolatilityScore(dp: DataPoint): number {
	return Math.min(100, Math.round(Math.abs(dp.priceChange24h) * 2));
}

export function buildSnapshot(dp: DataPoint) {
	return {
		priceUsd: dp.priceUsd,
		marketCap: dp.marketCap,
		volume24h: dp.volume24h,
		liquidity: dp.liquidity,
		holderCount: dp.holderCount,
		top10HolderPct: dp.top10HolderPct,
		buys24h: dp.buys24h,
		sells24h: dp.sells24h,
		bondingProgress: dp.bondingProgress,
		snapshotAt: Date.now(),
	};
}

/** Compute a full OrchestratorResult from defaults (no AI needed) */
export function computeDefaults(dp: DataPoint): OrchestratorResult {
	const sentiment = defaultSentiment(dp);
	return {
		sentiment,
		score: defaultScore(dp),
		summary: buildDefaultSummary(dp, sentiment),
		riskLevel: defaultRiskLevel(dp),
		riskFactors: defaultRiskFactors(dp),
		buyPressure: defaultBuyPressure(dp),
		volatilityScore: defaultVolatilityScore(dp),
		liquidityDepth: defaultLiquidityDepth(dp),
		holderConcentration: defaultHolderConcentration(dp),
		trendDirection: defaultTrendDirection(dp),
		volumeProfile: defaultVolumeProfile(dp),
	};
}

function buildDefaultSummary(dp: DataPoint, sentiment: string): string {
	const direction = dp.priceChange24h > 0 ? "up" : dp.priceChange24h < 0 ? "down" : "flat";
	const pctStr = Math.abs(dp.priceChange24h).toFixed(1);
	return `${dp.symbol} (${dp.name}) is trading at $${dp.priceUsd.toFixed(6)} with a market cap of $${formatCompact(dp.marketCap)}. Price is ${direction} ${pctStr}% over 24h. ${dp.holderCount} holders with top 10 holding ${dp.top10HolderPct.toFixed(1)}%. 24h volume is $${formatCompact(dp.volume24h)} against $${formatCompact(dp.liquidity)} liquidity. Overall ${sentiment} outlook based on quantitative metrics.`;
}

function formatCompact(n: number): string {
	if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
	if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
	return n.toFixed(0);
}
