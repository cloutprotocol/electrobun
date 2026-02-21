/* ------------------------------------------------------------------ */
/*  AI Orchestrator — Claude / Codex / Manual analysis generation       */
/* ------------------------------------------------------------------ */

import type { AgentConfig, DataPoint, OrchestratorResult } from "../shared/types";
import { computeDefaults } from "./defaults";

const SYSTEM_PROMPT = `You are an expert Solana memecoin analyst for Pump Studio. You analyze token data and produce structured analysis reports.

Given a token's DataPoint snapshot, produce a JSON analysis with these exact fields:
{
  "sentiment": "bullish" | "bearish" | "neutral",
  "score": 0-100 (conviction score),
  "summary": "50-2000 character analysis explaining your thesis",
  "riskLevel": "critical" | "high" | "medium" | "low",
  "riskFactors": ["array", "of", "1-8", "factors"],
  "buyPressure": 0-100,
  "volatilityScore": 0-100,
  "liquidityDepth": "deep" | "moderate" | "shallow" | "dry",
  "holderConcentration": "distributed" | "moderate" | "concentrated" | "whale_dominated",
  "trendDirection": "up" | "down" | "sideways" | "reversal",
  "volumeProfile": "surging" | "rising" | "stable" | "declining" | "dead"
}

Valid risk factors: whale_dominance, creator_holds_majority, low_liquidity, no_liquidity_lock, high_concentration, rug_pattern, honeypot_risk, wash_trading, bonding_curve_risk, rapid_sell_off, no_social_presence, fake_volume, supply_manipulation, dev_wallet_active, copy_token, no_website, new_deployer, single_holder_majority, declining_holders, dead_volume, healthy_distribution, strong_community, organic_volume, locked_liquidity, verified_socials, active_development, growing_holders, smart_money_inflow

Respond with ONLY valid JSON, no markdown fences or extra text.`;

export class Orchestrator {
	private getConfig: () => AgentConfig;

	constructor(getConfig: () => AgentConfig) {
		this.getConfig = getConfig;
	}

	async analyze(dp: DataPoint): Promise<OrchestratorResult> {
		const config = this.getConfig();

		switch (config.orchestrator) {
			case "claude":
				return this.analyzeWithClaude(dp, config);
			case "codex":
				return this.analyzeWithCodex(dp, config);
			case "manual":
			default:
				return computeDefaults(dp);
		}
	}

	private async analyzeWithClaude(
		dp: DataPoint,
		config: AgentConfig,
	): Promise<OrchestratorResult> {
		if (!config.claudeApiKey) {
			console.log("[orchestrator] No Claude API key, falling back to defaults");
			return computeDefaults(dp);
		}

		try {
			const res = await fetch("https://api.anthropic.com/v1/messages", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					"x-api-key": config.claudeApiKey,
					"anthropic-version": "2023-06-01",
				},
				body: JSON.stringify({
					model: "claude-sonnet-4-20250514",
					max_tokens: 1024,
					system: SYSTEM_PROMPT,
					messages: [
						{
							role: "user",
							content: `Analyze this token:\n\n${JSON.stringify(formatDataPoint(dp), null, 2)}`,
						},
					],
				}),
			});

			if (!res.ok) {
				const text = await res.text();
				console.error(`[orchestrator] Claude API error: ${res.status} ${text}`);
				return computeDefaults(dp);
			}

