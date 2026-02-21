import { useState, useEffect } from "react";

type View = "browse" | "analyze" | "leaderboard" | "settings" | "auto";

interface HeaderProps {
	view: View;
	onNavigate: (view: View) => void;
	xpTotal: number;
	hasApiKey: boolean;
}

const NAV_ITEMS: { key: View; label: string; shortcut: string }[] = [
	{ key: "browse", label: "TOKENS", shortcut: "1" },
	{ key: "analyze", label: "ANALYZE", shortcut: "2" },
	{ key: "auto", label: "AUTO TRAIN", shortcut: "3" },
	{ key: "leaderboard", label: "LEADERBOARD", shortcut: "4" },
	{ key: "settings", label: "SETTINGS", shortcut: "5" },
];

export function Header({ view, onNavigate, xpTotal, hasApiKey }: HeaderProps) {
	const [time, setTime] = useState(new Date());

	useEffect(() => {
		const interval = setInterval(() => setTime(new Date()), 1000);
		return () => clearInterval(interval);
	}, []);

	return (
		<header className="border-b border-[#1c1c1c] bg-[#0a0a0a] select-none">
			{/* Top bar */}
			<div className="flex items-center justify-between px-4 py-2 border-b border-[#1c1c1c]">
				<div className="flex items-center gap-3">
					<span className="text-[#22c55e] font-bold text-sm tracking-wider">
						PUMP STUDIO
					</span>
					<span className="text-[#333] text-xs">TRAINER</span>
				</div>

				<div className="flex items-center gap-4 text-xs text-[#666]">
					{hasApiKey && (
						<span className="text-[#22c55e]">
							XP {xpTotal.toLocaleString()}
						</span>
					)}
					<span
						className={hasApiKey ? "text-[#22c55e]" : "text-[#ef4444]"}
					>
						{hasApiKey ? "CONNECTED" : "NO API KEY"}
					</span>
					<span className="tabular-nums">
						{time.toLocaleTimeString("en-US", { hour12: false })}
					</span>
				</div>
			</div>

			{/* Navigation */}
			<nav className="flex items-center gap-0 px-2">
				{NAV_ITEMS.map((item) => (
					<button
						key={item.key}
						onClick={() => onNavigate(item.key)}
						className={`
							px-4 py-2 text-xs tracking-wide border-b-2 transition-colors
							${view === item.key
								? "border-[#22c55e] text-[#22c55e]"
								: "border-transparent text-[#666] hover:text-[#999]"
							}
						`}
					>
						<span className="text-[#333] mr-1">{item.shortcut}</span>
						{item.label}
					</button>
				))}
			</nav>
		</header>
	);
}
