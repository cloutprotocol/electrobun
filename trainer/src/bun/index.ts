import { BrowserWindow, Updater, Utils } from "electrobun/bun";
import { PumpStudioApi } from "./api";
import { Orchestrator } from "./orchestrator";
import { ConfigStore } from "./config";

/* ------------------------------------------------------------------ */
/*  App bootstrap                                                       */
/* ------------------------------------------------------------------ */

const DEV_SERVER_PORT = 5173;
const DEV_SERVER_URL = `http://localhost:${DEV_SERVER_PORT}`;

async function getMainViewUrl(): Promise<string> {
	const channel = await Updater.localInfo.channel();
	if (channel === "dev") {
		try {
			await fetch(DEV_SERVER_URL, { method: "HEAD" });
			console.log(`[trainer] HMR enabled: ${DEV_SERVER_URL}`);
			return DEV_SERVER_URL;
		} catch {
			console.log("[trainer] Vite not running, using bundled view");
		}
	}
	return "views://mainview/index.html";
}

const url = await getMainViewUrl();

const mainWindow = new BrowserWindow({
	title: "Pump Studio Trainer",
	url,
	frame: {
		width: 1280,
		height: 860,
		x: 100,
		y: 100,
	},
});

/* ------------------------------------------------------------------ */
/*  Services                                                            */
/* ------------------------------------------------------------------ */

const config = new ConfigStore();
const api = new PumpStudioApi(() => config.get().apiKey);
const orchestrator = new Orchestrator(() => config.get());

let autoTrainingActive = false;

/* ------------------------------------------------------------------ */
/*  IPC: postMessage bridge (Bun <-> Webview)                           */
/* ------------------------------------------------------------------ */

mainWindow.on("message", async (event: { data: string }) => {
	try {
		const msg = JSON.parse(event.data);
		const { type, payload, id } = msg;

		const reply = (responseType: string, data: unknown) => {
			mainWindow.postMessage(JSON.stringify({ type: responseType, payload: data, id }));
		};

		switch (type) {
			case "getMarket": {
				const tokens = await api.getMarket(payload.tab, payload.limit);
				reply("marketResult", { tokens });
				break;
			}

			case "getDataPoint": {
				const dataPoint = await api.getDataPoint(payload.mint);
				reply("dataPointResult", { dataPoint });
				break;
			}

			case "getAnalysisStats": {
				const stats = await api.getAnalysisStats(payload.limit);
				reply("statsResult", { stats });
				break;
			}

			case "submitAnalysis": {
				const result = await api.submitAnalysis(payload.payload);
				reply("submitResult", { result });
				break;
			}

			case "orchestrateAnalysis": {
				const result = await orchestrator.analyze(payload.dataPoint);
				reply("orchestratorResult", { result });
				break;
			}

			case "saveConfig": {
				config.save(payload.config);
				reply("configResult", { config: config.get() });
				break;
			}

			case "loadConfig": {
				reply("configResult", { config: config.get() });
				break;
			}

			case "startAutoTraining": {
				autoTrainingActive = true;
				runAutoTraining(payload.mints, reply);
				break;
			}

			case "stopAutoTraining": {
				autoTrainingActive = false;
				break;
			}

			default:
				reply("error", { message: `Unknown message type: ${type}` });
		}
	} catch (err) {
		const errorMsg = err instanceof Error ? err.message : String(err);
		mainWindow.postMessage(JSON.stringify({
			type: "error",
			payload: { message: errorMsg },
		}));
	}
});

/* ------------------------------------------------------------------ */
/*  Auto-training loop                                                  */
/* ------------------------------------------------------------------ */

async function runAutoTraining(
	mints: string[],
	reply: (type: string, data: unknown) => void,
) {
	let totalXp = 0;
	let tokensAnalyzed = 0;

	for (const mint of mints) {
		if (!autoTrainingActive) break;

		try {
			reply("trainingProgress", { mint, step: "fetching" });
			const dp = await api.getDataPoint(mint);

			reply("trainingProgress", { mint, step: "analyzing" });
			const analysis = await orchestrator.analyze(dp);

			reply("trainingProgress", { mint, step: "submitting" });
			const result = await api.submitAnalysis({
				mint,
				sentiment: analysis.sentiment,
				score: analysis.score,
				summary: analysis.summary,
				snapshot: buildSnapshot(dp),
				quant: {
					riskLevel: analysis.riskLevel,
					riskFactors: analysis.riskFactors,
					buyPressure: analysis.buyPressure,
					volatilityScore: analysis.volatilityScore,
					liquidityDepth: analysis.liquidityDepth,
					holderConcentration: analysis.holderConcentration,
					trendDirection: analysis.trendDirection,
					volumeProfile: analysis.volumeProfile,
				},
			});

			if (result.xpEarned) totalXp += result.xpEarned;
			tokensAnalyzed++;

			reply("trainingProgress", {
				mint,
				step: "done",
				xpEarned: result.xpEarned,
			});

			// Respect rate limits
			const cfg = config.get();
			const delay = Math.max(cfg.analyzeInterval * 1000, 6000);
			await new Promise((r) => setTimeout(r, delay));
		} catch (err) {
			reply("trainingProgress", {
				mint,
				step: "error",
				error: err instanceof Error ? err.message : String(err),
			});
		}
	}

	reply("trainingComplete", { totalXp, tokensAnalyzed });
	autoTrainingActive = false;
}

function buildSnapshot(dp: { priceUsd: number; marketCap: number; volume24h: number; liquidity: number; holderCount: number; top10HolderPct: number; buys24h: number; sells24h: number; bondingProgress: number }) {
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

/* ------------------------------------------------------------------ */
/*  Lifecycle                                                           */
/* ------------------------------------------------------------------ */

mainWindow.on("close", () => {
	autoTrainingActive = false;
	Utils.quit();
});

console.log("[trainer] Pump Studio Trainer started");
