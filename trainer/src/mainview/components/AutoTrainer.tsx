import { useState, useEffect, useRef } from "react";
import { request, on, send } from "../lib/rpc";
import { formatUsd } from "../lib/format";
import type { AgentConfig, MarketToken } from "../../shared/types";

interface AutoTrainerProps {
	config: AgentConfig | null;
	onXpEarned: (xp: number) => void;
}

interface TrainingLog {
	timestamp: number;
	mint: string;
	step: string;
	xpEarned?: number;
	error?: string;
}

export function AutoTrainer({ config, onXpEarned }: AutoTrainerProps) {
	const [running, setRunning] = useState(false);
	const [tokens, setTokens] = useState<MarketToken[]>([]);
	const [selectedMints, setSelectedMints] = useState<Set<string>>(new Set());
	const [logs, setLogs] = useState<TrainingLog[]>([]);
	const [totalXp, setTotalXp] = useState(0);
	const [tokensAnalyzed, setTokensAnalyzed] = useState(0);
	const [tab, setTab] = useState("live");
	const logEndRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		loadTokens();
	}, [tab]);

	useEffect(() => {
		const unsub1 = on("trainingProgress", (payload: unknown) => {
			const data = payload as TrainingLog;
			setLogs((prev) => [...prev.slice(-99), { ...data, timestamp: Date.now() }]);

			if (data.xpEarned) {
				setTotalXp((prev) => prev + data.xpEarned!);
				onXpEarned(data.xpEarned);
			}
			if (data.step === "done") {
				setTokensAnalyzed((prev) => prev + 1);
			}
		});

		const unsub2 = on("trainingComplete", (payload: unknown) => {
			const data = payload as { totalXp: number; tokensAnalyzed: number };
			setRunning(false);
			setLogs((prev) => [
				...prev,
				{
					timestamp: Date.now(),
					mint: "—",
					step: `Training complete: ${data.tokensAnalyzed} tokens, +${data.totalXp} XP`,
				},
			]);
		});

		return () => {
			unsub1();
			unsub2();
		};
	}, [onXpEarned]);

	useEffect(() => {
		logEndRef.current?.scrollIntoView({ behavior: "smooth" });
	}, [logs]);

	async function loadTokens() {
		try {
			const res = await request<{ tokens: MarketToken[] }>("getMarket", {
				tab,
				limit: 50,
			});
			setTokens(res.tokens);
		} catch (err) {
			console.error("Failed to load tokens:", err);
		}
	}

	function toggleMint(mint: string) {
		setSelectedMints((prev) => {
			const next = new Set(prev);
			if (next.has(mint)) next.delete(mint);
			else next.add(mint);
			return next;
		});
	}

	function selectAll() {
		setSelectedMints(new Set(tokens.map((t) => t.mint)));
	}

	function deselectAll() {
		setSelectedMints(new Set());
	}

	function startTraining() {
		if (selectedMints.size === 0) return;
		setRunning(true);
		setLogs([]);
		setTotalXp(0);
		setTokensAnalyzed(0);
		send("startAutoTraining", { mints: Array.from(selectedMints) });
	}

	function stopTraining() {
		send("stopAutoTraining");
		setRunning(false);
	}

	const canStart = !!config?.apiKey && selectedMints.size > 0 && !running;

	return (
		<div className="flex h-full">
			{/* Left: Token selection */}
			<div className="w-80 border-r border-[#1c1c1c] flex flex-col">
				<div className="px-4 py-3 border-b border-[#1c1c1c]">
					<div className="flex items-center justify-between mb-2">
						<span className="text-[#22c55e] text-xs font-medium tracking-wider">
							SELECT TOKENS
						</span>
						<span className="text-[10px] text-[#666]">
							{selectedMints.size} selected
						</span>
					</div>

					<div className="flex gap-1">
						{["live", "all", "new", "graduated"].map((t) => (
							<button
								key={t}
								onClick={() => setTab(t)}
								className={`px-2 py-1 text-[10px] uppercase ${
									tab === t
										? "bg-[#1c1c1c] text-[#22c55e]"
										: "text-[#666] hover:text-[#999]"
								}`}
							>
								{t}
							</button>
						))}
					</div>

					<div className="flex gap-2 mt-2">
						<button
							onClick={selectAll}
							className="text-[10px] text-[#666] hover:text-[#22c55e]"
						>
							Select all
						</button>
						<button
							onClick={deselectAll}
							className="text-[10px] text-[#666] hover:text-[#ef4444]"
						>
							Clear
						</button>
					</div>
				</div>

				<div className="flex-1 overflow-y-auto">
					{tokens.map((token) => (
						<button
							key={token.mint}
							onClick={() => toggleMint(token.mint)}
							className={`w-full flex items-center gap-2 px-4 py-2 text-left text-xs border-b border-[#111] transition-colors ${
								selectedMints.has(token.mint)
									? "bg-[#22c55e]/5 border-l-2 border-l-[#22c55e]"
									: "hover:bg-[#111]"
							}`}
						>
							<div
								className={`w-3 h-3 border flex-shrink-0 ${
									selectedMints.has(token.mint)
										? "border-[#22c55e] bg-[#22c55e]"
										: "border-[#333]"
								}`}
							/>
							{token.image_uri && (
								<img src={token.image_uri} alt="" className="w-4 h-4 rounded-full" />
							)}
							<div className="flex-1 min-w-0">
								<span className="text-[#ccc]">{token.symbol}</span>
								<span className="text-[#444] ml-1 truncate">{token.name}</span>
							</div>
							<span className="text-[#666] tabular-nums text-[10px]">
								{token.usd_market_cap ? formatUsd(token.usd_market_cap) : "—"}
							</span>
						</button>
					))}
				</div>
			</div>

			{/* Right: Training console */}
			<div className="flex-1 flex flex-col">
				{/* Stats bar */}
				<div className="flex items-center gap-6 px-4 py-3 border-b border-[#1c1c1c]">
					<div>
						<div className="text-[10px] text-[#666]">STATUS</div>
						<div className={`text-xs font-medium ${running ? "text-[#22c55e]" : "text-[#666]"}`}>
							{running ? "TRAINING" : "IDLE"}
						</div>
					</div>
					<div>
						<div className="text-[10px] text-[#666]">XP EARNED</div>
						<div className="text-xs text-[#22c55e] tabular-nums">+{totalXp}</div>
					</div>
					<div>
						<div className="text-[10px] text-[#666]">TOKENS</div>
						<div className="text-xs text-[#ccc] tabular-nums">{tokensAnalyzed}</div>
					</div>
					<div>
						<div className="text-[10px] text-[#666]">ORCHESTRATOR</div>
						<div className="text-xs text-[#a855f7] uppercase">
							{config?.orchestrator ?? "manual"}
						</div>
					</div>

					<div className="flex-1" />

					{running ? (
						<button
							onClick={stopTraining}
							className="bg-[#ef4444] text-white text-xs px-4 py-2 font-medium hover:bg-[#dc2626]"
						>
							STOP
						</button>
					) : (
						<button
							onClick={startTraining}
							disabled={!canStart}
							className="bg-[#22c55e] text-black text-xs px-4 py-2 font-medium hover:bg-[#16a34a] disabled:opacity-30 disabled:cursor-not-allowed"
						>
							START TRAINING
						</button>
					)}
				</div>

				{/* Console log */}
				<div className="flex-1 overflow-y-auto bg-[#050505] p-4 font-mono text-[11px]">
					{logs.length === 0 ? (
						<div className="text-[#333]">
							{!config?.apiKey
								? "Set your API key in Settings to start training"
								: "Select tokens and click START TRAINING to begin"}
						</div>
					) : (
						logs.map((log, i) => (
							<div key={i} className="flex gap-2 leading-relaxed">
								<span className="text-[#333] tabular-nums flex-shrink-0">
									{new Date(log.timestamp).toLocaleTimeString("en-US", {
										hour12: false,
										hour: "2-digit",
										minute: "2-digit",
										second: "2-digit",
									})}
								</span>
								<span
									className={`flex-shrink-0 ${
										log.step === "error"
											? "text-[#ef4444]"
											: log.step === "done"
												? "text-[#22c55e]"
												: "text-[#eab308]"
									}`}
								>
									[{log.step}]
								</span>
								<span className="text-[#999]">
									{log.mint.slice(0, 8)}
									{log.xpEarned !== undefined && (
										<span className="text-[#22c55e] ml-2">+{log.xpEarned} XP</span>
									)}
									{log.error && (
										<span className="text-[#ef4444] ml-2">{log.error}</span>
									)}
								</span>
							</div>
						))
					)}
					<div ref={logEndRef} />
				</div>
			</div>
		</div>
	);
}
