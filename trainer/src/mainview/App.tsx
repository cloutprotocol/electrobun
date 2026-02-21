import { useState, useEffect } from "react";
import { Header } from "./components/Header";
import { TokenBrowser } from "./components/TokenBrowser";
import { AnalysisWizard } from "./components/AnalysisWizard";
import { Leaderboard } from "./components/Leaderboard";
import { Settings } from "./components/Settings";
import { AutoTrainer } from "./components/AutoTrainer";
import { request, on } from "./lib/rpc";
import type { AgentConfig } from "../shared/types";

type View = "browse" | "analyze" | "leaderboard" | "settings" | "auto";

export default function App() {
	const [view, setView] = useState<View>("browse");
	const [selectedMint, setSelectedMint] = useState<string | null>(null);
	const [config, setConfig] = useState<AgentConfig | null>(null);
	const [xpTotal, setXpTotal] = useState(0);

	useEffect(() => {
		request<{ config: AgentConfig }>("loadConfig").then((res) => {
			setConfig(res.config);
		});

		request<{ stats: { leaderboard: Array<{ xpTotal?: number }> } }>("getAnalysisStats", { limit: 1 }).catch(() => {});

		const unsub = on("configResult", (payload: unknown) => {
			const data = payload as { config: AgentConfig };
			setConfig(data.config);
		});

		return unsub;
	}, []);

	const handleSelectToken = (mint: string) => {
		setSelectedMint(mint);
		setView("analyze");
	};

	const handleXpEarned = (xp: number) => {
		setXpTotal((prev) => prev + xp);
	};

	return (
		<div className="min-h-screen bg-[#0a0a0a] text-white font-mono flex flex-col">
			<Header
				view={view}
				onNavigate={setView}
				xpTotal={xpTotal}
				hasApiKey={!!config?.apiKey}
			/>

			<main className="flex-1 overflow-hidden">
				{view === "browse" && (
					<TokenBrowser onSelect={handleSelectToken} />
				)}
				{view === "analyze" && (
					<AnalysisWizard
						mint={selectedMint}
						onBack={() => setView("browse")}
						onXpEarned={handleXpEarned}
						orchestrator={config?.orchestrator ?? "manual"}
					/>
				)}
				{view === "leaderboard" && <Leaderboard />}
				{view === "settings" && (
					<Settings config={config} onSave={setConfig} />
				)}
				{view === "auto" && (
					<AutoTrainer
						config={config}
						onXpEarned={handleXpEarned}
					/>
				)}
			</main>
		</div>
	);
}
