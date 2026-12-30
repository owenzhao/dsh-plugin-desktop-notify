import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const HOME = mkdtempSync(join(tmpdir(), "dsh-desktop-notify-test-"));
process.env.DSH_HOME = HOME;
mkdirSync(join(HOME, "state"), { recursive: true });
writeFileSync(join(HOME, "state", "desktop-notify.json"), JSON.stringify({ enabled: true, phoneText: "plugin" }));

const { apply, screenAlertEvent } = await import("../lib/index.js");

const tick = () => new Promise((resolve) => setImmediate(resolve));

function host(options = {}) {
	const listeners = new Map();
	let pendingHandler;
	const pushes = [];
	const mobilePush = {
		notify(input) {
			pushes.push(input);
			return Promise.resolve(1);
		}
	};
	const settings = { describe: () => [] };
	const ctx = {
		on(event, fn) {
			if (!listeners.has(event)) listeners.set(event, []);
			listeners.get(event).push(fn);
		},
		inject(names, callback) {
			if (names.includes("webServer")) {
				callback({
					webServer: {
						register(route) {
							if (route.path === "/desktop-notify/pending") pendingHandler = route.handler;
							return () => {};
						}
					},
					effect() {}
				});
			} else if (names.includes("settings")) {
				callback({ settings });
			} else if (names.includes("mobilePush")) {
				callback({ mobilePush });
			}
		},
		effect() {},
		reflect: {
			get(name) {
				if (name === "userQuestions") return options.userQuestions;
				if (name === "settings") return settings;
				return undefined;
			}
		},
		get(name) {
			return name === "userQuestions" ? options.userQuestions : undefined;
		}
	};
	apply(ctx, undefined);
	return { listeners, pushes, pending: (after = 0) => pending(pendingHandler, after) };
}

function pending(handler, after) {
	const res = {
		statusCode: 200,
		writableEnded: false,
		headers: {},
		setHeader(key, value) { this.headers[key] = value; },
		end(body) { this.body = body; this.writableEnded = true; }
	};
	const req = { url: `/desktop-notify/pending?after=${after}`, method: "GET", on() {}, destroy() {} };
	handler(req, res);
	return JSON.parse(res.body);
}

function question(overrides = {}) {
	return {
		agent: { session: { header: { id: "session-test", cwd: "/tmp/demo" } } },
		questions: [{
			id: "cua-app-access",
			question: "Allow computer use to control Xcode?",
			options: [{ label: "Allow for this session" }, { label: "Deny" }],
			intent: { kind: "approval", approve: "Allow for this session", reject: "Deny", subject: { name: "Xcode" } }
		}],
		signal: new AbortController().signal,
		...overrides
	};
}

test("a timed question carries its deadline to the phone and withdraws when the request aborts", async () => {
	let watchedId;
	const userQuestions = {
		async *watchTimeout(_agent, id) {
			watchedId = id;
			yield { remainingMs: 30_000 };
		}
	};
	const h = host({ userQuestions });
	const listener = h.listeners.get("user-questions/request")[0];
	const controller = new AbortController();
	let resolveAnswer;
	const answer = new Promise((resolve) => { resolveAnswer = resolve; });

	const returned = listener(question({ signal: controller.signal, timeout: { id: "deadline-1" } }), () => answer);
	assert.equal(returned, answer, "the waterfall answer promise is passed through");
	await tick();

	const [item] = h.pending().notifications;
	assert.equal(item.kind, "approval");
	assert.match(item.body, /Xcode/);
	assert.equal(watchedId, "deadline-1");
	assert.equal(h.pushes.length, 1);
	assert.equal(h.pushes[0].category, "plan");
	const remaining = h.pushes[0].expiresAt - Date.now();
	assert.ok(remaining > 28_000 && remaining <= 30_000, `phone expiry follows the prompt: ${remaining}`);

	// A timeout rejects the ask without necessarily settling the answer chain.
	controller.abort();
	await tick();
	const [withdrawal] = h.pending(item.id).notifications;
	assert.equal(withdrawal.kind, "withdrawn");
	assert.equal(withdrawal.ref, item.id);

	resolveAnswer({ answers: [] });
	await tick();
	assert.equal(h.pending(item.id).notifications.length, 1, "the answer must not withdraw twice");
});

test("a question answered before it is shown does not reach the phone", async () => {
	const h = host();
	const listener = h.listeners.get("user-questions/request")[0];
	await listener(question(), () => Promise.resolve({ answers: [] }));
	await tick();
	const notifications = h.pending().notifications;
	assert.deepEqual(notifications.map((item) => item.kind), ["approval", "withdrawn"]);
	assert.equal(h.pushes.length, 0);
});

