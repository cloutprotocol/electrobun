import { useState, useEffect } from "react";
import { request } from "../lib/rpc";
import { formatUsd, formatPct } from "../lib/format";
import type { MarketToken } from "../../shared/types";

interface TokenBrowserProps {
	onSelect: (mint: string) => void;
}

const TABS = ["all", "live", "new", "graduated"] as const;

export function TokenBrowser({ onSelect }: TokenBrowserProps) {
	const [tokens, setTokens] = useState<MarketToken[]>([]);
	const [tab, setTab] = useState<string>("all");
	const [loading, setLoading] = useState(true);
	const [search, setSearch] = useState("");

	useEffect(() => {
		loadTokens();
	}, [tab]);

	async function loadTokens() {
		setLoading(true);
		try {
			const res = await request<{ tokens: MarketToken[] }>("getMarket", {
				tab,
				limit: 50,
			});
			setTokens(res.tokens);
		} catch (err) {
			console.error("Failed to load tokens:", err);
		} finally {
			setLoading(false);
		}
	}

	const filtered = search
		? tokens.filter(
				(t) =>
					t.name.toLowerCase().includes(search.toLowerCase()) ||
					t.symbol.toLowerCase().includes(search.toLowerCase()) ||
					t.mint.toLowerCase().includes(search.toLowerCase()),
			)
		: tokens;

	return (
		<div className="flex flex-col h-full">
			{/* Toolbar */}
			<div className="flex items-center gap-2 px-4 py-3 border-b border-[#1c1c1c]">
				<div className="flex gap-0">
					{TABS.map((t) => (
						<button
							key={t}
							onClick={() => setTab(t)}
							className={`px-3 py-1 text-xs uppercase ${
								tab === t
									? "bg-[#1c1c1c] text-[#22c55e]"
									: "text-[#666] hover:text-[#999]"
							}`}
						>
							{t}
						</button>
					))}
				</div>

				<div className="flex-1" />

				<input
					type="text"
					placeholder="Search tokens..."
					value={search}
					onChange={(e) => setSearch(e.target.value)}
					className="bg-[#111] border border-[#1c1c1c] text-[#ccc] text-xs px-3 py-1.5 w-64 focus:outline-none focus:border-[#333] placeholder-[#444]"
				/>

				<button
					onClick={loadTokens}
					className="text-xs text-[#666] hover:text-[#22c55e] px-2 py-1"
				>
					REFRESH
				</button>
			</div>

			{/* Token list */}
			<div className="flex-1 overflow-y-auto">
				{loading ? (
					<div className="flex items-center justify-center h-48 text-[#666] text-xs">
						Loading tokens...
					</div>
				) : (
					<table className="w-full text-xs">
						<thead className="sticky top-0 bg-[#0a0a0a] border-b border-[#1c1c1c]">
							<tr className="text-[#666] text-left">
								<th className="px-4 py-2 font-normal">#</th>
								<th className="px-4 py-2 font-normal">TOKEN</th>
								<th className="px-4 py-2 font-normal text-right">MCAP</th>
								<th className="px-4 py-2 font-normal text-right">PRICE</th>
								<th className="px-4 py-2 font-normal text-center">STATUS</th>
								<th className="px-4 py-2 font-normal text-right">ACTION</th>
							</tr>
						</thead>
						<tbody>
							{filtered.map((token, i) => (
								<tr
									key={token.mint}
									className="border-b border-[#111] hover:bg-[#111] cursor-pointer transition-colors"
									onClick={() => onSelect(token.mint)}
								>
									<td className="px-4 py-2 text-[#444]">{i + 1}</td>
									<td className="px-4 py-2">
										<div className="flex items-center gap-2">
											{token.image_uri && (
												<img
													src={token.image_uri}
													alt=""
													className="w-5 h-5 rounded-full"
												/>
											)}
											<div>
												<span className="text-[#ccc] font-medium">
													{token.symbol}
												</span>
												<span className="text-[#444] ml-2">{token.name}</span>
											</div>
										</div>
									</td>
									<td className="px-4 py-2 text-right text-[#999] tabular-nums">
										{token.usd_market_cap
											? formatUsd(token.usd_market_cap)
											: "—"}
									</td>
									<td className="px-4 py-2 text-right text-[#999] tabular-nums">
										{token.priceUsd
											? formatUsd(token.priceUsd)
											: "—"}
									</td>
									<td className="px-4 py-2 text-center">
										{token.is_currently_live && (
											<span className="text-[#ef4444] text-[10px]">LIVE</span>
										)}
										{token.complete === false && (
											<span className="text-[#eab308] text-[10px]">CURVE</span>
										)}
									</td>
									<td className="px-4 py-2 text-right">
										<button
											onClick={(e) => {
												e.stopPropagation();
												onSelect(token.mint);
											}}
											className="text-[#22c55e] hover:text-[#16a34a] text-[10px] uppercase tracking-wider"
										>
											ANALYZE
										</button>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				)}
			</div>
		</div>
	);
}