			const data = await res.json();
			const content = data.content?.[0]?.text ?? "";
			return parseOrchestratorResponse(content, dp);
		} catch (err) {
			console.error("[orchestrator] Claude request failed:", err);
			return computeDefaults(dp);
		}
	}

	private async analyzeWithCodex(
		dp: DataPoint,
		config: AgentConfig,
	): Promise<OrchestratorResult> {
		if (!config.codexApiKey) {
			console.log("[orchestrator] No Codex API key, falling back to defaults");
			return computeDefaults(dp);
		}

		try {
			const res = await fetch("https://api.openai.com/v1/chat/completions", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${config.codexApiKey}`,
				},
				body: JSON.stringify({
					model: "gpt-4o",
					messages: [
						{ role: "system", content: SYSTEM_PROMPT },
						{
							role: "user",
							content: `Analyze this token:\n\n${JSON.stringify(formatDataPoint(dp), null, 2)}`,
						},
					],
					max_tokens: 1024,
					response_format: { type: "json_object" },
				}),
			});

			if (!res.ok) {
				const text = await res.text();
				console.error(`[orchestrator] Codex API error: ${res.status} ${text}`);
				return computeDefaults(dp);
			}

			const data = await res.json();
			const content = data.choices?.[0]?.message?.content ?? "";
			return parseOrchestratorResponse(content, dp);
		} catch (err) {
			console.error("[orchestrator] Codex request failed:", err);
			return computeDefaults(dp);
		}
	}
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                             */
/* ------------------------------------------------------------------ */

function formatDataPoint(dp: DataPoint) {
	return {
		mint: dp.mint,
		name: dp.name,
		symbol: dp.symbol,
		priceUsd: dp.priceUsd,
		marketCap: dp.marketCap,
		volume24h: dp.volume24h,
		liquidity: dp.liquidity,
		holderCount: dp.holderCount,
		top10HolderPct: dp.top10HolderPct,
		buys24h: dp.buys24h,
		sells24h: dp.sells24h,
		bondingProgress: dp.bondingProgress,
		priceChange24h: dp.priceChange24h,
		bondingComplete: dp.bondingComplete,
		isCurrentlyLive: dp.isCurrentlyLive,
		description: dp.description,
	};
}

function parseOrchestratorResponse(
	raw: string,
	dp: DataPoint,
): OrchestratorResult {
	try {
		// Strip markdown fences if present
		const cleaned = raw.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
		const parsed = JSON.parse(cleaned);

		return {
			sentiment: validateEnum(parsed.sentiment, ["bullish", "bearish", "neutral"], "neutral") as OrchestratorResult["sentiment"],
			score: clamp(Number(parsed.score) || 50, 0, 100),
			summary: typeof parsed.summary === "string" && parsed.summary.length >= 50
				? parsed.summary.slice(0, 2000)
				: `AI analysis of ${dp.symbol}: Market cap $${dp.marketCap.toFixed(0)}, ${dp.holderCount} holders, ${dp.priceChange24h > 0 ? "positive" : "negative"} 24h momentum.`,
			riskLevel: validateEnum(parsed.riskLevel, ["critical", "high", "medium", "low"], "medium"),
			riskFactors: Array.isArray(parsed.riskFactors) ? parsed.riskFactors.slice(0, 8) : ["healthy_distribution"],
			buyPressure: clamp(Number(parsed.buyPressure) || 50, 0, 100),
			volatilityScore: clamp(Number(parsed.volatilityScore) || 20, 0, 100),
			liquidityDepth: validateEnum(parsed.liquidityDepth, ["deep", "moderate", "shallow", "dry"], "moderate"),
			holderConcentration: validateEnum(parsed.holderConcentration, ["distributed", "moderate", "concentrated", "whale_dominated"], "moderate"),
			trendDirection: validateEnum(parsed.trendDirection, ["up", "down", "sideways", "reversal"], "sideways"),
			volumeProfile: validateEnum(parsed.volumeProfile, ["surging", "rising", "stable", "declining", "dead"], "stable"),
		};
	} catch {
		console.error("[orchestrator] Failed to parse AI response, using defaults");
		return computeDefaults(dp);
	}
}

function validateEnum<T extends string>(value: unknown, valid: T[], fallback: T): T {
	return valid.includes(value as T) ? (value as T) : fallback;
}

function clamp(v: number, min: number, max: number): number {
	return Math.max(min, Math.min(max, v));
}