test("an untimed question still notifies and withdraws once answered", async () => {
	const h = host();
	const listener = h.listeners.get("user-questions/request")[0];
	let resolveAnswer;
	const answer = new Promise((resolve) => { resolveAnswer = resolve; });
	const returned = listener(question(), () => answer);
	await tick();
	assert.equal(h.pushes.length, 1);
	assert.equal("expiresAt" in h.pushes[0], false);
	resolveAnswer({ answers: [] });
	await returned;
	await tick();
	const all = h.pending().notifications;
	assert.equal(all.length, 2);
	assert.equal(all[1].kind, "withdrawn");
	assert.equal(all[1].ref, all[0].id);
});

test("the replayd log line opens the screen-recording prompt and its answer closes it", () => {
	const opening = "2026-12-29 08:57:15.491 Df replayd[79959:2872c6]  [INFO] +[SCAlert userAcknowledgementAlertWithBundleID:]:35";
	const shown = "2026-12-29 08:57:15.689 Df replayd[79959:2872c6]  [INFO] +[SCAlert showAlertWithTitle:bodyText:defaultButtonText:secondaryButtonText:url:requireReponse:imageURL:]:145";
	const accepted = "2026-12-29 08:57:20.000 Df replayd[79959:2872c6]  [INFO] +[SCAlert showAlertWithTitle:bodyText:defaultButtonText:secondaryButtonText:url:requireReponse:imageURL:]:161 user acknowledgement accepted";
	const refused = "2026-12-29 08:57:27.129 Df replayd[79959:2872c6]  [INFO] +[SCAlert showAlertWithTitle:bodyText:defaultButtonText:secondaryButtonText:url:requireReponse:imageURL:]:161 user acknowledgement refused";
	assert.equal(screenAlertEvent(opening), "open");
	assert.equal(screenAlertEvent(shown), undefined);
	assert.equal(screenAlertEvent(accepted), "close");
	assert.equal(screenAlertEvent(refused), "close");
	assert.equal(screenAlertEvent("2026-12-29 08:57:15.000 Df replayd[79959:2872c6] after 30.00 minutes, user acknowledgement required"), undefined);
	assert.equal(screenAlertEvent("unrelated"), undefined);
});

// ---------------------------------------------------------------------------
// Browser half: run lib/client.js against a small mock browser.

function client() {
	const source = readFileSync(fileURLToPath(new URL("../lib/client.js", import.meta.url)), "utf8");
	const storage = new Map([["dsh.notify.hello-shown", "1"]]);
	const localStorage = {
		getItem(key) { return storage.has(key) ? storage.get(key) : null; },
		setItem(key, value) { storage.set(key, String(value)); },
		removeItem(key) { storage.delete(key); }
	};
	const NOTIFICATIONS = [];
	class FakeNotification {
		static permission = "granted";
		static requestPermission() { return Promise.resolve("granted"); }
		constructor(title, body) {
			this.title = title;
			this.body = body.body;
			this.closed = false;
			this.onclick = null;
			this.onclose = null;
			NOTIFICATIONS.push(this);
		}
		close() {
			if (this.closed) return;
			this.closed = true;
			if (typeof this.onclose === "function") this.onclose();
		}
	}

	const document = {
		hidden: false,
		visibilityState: "visible",
		hasFocus: () => true,
		addEventListener() {},
		removeEventListener() {},
		querySelector() { return null; },
		querySelectorAll() { return []; },
		getElementById() { return null; },
		createElement() { return { style: {}, textContent: "", appendChild() {}, remove() {} }; },
		body: { appendChild() {} },
		documentElement: { appendChild() {} }
	};
	const window = {
		localStorage,
		location: new URL("http://127.0.0.1/"),
		history: { state: null, replaceState() {} },
		addEventListener() {},
		removeEventListener() {},
		focus() {},
		matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
	};
	window.window = window;

	const queued = [];
	const waiters = [];
	const pushResponse = (body) => {
		if (waiters.length > 0) waiters.shift()(body);
		else queued.push(body);
	};
	const fetch = async (url, init = {}) => {
		if (String(url).startsWith("/mobile-access/")) return { ok: false, status: 404, json: async () => ({}) };
		const body = await new Promise((resolve, reject) => {
			const signal = init.signal;
			if (signal?.aborted) return reject(new Error("aborted"));
			const onAbort = () => reject(new Error("aborted"));
			signal?.addEventListener("abort", onAbort, { once: true });
			const accept = (value) => {
				signal?.removeEventListener("abort", onAbort);
				resolve(value);
			};
			if (queued.length > 0) accept(queued.shift());
			else waiters.push(accept);
		});
		return { ok: true, status: 200, json: async () => body };
	};

	const sandbox = {
		window, document, localStorage, fetch, Notification: FakeNotification,
		URL, URLSearchParams, AbortController, AbortSignal,
		setTimeout, clearTimeout, setInterval, clearInterval, queueMicrotask,
		console, TextEncoder, TextDecoder, structuredClone,
		navigator: { userAgent: "test" },
		location: window.location, history: window.history
	};
	sandbox.globalThis = sandbox;

	let moduleExports;
	window.__ModuleLoader__ = {
		load(definition) {
			moduleExports = definition.factory((name) => {
				if (name === "react") return { createElement: () => null };
				throw new Error(`unexpected require: ${name}`);
			});
		}
	};
	vm.runInNewContext(source, sandbox, { filename: "client.js" });

	const disposers = [];
	const ctx = {
		locale: { register: () => () => {}, bind: () => (key) => key },
		slots: { inject: (_name, callback) => callback(), register: () => () => {} },
		effect(fn) {
			const cleanup = fn();
			if (typeof cleanup === "function") disposers.push(cleanup);
		},
		uiWorkspace: { selection: { getSnapshot: () => ({ sessionId: "session-test" }) }, openSession() {} },
		sessions: {
			list: {
				getSnapshot: () => ({ ids: [], byId: {} }),
				subscribe: () => () => {},
				refresh: async () => {}
			}
		}
	};
	moduleExports.apply(ctx);
	return {
		NOTIFICATIONS,
		pushResponse,
		dispose() { for (const cleanup of disposers) try { cleanup(); } catch {} }
	};
}

