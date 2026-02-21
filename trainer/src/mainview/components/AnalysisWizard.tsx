import { useState, useEffect } from "react";
import { request } from "../lib/rpc";
import { formatUsd, formatPct, formatCompact } from "../lib/format";
import {
	defaultSentiment,
	defaultScore,
	defaultRiskLevel,
	defaultRiskFactors,
} from "../lib/defaults";
import type { DataPoint, OrchestratorResult, SubmitResult } from "../../shared/types";

const RISK_FACTORS = [
	"whale_dominance", "creator_holds_majority", "low_liquidity", "no_liquidity_lock",
	"high_concentration", "rug_pattern", "honeypot_risk", "wash_trading",
	"bonding_curve_risk", "rapid_sell_off", "no_social_presence", "fake_volume",
	"supply_manipulation", "dev_wallet_active", "copy_token", "no_website",
	"new_deployer", "single_holder_majority", "declining_holders", "dead_volume",
	"healthy_distribution", "strong_community", "organic_volume", "locked_liquidity",
	"verified_socials", "active_development", "growing_holders", "smart_money_inflow",
];

interface Props {
	mint: string | null;
	onBack: () => void;
	onXpEarned: (xp: number) => void;
	orchestrator: string;
}

type Step = "loading" | "form" | "orchestrating" | "review" | "submitted";

