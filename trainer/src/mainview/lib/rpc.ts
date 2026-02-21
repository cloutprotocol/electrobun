/* ------------------------------------------------------------------ */
/*  RPC bridge: Webview <-> Bun main process via postMessage             */
/* ------------------------------------------------------------------ */

type Handler = (payload: unknown) => void;

const handlers = new Map<string, Set<Handler>>();
let msgId = 0;
const pendingRequests = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();

// Listen for messages from Bun main process
window.addEventListener("message", (event) => {
	try {
		const msg = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
		const { type, payload, id } = msg;

		// Resolve pending request if id matches
		if (id !== undefined && pendingRequests.has(id)) {
			const pending = pendingRequests.get(id)!;
			pendingRequests.delete(id);
			if (type === "error") {
				pending.reject(new Error(payload?.message ?? "Unknown error"));
			} else {
				pending.resolve(payload);
			}
			return;
		}

		// Fire event handlers
		const typeHandlers = handlers.get(type);
		if (typeHandlers) {
			for (const handler of typeHandlers) {
				handler(payload);
			}
		}
	} catch {
		// ignore malformed messages
	}
});

/** Send a message to the Bun main process and await a response */
export function request<T = unknown>(type: string, payload: unknown = {}): Promise<T> {
	return new Promise((resolve, reject) => {
		const id = ++msgId;
		pendingRequests.set(id, {
			resolve: resolve as (v: unknown) => void,
			reject,
		});

		// Timeout after 30s
		setTimeout(() => {
			if (pendingRequests.has(id)) {
				pendingRequests.delete(id);
				reject(new Error(`Request ${type} timed out`));
			}
		}, 30_000);

		window.postMessage(JSON.stringify({ type, payload, id }), "*");
	});
}

/** Send a fire-and-forget message */
export function send(type: string, payload: unknown = {}): void {
	window.postMessage(JSON.stringify({ type, payload }), "*");
}

/** Subscribe to messages of a given type from the main process */
export function on(type: string, handler: Handler): () => void {
	if (!handlers.has(type)) handlers.set(type, new Set());
	handlers.get(type)!.add(handler);
	return () => {
		handlers.get(type)?.delete(handler);
	};
}