const settings = { notifyInForeground: true, mobileSilent: false, phoneText: "upstream", phoneCategory: "plan" };

test("a live withdrawal closes the notification it raised", async () => {
	const env = client();
	await tick();
	env.pushResponse({
		notifications: [{ id: 1, at: Date.now(), kind: "approval", sessionId: "session-test", title: "Demo", body: "需要授权：Xcode" }],
		waited: false,
		...settings
	});
	await new Promise((resolve) => setTimeout(resolve, 10));
	assert.equal(env.NOTIFICATIONS.length, 1);
	assert.equal(env.NOTIFICATIONS[0].closed, false);
	env.pushResponse({
		notifications: [{ id: 2, at: Date.now(), kind: "withdrawn", ref: 1 }],
		waited: false,
		...settings
	});
	await new Promise((resolve) => setTimeout(resolve, 10));
	assert.equal(env.NOTIFICATIONS[0].closed, true);
	env.dispose();
});

test("a fresh page does not replay a question already withdrawn in the same queue", async () => {
	const env = client();
	await tick();
	const at = Date.now();
	env.pushResponse({
		notifications: [
			{ id: 10, at: at - 30_000, kind: "approval", sessionId: "session-test", title: "Demo", body: "需要授权：Xcode" },
			{ id: 11, at, kind: "withdrawn", ref: 10 }
		],
		waited: false,
		...settings
	});
	await new Promise((resolve) => setTimeout(resolve, 10));
	assert.equal(env.NOTIFICATIONS.length, 0);
	env.dispose();
});

test("the macOS screen-recording prompt is shown without a session and withdrawn when answered", async () => {
	const env = client();
	await tick();
	const at = Date.now();
	env.pushResponse({
		notifications: [{ id: 20, at, kind: "screen", title: "DeepSeek Harness", body: "系统在等你允许屏幕录制" }],
		waited: false,
		...settings
	});
	await new Promise((resolve) => setTimeout(resolve, 10));
	assert.equal(env.NOTIFICATIONS.length, 1);
	assert.equal(env.NOTIFICATIONS[0].title, "DeepSeek Harness");
	assert.equal(env.NOTIFICATIONS[0].body, "系统在等你允许屏幕录制");
	assert.equal(env.NOTIFICATIONS[0].closed, false);
	env.pushResponse({
		notifications: [{ id: 21, at: at + 1, kind: "withdrawn", ref: 20 }],
		waited: false,
		...settings
	});
	await new Promise((resolve) => setTimeout(resolve, 10));
	assert.equal(env.NOTIFICATIONS[0].closed, true);
	env.dispose();
});