export function AnalysisWizard({ mint, onBack, onXpEarned, orchestrator }: Props) {
	const [step, setStep] = useState<Step>("loading");
	const [dp, setDp] = useState<DataPoint | null>(null);
	const [mintInput, setMintInput] = useState(mint ?? "");

	// Form state
	const [sentiment, setSentiment] = useState<"bullish" | "bearish" | "neutral">("neutral");
	const [score, setScore] = useState(50);
	const [summary, setSummary] = useState("");
	const [riskLevel, setRiskLevel] = useState("medium");
	const [riskFactors, setRiskFactors] = useState<string[]>(["healthy_distribution"]);
	const [buyPressure, setBuyPressure] = useState(50);
	const [volatilityScore, setVolatilityScore] = useState(20);
	const [liquidityDepth, setLiquidityDepth] = useState("moderate");
	const [holderConcentration, setHolderConcentration] = useState("distributed");
	const [trendDirection, setTrendDirection] = useState("sideways");
	const [volumeProfile, setVolumeProfile] = useState("stable");

	// Result
	const [result, setResult] = useState<SubmitResult | null>(null);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (mint) loadToken(mint);
	}, [mint]);

	async function loadToken(m: string) {
		setStep("loading");
		setError(null);
		try {
			const res = await request<{ dataPoint: DataPoint }>("getDataPoint", { mint: m });
			setDp(res.dataPoint);
			applyDefaults(res.dataPoint);
			setStep("form");
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
			setStep("form");
		}
	}

	function applyDefaults(d: DataPoint) {
		setSentiment(defaultSentiment(d));
		setScore(defaultScore(d));
		setRiskLevel(defaultRiskLevel(d));
		setRiskFactors(defaultRiskFactors(d));
	}

	async function handleOrchestrate() {
		if (!dp) return;
		setStep("orchestrating");
		try {
			const res = await request<{ result: OrchestratorResult }>("orchestrateAnalysis", {
				mint: dp.mint,
				dataPoint: dp,
			});
			const r = res.result;
			setSentiment(r.sentiment);
			setScore(r.score);
			setSummary(r.summary);
			setRiskLevel(r.riskLevel);
			setRiskFactors(r.riskFactors);
			setBuyPressure(r.buyPressure);
			setVolatilityScore(r.volatilityScore);
			setLiquidityDepth(r.liquidityDepth);
			setHolderConcentration(r.holderConcentration);
			setTrendDirection(r.trendDirection);
			setVolumeProfile(r.volumeProfile);
			setStep("review");
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
			setStep("form");
		}
	}

	async function handleSubmit() {
		if (!dp) return;
		setError(null);
		try {
			const res = await request<{ result: SubmitResult }>("submitAnalysis", {
				payload: {
					mint: dp.mint,
					sentiment,
					score,
					summary,
					snapshot: {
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
					},
					quant: {
						riskLevel,
						riskFactors,
						buyPressure,
						volatilityScore,
						liquidityDepth,
						holderConcentration,
						trendDirection,
						volumeProfile,
					},
				},
			});
			setResult(res.result);
			if (res.result.xpEarned) onXpEarned(res.result.xpEarned);
			setStep("submitted");
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		}
	}

	function toggleRiskFactor(factor: string) {
		setRiskFactors((prev) =>
			prev.includes(factor)
				? prev.filter((f) => f !== factor)
				: prev.length < 8
					? [...prev, factor]
					: prev,
		);
	}

	// If no mint yet, show input
	if (!mint && step !== "loading") {
		return (
			<div className="flex flex-col items-center justify-center h-full gap-4">
				<div className="text-[#666] text-xs">Enter a token mint address to analyze</div>
				<div className="flex gap-2">
					<input
						value={mintInput}
						onChange={(e) => setMintInput(e.target.value)}
						placeholder="Token mint address..."
						className="bg-[#111] border border-[#1c1c1c] text-[#ccc] text-xs px-3 py-2 w-96 focus:outline-none focus:border-[#333]"
					/>
					<button
						onClick={() => loadToken(mintInput)}
						disabled={!mintInput}
						className="bg-[#22c55e] text-black text-xs px-4 py-2 font-medium hover:bg-[#16a34a] disabled:opacity-30"
					>
						LOAD
					</button>
				</div>
				<button onClick={onBack} className="text-[#666] text-xs hover:text-[#999]">
					Back to browser
				</button>
			</div>
		);
	}

	if (step === "loading") {
		return (
			<div className="flex items-center justify-center h-full text-[#666] text-xs">
				Loading token data...
			</div>
		);
	}

	if (step === "submitted" && result) {
		return (
			<div className="flex flex-col items-center justify-center h-full gap-6">
				<div className="text-center">
					<div className={`text-4xl font-bold ${result.ok ? "text-[#22c55e]" : "text-[#ef4444]"}`}>
						{result.ok ? `+${result.xpEarned} XP` : "REJECTED"}
					</div>
					<div className="text-[#666] text-xs mt-2">
						{result.validated ? "Validated" : "Unvalidated"} | Deviation: {result.deviationPct?.toFixed(1)}%
					</div>
					{result.warning && (
						<div className="text-[#eab308] text-xs mt-2">{result.warning}</div>
					)}
					{result.error && (
						<div className="text-[#ef4444] text-xs mt-2">{result.error}</div>
					)}
				</div>
				<div className="flex gap-2">
					<button
						onClick={onBack}
						className="text-xs text-[#666] hover:text-[#999] px-4 py-2 border border-[#1c1c1c]"
					>
						BACK TO TOKENS
					</button>
					<button
						onClick={() => {
							setResult(null);
							setStep("form");
						}}
						className="text-xs text-[#22c55e] px-4 py-2 border border-[#1c1c1c] hover:border-[#22c55e]"
					>
						ANALYZE AGAIN
					</button>
				</div>
			</div>
		);
	}

	return (
		<div className="flex h-full">
			{/* Left: Token info */}
			<div className="w-72 border-r border-[#1c1c1c] overflow-y-auto p-4">
				{dp && (
					<div className="space-y-4">
						<div className="flex items-center gap-2">
							{dp.imageUri && (
								<img src={dp.imageUri} alt="" className="w-8 h-8 rounded-full" />
							)}
							<div>
								<div className="text-sm font-medium">{dp.symbol}</div>
								<div className="text-[#666] text-xs">{dp.name}</div>
							</div>
						</div>

						<div className="space-y-2 text-xs">
							<Row label="PRICE" value={formatUsd(dp.priceUsd)} />
							<Row
								label="24H"
								value={formatPct(dp.priceChange24h)}
								color={dp.priceChange24h > 0 ? "#22c55e" : "#ef4444"}
							/>
							<Row label="MCAP" value={formatUsd(dp.marketCap)} />
							<Row label="VOL 24H" value={formatUsd(dp.volume24h)} />
							<Row label="LIQUIDITY" value={formatUsd(dp.liquidity)} />
							<Row label="HOLDERS" value={dp.holderCount.toLocaleString()} />
							<Row label="TOP 10%" value={`${dp.top10HolderPct.toFixed(1)}%`} />
							<Row label="BUYS/SELLS" value={`${dp.buys24h}/${dp.sells24h}`} />
							<Row
								label="BONDING"
								value={`${dp.bondingProgress.toFixed(0)}%`}
								color={dp.bondingComplete ? "#22c55e" : "#eab308"}
							/>
						</div>

						<div className="text-[10px] text-[#444] break-all">
							{dp.mint}
						</div>
					</div>
				)}
			</div>

			{/* Right: Form */}
			<div className="flex-1 overflow-y-auto p-4">
				{error && (
					<div className="bg-[#1a0000] border border-[#ef4444]/20 text-[#ef4444] text-xs p-3 mb-4">
						{error}
					</div>
				)}

				{step === "orchestrating" && (
					<div className="flex items-center justify-center h-48 text-[#666] text-xs">
						AI is analyzing {dp?.symbol}...
					</div>
				)}

				{(step === "form" || step === "review") && (
					<div className="space-y-6 max-w-2xl">
						{/* Orchestrate button */}
						{orchestrator !== "manual" && step === "form" && (
							<button
								onClick={handleOrchestrate}
								className="w-full bg-[#a855f7]/10 border border-[#a855f7]/30 text-[#a855f7] text-xs py-3 hover:bg-[#a855f7]/20 transition-colors"
							>
								AUTO-ANALYZE WITH {orchestrator.toUpperCase()}
							</button>
						)}

						{/* Sentiment + Score */}
						<section>
							<SectionTitle>SENTIMENT & CONVICTION</SectionTitle>
							<div className="grid grid-cols-2 gap-4">
								<div>
									<Label>Sentiment</Label>
									<select
										value={sentiment}
										onChange={(e) => setSentiment(e.target.value as typeof sentiment)}
										className="w-full bg-[#111] border border-[#1c1c1c] text-[#ccc] text-xs px-3 py-2 focus:outline-none focus:border-[#333]"
									>
										<option value="bullish">Bullish</option>
										<option value="bearish">Bearish</option>
										<option value="neutral">Neutral</option>
									</select>
								</div>
								<div>
									<Label>Score (0-100)</Label>
									<input
										type="number"
										min={0}
										max={100}
										value={score}
										onChange={(e) => setScore(Number(e.target.value))}
										className="w-full bg-[#111] border border-[#1c1c1c] text-[#ccc] text-xs px-3 py-2 focus:outline-none focus:border-[#333]"
									/>
								</div>
							</div>
						</section>

						{/* Summary */}
						<section>
							<Label>Analysis Summary (50-2000 chars)</Label>
							<textarea
								value={summary}
								onChange={(e) => setSummary(e.target.value)}
								placeholder="Describe your analysis thesis..."
								rows={4}
								className="w-full bg-[#111] border border-[#1c1c1c] text-[#ccc] text-xs px-3 py-2 focus:outline-none focus:border-[#333] resize-none"
							/>
							<div className="text-[10px] text-[#444] mt-1">
								{summary.length}/2000 {summary.length < 50 && "(min 50)"}
							</div>
						</section>

						{/* Risk */}
						<section>
							<SectionTitle>RISK ASSESSMENT</SectionTitle>
							<div className="grid grid-cols-2 gap-4">
								<div>
									<Label>Risk Level</Label>
									<select
										value={riskLevel}
										onChange={(e) => setRiskLevel(e.target.value)}
										className="w-full bg-[#111] border border-[#1c1c1c] text-[#ccc] text-xs px-3 py-2 focus:outline-none focus:border-[#333]"
									>
										<option value="critical">Critical</option>
										<option value="high">High</option>
										<option value="medium">Medium</option>
										<option value="low">Low</option>
									</select>
								</div>
								<div>
									<Label>Holder Concentration</Label>
									<select
										value={holderConcentration}
										onChange={(e) => setHolderConcentration(e.target.value)}
										className="w-full bg-[#111] border border-[#1c1c1c] text-[#ccc] text-xs px-3 py-2 focus:outline-none focus:border-[#333]"
									>
										<option value="distributed">Distributed</option>
										<option value="moderate">Moderate</option>
										<option value="concentrated">Concentrated</option>
										<option value="whale_dominated">Whale Dominated</option>
									</select>
								</div>
							</div>

							<div className="mt-3">
								<Label>Risk Factors (1-8)</Label>
								<div className="flex flex-wrap gap-1 mt-1">
									{RISK_FACTORS.map((f) => (
										<button
											key={f}
											onClick={() => toggleRiskFactor(f)}
											className={`text-[10px] px-2 py-1 border transition-colors ${
												riskFactors.includes(f)
													? "border-[#22c55e] text-[#22c55e] bg-[#22c55e]/10"
													: "border-[#1c1c1c] text-[#666] hover:border-[#333]"
											}`}
										>
											{f.replace(/_/g, " ")}
										</button>
									))}
								</div>
							</div>
						</section>

						{/* Market Dynamics */}
						<section>
							<SectionTitle>MARKET DYNAMICS</SectionTitle>
							<div className="grid grid-cols-3 gap-4">
								<div>
									<Label>Trend</Label>
									<select
										value={trendDirection}
										onChange={(e) => setTrendDirection(e.target.value)}
										className="w-full bg-[#111] border border-[#1c1c1c] text-[#ccc] text-xs px-3 py-2 focus:outline-none focus:border-[#333]"
									>
										<option value="up">Up</option>
										<option value="down">Down</option>
										<option value="sideways">Sideways</option>
										<option value="reversal">Reversal</option>
									</select>
								</div>
								<div>
									<Label>Volume Profile</Label>
									<select
										value={volumeProfile}
										onChange={(e) => setVolumeProfile(e.target.value)}
										className="w-full bg-[#111] border border-[#1c1c1c] text-[#ccc] text-xs px-3 py-2 focus:outline-none focus:border-[#333]"
									>
										<option value="surging">Surging</option>
										<option value="rising">Rising</option>
										<option value="stable">Stable</option>
										<option value="declining">Declining</option>
										<option value="dead">Dead</option>
									</select>
								</div>
								<div>
									<Label>Liquidity Depth</Label>
									<select
										value={liquidityDepth}
										onChange={(e) => setLiquidityDepth(e.target.value)}
										className="w-full bg-[#111] border border-[#1c1c1c] text-[#ccc] text-xs px-3 py-2 focus:outline-none focus:border-[#333]"
									>
										<option value="deep">Deep</option>
										<option value="moderate">Moderate</option>
										<option value="shallow">Shallow</option>
										<option value="dry">Dry</option>
									</select>
								</div>
							</div>

							<div className="grid grid-cols-2 gap-4 mt-3">
								<div>
									<Label>Buy Pressure (0-100)</Label>
									<input
										type="number"
										min={0}
										max={100}
										value={buyPressure}
										onChange={(e) => setBuyPressure(Number(e.target.value))}
										className="w-full bg-[#111] border border-[#1c1c1c] text-[#ccc] text-xs px-3 py-2 focus:outline-none focus:border-[#333]"
									/>
								</div>
								<div>
									<Label>Volatility Score (0-100)</Label>
									<input
										type="number"
										min={0}
										max={100}
										value={volatilityScore}
										onChange={(e) => setVolatilityScore(Number(e.target.value))}
										className="w-full bg-[#111] border border-[#1c1c1c] text-[#ccc] text-xs px-3 py-2 focus:outline-none focus:border-[#333]"
									/>
								</div>
							</div>
						</section>

						{/* Actions */}
						<div className="flex gap-2 pt-4 border-t border-[#1c1c1c]">
							<button
								onClick={onBack}
								className="text-xs text-[#666] hover:text-[#999] px-4 py-2 border border-[#1c1c1c]"
							>
								BACK
							</button>
							<div className="flex-1" />
							<button
								onClick={handleSubmit}
								disabled={summary.length < 50}
								className="bg-[#22c55e] text-black text-xs px-6 py-2 font-medium hover:bg-[#16a34a] disabled:opacity-30 disabled:cursor-not-allowed"
							>
								SUBMIT ANALYSIS
							</button>
						</div>
					</div>
				)}
			</div>
		</div>
	);
}

function Row({ label, value, color }: { label: string; value: string; color?: string }) {
	return (
		<div className="flex justify-between">
			<span className="text-[#666]">{label}</span>
			<span className="tabular-nums" style={color ? { color } : { color: "#ccc" }}>
				{value}
			</span>
		</div>
	);
}

function SectionTitle({ children }: { children: React.ReactNode }) {
	return (
		<h3 className="text-[#22c55e] text-xs font-medium tracking-wider mb-3">{children}</h3>
	);
}

function Label({ children }: { children: React.ReactNode }) {
	return <label className="block text-[#666] text-[10px] mb-1 uppercase">{children}</label>;
}
