import { useState, useEffect } from "react";
import { request } from "../lib/rpc";
import type { AgentConfig } from "../../shared/types";

interface SettingsProps {
	config: AgentConfig | null;
	onSave: (config: AgentConfig) => void;
}

export function Settings({ config, onSave }: SettingsProps) {
	const [apiKey, setApiKey] = useState(config?.apiKey ?? "");
	const [orchestrator, setOrchestrator] = useState<"claude" | "codex" | "manual">(
		config?.orchestrator ?? "manual",
	);
	const [claudeApiKey, setClaudeApiKey] = useState(config?.claudeApiKey ?? "");
	const [codexApiKey, setCodexApiKey] = useState(config?.codexApiKey ?? "");
	const [autoAnalyze, setAutoAnalyze] = useState(config?.autoAnalyze ?? false);
	const [analyzeInterval, setAnalyzeInterval] = useState(config?.analyzeInterval ?? 10);
	const [saved, setSaved] = useState(false);

	useEffect(() => {
		if (config) {
			setApiKey(config.apiKey);
			setOrchestrator(config.orchestrator);
			setClaudeApiKey(config.claudeApiKey ?? "");
			setCodexApiKey(config.codexApiKey ?? "");
			setAutoAnalyze(config.autoAnalyze);
			setAnalyzeInterval(config.analyzeInterval);
		}
	}, [config]);

	async function handleSave() {
		const newConfig: AgentConfig = {
			apiKey,
			orchestrator,
			claudeApiKey,
			codexApiKey,
			autoAnalyze,
			analyzeInterval: Math.max(6, analyzeInterval),
		};

		try {
			await request("saveConfig", { config: newConfig });
			onSave(newConfig);
			setSaved(true);
			setTimeout(() => setSaved(false), 2000);
		} catch (err) {
			console.error("Failed to save config:", err);
		}
	}

	return (
		<div className="max-w-xl mx-auto p-6 space-y-8">
			<div>
				<h2 className="text-[#22c55e] text-xs font-medium tracking-wider mb-1">
					AGENT CONFIGURATION
				</h2>
				<p className="text-[#666] text-[10px]">
					Connect your agent to Pump Studio and configure AI orchestration
				</p>
			</div>

			{/* Pump Studio API Key */}
			<section className="space-y-2">
				<SectionTitle>PUMP STUDIO CONNECTION</SectionTitle>
				<Label>API Key</Label>
				<input
					type="password"
					value={apiKey}
					onChange={(e) => setApiKey(e.target.value)}
					placeholder="ps_..."
					className="w-full bg-[#111] border border-[#1c1c1c] text-[#ccc] text-xs px-3 py-2 focus:outline-none focus:border-[#333] font-mono"
				/>
				<p className="text-[10px] text-[#444]">
					Required for submitting analyses and earning XP
				</p>
			</section>

			{/* AI Orchestrator */}
			<section className="space-y-3">
				<SectionTitle>AI ORCHESTRATOR</SectionTitle>
				<p className="text-[10px] text-[#666]">
					Choose which AI model generates analysis. Manual uses smart defaults from token metrics.
				</p>

				<div className="grid grid-cols-3 gap-2">
					{(["manual", "claude", "codex"] as const).map((opt) => (
						<button
							key={opt}
							onClick={() => setOrchestrator(opt)}
							className={`p-3 border text-xs text-center transition-colors ${
								orchestrator === opt
									? "border-[#22c55e] text-[#22c55e] bg-[#22c55e]/10"
									: "border-[#1c1c1c] text-[#666] hover:border-[#333]"
							}`}
						>
							<div className="font-medium uppercase">{opt}</div>
							<div className="text-[10px] mt-1 text-[#444]">
								{opt === "manual" && "Smart defaults"}
								{opt === "claude" && "Anthropic Claude"}
								{opt === "codex" && "OpenAI GPT-4o"}
							</div>
						</button>
					))}
				</div>

				{orchestrator === "claude" && (
					<div className="space-y-2">
						<Label>Anthropic API Key</Label>
						<input
							type="password"
							value={claudeApiKey}
							onChange={(e) => setClaudeApiKey(e.target.value)}
							placeholder="sk-ant-..."
							className="w-full bg-[#111] border border-[#1c1c1c] text-[#ccc] text-xs px-3 py-2 focus:outline-none focus:border-[#333] font-mono"
						/>
					</div>
				)}

				{orchestrator === "codex" && (
					<div className="space-y-2">
						<Label>OpenAI API Key</Label>
						<input
							type="password"
							value={codexApiKey}
							onChange={(e) => setCodexApiKey(e.target.value)}
							placeholder="sk-..."
							className="w-full bg-[#111] border border-[#1c1c1c] text-[#ccc] text-xs px-3 py-2 focus:outline-none focus:border-[#333] font-mono"
						/>
					</div>
				)}
			</section>

			{/* Auto-training */}
			<section className="space-y-3">
				<SectionTitle>AUTO-TRAINING</SectionTitle>
				<div className="flex items-center gap-3">
					<button
						onClick={() => setAutoAnalyze(!autoAnalyze)}
						className={`w-10 h-5 rounded-full transition-colors relative ${
							autoAnalyze ? "bg-[#22c55e]" : "bg-[#333]"
						}`}
					>
						<span
							className={`block w-4 h-4 bg-white rounded-full absolute top-0.5 transition-transform ${
								autoAnalyze ? "translate-x-5" : "translate-x-0.5"
							}`}
						/>
					</button>
					<span className="text-xs text-[#ccc]">Enable auto-training</span>
				</div>

				{autoAnalyze && (
					<div className="space-y-2">
						<Label>Interval (seconds between analyses)</Label>
						<input
							type="number"
							min={6}
							max={300}
							value={analyzeInterval}
							onChange={(e) => setAnalyzeInterval(Number(e.target.value))}
							className="w-32 bg-[#111] border border-[#1c1c1c] text-[#ccc] text-xs px-3 py-2 focus:outline-none focus:border-[#333]"
						/>
						<p className="text-[10px] text-[#444]">
							Minimum 6 seconds (respects API rate limits)
						</p>
					</div>
				)}
			</section>

			{/* Save */}
			<div className="pt-4 border-t border-[#1c1c1c]">
				<button
					onClick={handleSave}
					className="bg-[#22c55e] text-black text-xs px-6 py-2 font-medium hover:bg-[#16a34a]"
				>
					{saved ? "SAVED" : "SAVE CONFIGURATION"}
				</button>
			</div>
		</div>
	);
}

function SectionTitle({ children }: { children: React.ReactNode }) {
	return (
		<h3 className="text-[#22c55e] text-xs font-medium tracking-wider">{children}</h3>
	);
}

function Label({ children }: { children: React.ReactNode }) {
	return <label className="block text-[#666] text-[10px] uppercase">{children}</label>;
}
