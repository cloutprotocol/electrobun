/* ------------------------------------------------------------------ */
/*  Formatting utilities                                                */
/* ------------------------------------------------------------------ */

export function formatUsd(n: number): string {
	if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
	if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
	if (n >= 1) return `$${n.toFixed(2)}`;
	if (n >= 0.01) return `$${n.toFixed(4)}`;
	return `$${n.toFixed(6)}`;
}

export function formatCompact(n: number): string {
	if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
	if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
	return n.toFixed(0);
}

export function formatPct(n: number): string {
	const sign = n > 0 ? "+" : "";
	return `${sign}${n.toFixed(1)}%`;
}

export function truncate(s: string, len: number): string {
	return s.length > len ? s.slice(0, len - 1) + "\u2026" : s;
}

export function timeAgo(ts: number): string {
	const secs = Math.floor((Date.now() - ts) / 1000);
	if (secs < 60) return `${secs}s ago`;
	if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
	if (secs < 86400) return `${Math.floor(secs / 3600)}h ago`;
	return `${Math.floor(secs / 86400)}d ago`;
}
