/**
 * Host half of dsh-plugin-desktop-notify.
 *
 * The browser half owns presentation (it raises the system notification and
 * navigates on click), but the client API only exposes the Session list —
 * approvals and user questions never reach it. The host therefore watches the
 * Session event firehose, keeps a short queue of "the user is needed" moments,
 * and serves it on one tiny route the page polls.
 *
 * The host is also the only half that stays alive while the phone sleeps, so
 * anything that must reach a locked phone is sent from here.
 */
import { readFileSync, writeFileSync, mkdirSync, chmodSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const ROUTE = "/desktop-notify/pending";
const CONFIG_ROUTE = "/desktop-notify/config";
/** Runtime switches live outside the Loader row so the GUI can change them. */
const STATE_DIR = join(process.env.DSH_HOME ?? join(homedir(), ".dsh"), "state");
const STATE_FILE = join(STATE_DIR, "desktop-notify.json");
const MAX_QUEUE = 512;
/**
 * Category the plugin's own phone push uses.
 *
 * DSH Mobile already pushes every kind this plugin records, and the built-in
 * push and a host push share one per-device switch. A host push in the same
 * category would therefore land next to the built-in one, and the phone would
 * ring twice for one moment. "plan" is the category DSH Mobile reserves for
 * plan reviews, which this plugin never records, so the plugin's push and the
 * built-in one never meet.
 */
const PHONE_CATEGORY = "plan";
/** Title and body limits of the push payload. */
const PHONE_TITLE_MAX = 80;
const PHONE_BODY_MAX = 200;
/** Read a request body, with a cap. */
function readBody(req, limit = 8192) {
	return new Promise((resolve) => {
		let body = "";
		req.on("data", (chunk) => {
			body += chunk;
			if (body.length > limit) req.destroy();
		});
		req.on("end", () => resolve(body));
		req.on("error", () => resolve(""));
	});
}

/** Current runtime switches. */
function readState() {
	try {
		return JSON.parse(readFileSync(STATE_FILE, "utf8")) ?? {};
	} catch {
		return {};
	}
}

function writeState(patch) {
	const next = { ...readState(), ...patch };
	try {
		mkdirSync(STATE_DIR, { recursive: true });
		writeFileSync(STATE_FILE, `${JSON.stringify(next, null, 1)}\n`);
		// The file may hold a push key: keep it to the owner.
		chmodSync(STATE_FILE, 0o600);
	} catch {
		// A read-only home only loses the toggle, never the notifications.
	}
	return next;
}

/**
 * One queued notification the browser has not consumed yet. The counter is
 * monotonic across restarts: a page that kept its cursor across a host
 * restart must still see what comes next.
 */
let nextId = Date.now();

export function apply(ctx, config) {
	const rowNotifyInForeground = !config || config.notifyInForeground !== false;
	const rowMobileSilent = config?.mobileSilent === true;
	const rowPhoneText = config?.phoneText === "plugin" ? "plugin" : "upstream";
	const settings = () => {
		const state = readState();
		return {
			enabled: state.enabled !== false,
			notifyInForeground:
				typeof state.notifyInForeground === "boolean" ? state.notifyInForeground : rowNotifyInForeground,
			mobileSilent: typeof state.mobileSilent === "boolean" ? state.mobileSilent : rowMobileSilent,
			phoneText: state.phoneText === "plugin" || state.phoneText === "upstream" ? state.phoneText : rowPhoneText,
			phoneCategory: PHONE_CATEGORY
		};
	};
	/** Consumed-by-id queue; the browser asks for everything after its cursor. */
	let queue = [];
	/** The phone's web push service; DSH Mobile owns it, so it may be absent. */
	let phonePush = null;
	ctx.inject(["mobilePush"], (scoped) => {
		phonePush = scoped.mobilePush;
	});
	const titles = new Map();
	/** Last assistant reply per Session — the point of the finished turn. */
	const lastReply = new Map();

	const titleOf = (session) => {
		const id = session?.header?.id;
		const title = id === undefined ? undefined : titles.get(id);
		if (title) return title;
		const cwd = session?.header?.cwd ?? "";
		const base = cwd.split("/").filter(Boolean).pop();
		return base || "DeepSeek Harness";
	};

	/** Text blocks of one assistant message. */
	const textOf = (message) => {
		const parts = message?.content;
		if (!Array.isArray(parts)) return "";
		return parts
			.filter((part) => part?.type === "text" && typeof part.text === "string")
			.map((part) => part.text)
			.join("\n")
			.trim();
	};

	/** First meaningful line, collapsed and capped. */
	const pick = (text, max = 88) => {
		if (!text) return "";
		const line = text.split("\n").map((item) => item.trim()).find((item) => item.length > 0) ?? "";
		const flat = line.replace(/\s+/g, " ");
		return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat;
	};

	/** The user's question text out of an `ask_user_question` call. */
	const questionOf = (raw) => {
		try {
			const parsed = JSON.parse(raw);
			const first = Array.isArray(parsed?.questions) ? parsed.questions[0] : parsed;
			return typeof first?.question === "string" ? first.question : "";
		} catch (error) {
			return "";
		}
	};

	const push = (session, kind, body) => {
		const sessionId = session?.header?.id;
		if (sessionId === undefined) return;
		if (!settings().enabled) return;
		const title = titleOf(session);
		queue.push({
			id: nextId++,
			at: Date.now(),
			kind,
			sessionId,
			title,
			body
		});
		// The queue is a delivery log, not a lookup table: one entry per moment,
		// so the same Session can hold many of them. Nothing ever removes an
		// entry, so the log needs a bound. It is generous on purpose — a phone
		// whose page was suspended must still get everything that piled up.
		if (queue.length > MAX_QUEUE) queue = queue.slice(-MAX_QUEUE);
		if (settings().phoneText === "plugin") notifyPhone(sessionId, title, body);
	};

	/**
	 * Send this moment to the phone with the plugin's own words.
	 *
	 * The host is the only half alive while the phone sleeps, so the push has
	 * to start here. DSH Mobile's web push is the phone's only lock-screen
	 * channel, and its own push carries fixed wording per category; a host
	 * plugin may put its own title and body into it instead.
	 */
	const notifyPhone = (sessionId, title, body) => {
		const service = phonePush ?? ctx.mobilePush;
		if (!service || typeof service.notify !== "function") return;
		const text = (value, maximum) => {
			const flat = String(value ?? "")
				.replace(/[\u0000-\u001f\u007f]+/gu, " ")
				.trim();
			return flat.length > maximum ? flat.slice(0, maximum) : flat;
		};
		const pushTitle = text(title, PHONE_TITLE_MAX);
		const pushBody = text(body, PHONE_BODY_MAX);
		if (!pushTitle || !pushBody) return;
		Promise.resolve()
			.then(() =>
				service.notify({
					sessionId,
					title: pushTitle,
					body: pushBody,
					category: PHONE_CATEGORY
				})
			)
			.catch(() => {
				// No push runtime, no paired phone: the browser half still notifies.
			});
	};

	ctx.on("session/event", (session, event) => {
		try {
			const id = session?.header?.id;
			if (id === undefined) return;
			switch (event?.type) {
				case "session/title":
					if (typeof event.data?.title === "string") titles.set(id, event.data.title);
					return;
				case "assistant/message":
					lastReply.set(id, textOf(event.data?.message));
					return;
				case "turn/end": {
					// A subagent turn is not the user's business: one root turn, one moment.
					const parent = session?.header?.parentSession;
					if (parent !== undefined && parent !== null) return;
					const summary = pick(lastReply.get(id) ?? "");
					push(session, "stop", summary || "回合结束");
					return;
				}
				case "approval/asked": {
					const tool = event.data?.toolName ?? "工具";
					push(session, "approval", `需要批准：${tool}`);
					return;
				}
				case "tool/call":
					if (event.data?.name === "ask_user_question") {
						const question = pick(questionOf(event.data?.arguments), 80);
						push(session, "question", question ? `在等你回答：${question}` : "在等你回答");
					}
					return;
				default:
					return;
			}
		} catch (error) {
			// A notification must never disturb the run.
		}
	});

	ctx.inject(["webServer"], (scoped) => {
		try {
			const dispose = scoped.webServer.register({
				kind: "exact",
				path: ROUTE,
				handler: (req, res) => {
					const url = new URL(req.url ?? ROUTE, "http://127.0.0.1");
					const after = Number(url.searchParams.get("after") ?? "0");
					const cursor = Number.isFinite(after) ? after : 0;
					const notifications = queue.filter((item) => item.id > cursor);
					res.setHeader("content-type", "application/json; charset=utf-8");
					res.setHeader("cache-control", "no-store");
					const current = settings();
					res.end(JSON.stringify({ notifications, ...current }));
				}
			});
			scoped.effect(() => dispose, "desktop-notify: pending route");

			const disposeConfig = scoped.webServer.register({
				kind: "exact",
				path: CONFIG_ROUTE,
				handler: async (req, res) => {
					res.setHeader("content-type", "application/json; charset=utf-8");
					res.setHeader("cache-control", "no-store");
					if (req.method === "POST") {
						try {
							const patch = JSON.parse((await readBody(req)) || "{}");
							const clean = {};
							if (typeof patch.enabled === "boolean") clean.enabled = patch.enabled;
							if (typeof patch.notifyInForeground === "boolean") clean.notifyInForeground = patch.notifyInForeground;
							if (typeof patch.mobileSilent === "boolean") clean.mobileSilent = patch.mobileSilent;
							if (patch.phoneText === "plugin" || patch.phoneText === "upstream") clean.phoneText = patch.phoneText;
							writeState(clean);
							res.end(JSON.stringify(settings()));
						} catch (error) {
							res.statusCode = 400;
							res.end(JSON.stringify({ error: "invalid JSON body" }));
						}
						return;
					}
					res.end(JSON.stringify(settings()));
				}
			});
			scoped.effect(() => disposeConfig, "desktop-notify: config route");
		} catch (error) {
			// Running without a web server (headless) simply has no browser half.
		}
	});
}
