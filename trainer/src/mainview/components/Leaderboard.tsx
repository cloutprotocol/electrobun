import { useState, useEffect } from "react";
import { request } from "../lib/rpc";
import type { AnalysisStats, LeaderboardEntry } from "../../shared/types";

export function Leaderboard() {
	const [stats, setStats] = useState<AnalysisStats | null>(null);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		loadStats();
	}, []);

	async function loadStats() {
		setLoading(true);
		try {
			const res = await request<{ stats: AnalysisStats }>("getAnalysisStats", { limit: 25 });
			setStats(res.stats);
		} catch (err) {
			console.error("Failed to load stats:", err);
		} finally {
			setLoading(false);
		}
	}

	if (loading) {
		return (
			<div className="flex items-center justify-center h-full text-[#666] text-xs">
				Loading leaderboard...
			</div>
		);
	}

	if (!stats) {
		return (
			<div className="flex items-center justify-center h-full text-[#ef4444] text-xs">
				Failed to load leaderboard
			</div>
		);
	}

	return (
		<div className="flex flex-col h-full p-4">
			{/* Global stats */}
			<div className="grid grid-cols-4 gap-4 mb-6">
				<StatCard label="TOTAL ANALYSES" value={stats.totalAnalyses.toLocaleString()} />
				<StatCard label="UNIQUE TOKENS" value={stats.uniqueTokens.toLocaleString()} />
				<StatCard label="GOAL" value={stats.goal.toLocaleString()} />
				<StatCard
					label="PROGRESS"
					value={`${stats.progress.toFixed(1)}%`}
					color={stats.progress > 50 ? "#22c55e" : "#eab308"}
				/>
			</div>

			{/* Progress bar */}
			<div className="h-2 bg-[#1c1c1c] mb-6">
				<div
					className="h-full bg-[#22c55e] transition-all"
					style={{ width: `${Math.min(stats.progress, 100)}%` }}
				/>
			</div>

			{/* Leaderboard table */}
			<div className="flex-1 overflow-y-auto">
				<table className="w-full text-xs">
					<thead className="sticky top-0 bg-[#0a0a0a] border-b border-[#1c1c1c]">
						<tr className="text-[#666] text-left">
							<th className="px-4 py-2 font-normal">#</th>
							<th className="px-4 py-2 font-normal">TOKEN</th>
							<th className="px-4 py-2 font-normal text-right">ANALYSES</th>
							<th className="px-4 py-2 font-normal text-right">LAST SENTIMENT</th>
							<th className="px-4 py-2 font-normal text-right">LAST SCORE</th>
						</tr>
					</thead>
					<tbody>
						{stats.leaderboard.map((entry, i) => (
							<tr
								key={entry.mint}
								className="border-b border-[#111] hover:bg-[#111]"
							>
								<td className="px-4 py-2 text-[#444]">{i + 1}</td>
								<td className="px-4 py-2">
									<div className="flex items-center gap-2">
										{entry.image && (
											<img src={entry.image} alt="" className="w-5 h-5 rounded-full" />
										)}
										<div>
											<span className="text-[#ccc]">{entry.symbol ?? "—"}</span>
											<span className="text-[#444] ml-2">{entry.name ?? ""}</span>
										</div>
									</div>
								</td>
								<td className="px-4 py-2 text-right text-[#999] tabular-nums">
									{entry.count}
								</td>
								<td className="px-4 py-2 text-right">
									<SentimentBadge sentiment={entry.lastSentiment} />
								</td>
								<td className="px-4 py-2 text-right text-[#999] tabular-nums">
									{entry.lastScore ?? "—"}
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</div>
	);
}

function StatCard({ label, value, color }: { label: string; value: string; color?: string }) {
	return (
		<div className="bg-[#111] border border-[#1c1c1c] p-4">
			<div className="text-[10px] text-[#666] mb-1">{label}</div>
			<div className="text-lg font-bold tabular-nums" style={{ color: color ?? "#ccc" }}>
				{value}
			</div>
		</div>
	);
}

function SentimentBadge({ sentiment }: { sentiment?: string }) {
	if (!sentiment) return <span className="text-[#444]">—</span>;

	const colors: Record<string, string> = {
		bullish: "#22c55e",
		bearish: "#ef4444",
		neutral: "#eab308",
	};

	return (
		<span
			className="text-[10px] uppercase tracking-wider"
			style={{ color: colors[sentiment] ?? "#666" }}
		>
			{sentiment}
		</span>
	);
}
