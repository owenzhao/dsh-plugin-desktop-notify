/**
 * Host half of @owenzhao_is_here/dsh-desktop-notify.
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
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";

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

/**
 * How long a long-poll request may wait before it answers empty.
 *
 * A phone page in the background has its timers throttled by the browser, so
 * a plain poll can take a minute to notice a new moment. A held request is
 * not a timer, so the answer arrives as soon as the moment does.
 */
const WAIT_MAX_MS = 20000;
/** How many long-poll requests may wait at the same time. */
const WAITERS_MAX = 32;

/**
 * The tag the Android App gives its own task notification.
 *
 * The App and this plugin post into the same notification slot: same id and
 * same channel, so only the tag decides whether Android shows one
 * notification or two. The App builds that tag from the Session id and the
 * turn number, so the plugin can build the same one — Android then replaces
 * the App's notification instead of stacking this plugin's on top of it.
 *
 * Known limit: the App's background path uses `dsh-task-bg-` in the debug
 * build and after upstream #395, but `dsh-task-done-` in the 0.7.3 release,
 * so the replacement only lands on the former. A mismatch is harmless: the
 * two notifications simply show side by side, as they do today.
 *
 * @param sessionId - the opaque Session id.
 * @param turn - the turn number the App counts with.
 * @returns the App's tag for that Session and turn.
 */
function appTaskTag(sessionId, turn) {
	const digest = createHash("sha256").update(JSON.stringify(sessionId)).digest("hex").slice(0, 32);
	return `dsh-task-bg-${digest}-${turn}`;
}

/**
 * The turn number, counted the way the App counts it: a safe non-negative
 * integer, anything else counts as 0.
 */
function turnNumber(value) {
	return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

/**
 * Whether one line of replayd's unified log opens or closes the macOS screen
 * recording consent alert.
 *
 * macOS 15 and later draws this prompt from its own service, not from DSH, so
 * it never reaches the Session event stream or the user-questions waterfall.
 * The log is the dependable cue: the alert's entry line opens the wait, and
 * the user's answer on the same line closes it.
 * @param line - one compact `log stream` line from replayd.
 * @returns "open", "close", or undefined for unrelated log lines.
 */
export function screenAlertEvent(line) {
	if (typeof line !== "string") return undefined;
	if (line.includes("error showing user acknowledgement alert")) return "close";
	if (/user acknowledgement (?:accepted|refused)/.test(line)) return "close";
	if (line.includes("SCAlert userAcknowledgementAlertWithBundleID")) return "open";
	return undefined;
}

/**
 * Watch macOS's own screen-capture consent prompt through replayd's log.
 *
 * Spawning `log stream` once is cheaper and more accurate than polling the
 * window list: it fires when the system actually shows the alert and when the
 * user answers it, without needing Accessibility or Screen Recording access.
 * @param onEvent - called with "open" or "close".
 * @returns a disposer that stops the watcher and its child process.
 */
function watchScreenAlerts(onEvent) {
	if (process.platform !== "darwin") return () => {};
	let child;
	let restartTimer;
	let stopped = false;
	const launch = () => {
		if (stopped) return;
		let proc;
		try {
			proc = spawn(
				"/usr/bin/log",
				[
					"stream",
					"--style",
					"compact",
					"--info",
					"--debug",
					"--predicate",
					'process == "replayd" AND (eventMessage CONTAINS "userAcknowledgementAlertWithBundleID" OR eventMessage CONTAINS "user acknowledgement")'
				],
				{ stdio: ["ignore", "pipe", "ignore"] }
			);
		} catch (error) {
			return;
		}
		child = proc;
		let ended = false;
		const end = () => {
			if (ended) return;
			ended = true;
			if (child === proc) child = undefined;
			if (stopped) return;
			// A killed log process loses the feature silently; bring it back.
			restartTimer = setTimeout(launch, 5000);
		};
		proc.once("error", end);
		proc.once("exit", end);
		let buffered = "";
		proc.stdout.setEncoding("utf8");
		proc.stdout.on("data", (chunk) => {
			if (stopped) return;
			buffered += chunk;
			let newline;
			while ((newline = buffered.indexOf("\n")) >= 0) {
				const line = buffered.slice(0, newline);
				buffered = buffered.slice(newline + 1);
				const event = screenAlertEvent(line);
				if (event) onEvent(event);
			}
		});
	};
	launch();
	return () => {
		stopped = true;
		clearTimeout(restartTimer);
		if (child) {
			const proc = child;
			child = undefined;
			try {
				proc.kill();
			} catch (error) {
				// The process is already gone.
			}
		}
	};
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
	let settingsService = null;
	/** Read the active DSH interface language from the locale settings row. */
	const uiLocale = () => {
		try {
			const service = settingsService ?? ctx.reflect.get("settings");
			const descriptor = service?.describe?.().find((item) => item.ns === "locale");
			const preference = descriptor?.value?.preference;
			if (typeof preference === "string" && preference.trim() !== "") {
				return preference.toLowerCase().startsWith("zh") ? "zh" : "en";
			}
		} catch (error) {
			// Fall through to the host's system locale.
		}
		try {
			return new Intl.DateTimeFormat().resolvedOptions().locale.toLowerCase().startsWith("zh") ? "zh" : "en";
		} catch (error) {
			return "en";
		}
	};
	/** Use Chinese for Chinese UI locales and English otherwise. */
	const tr = (zh, en) => (uiLocale() === "zh" ? zh : en);
	ctx.inject(["settings"], (scoped) => {
		settingsService = scoped.settings;
	});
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
	/** Long-poll requests waiting for the next moment. */
	const waiters = new Set();
	/** The phone's web push service; DSH Mobile owns it, so it may be absent. */
	let phonePush = null;
	ctx.inject(["mobilePush"], (scoped) => {
		phonePush = scoped.mobilePush;
	});
	const titles = new Map();
	/** Last assistant reply per Session — the point of the finished turn. */
	const lastReply = new Map();
	/** The Turn each Session is running — the one a pending question belongs to. */
	const runningTurn = new Map();

	/**
	 * The durable title of a Session, or undefined when the host has none.
	 *
	 * The host's title service folds the Session log, so it answers for a
	 * title that was set before this plugin loaded, for one this instance
	 * never saw as an event, and for one the user pinned by renaming the
	 * Session. It is read without the inject requirement: a host that mounts
	 * no title service simply has no title to give.
	 */
	const durableTitle = (session) => {
		try {
			const service = ctx.reflect.get("sessionTitle");
			if (!service || typeof service.get !== "function") return undefined;
			const snapshot = service.get(session);
			const title = snapshot && typeof snapshot.title === "string" ? snapshot.title : undefined;
			return title && title.trim().length > 0 ? title : undefined;
		} catch (error) {
			// A host that cannot answer keeps the fallback below.
			return undefined;
		}
	};

	/**
	 * The Session's title, the way the app's own Session list shows it.
	 *
	 * The event stream is not a dependable source for it: a title the host
	 * set before this plugin applied, or one that arrived while another
	 * instance of this plugin was live, never reaches the `session/title`
	 * case below. The fallback is the working directory's name, which is a
	 * folder name and reads badly on a lock screen.
	 */
	const titleOf = (session) => {
		const durable = durableTitle(session);
		if (durable) return durable;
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

	/**
	 * The wording of one question the agent is waiting on.
	 *
	 * Every human-facing question passes through the `user-questions/request`
	 * waterfall: the `ask_user_question` tool, Computer Use's application and
	 * system-pointer approvals, and plan reviews. A tool-level event covers only
	 * the one tool that happens to be named after asking, which is why a Computer
	 * Use prompt — asked by the tool itself, not by that tool — reached nothing.
	 * @param request - the pending request.
	 * @returns the moment's kind and body, or undefined when it carries no question.
	 */
	const questionMoment = (request) => {
		const first = Array.isArray(request?.questions) ? request.questions[0] : undefined;
		if (!first) return undefined;
		const intent = first.intent;
		if (intent?.kind === "approval") {
			// The application-access prompt names the app it is about; the name
			// reads better on a lock screen than the sentence about reading and
			// controlling, which is the same for every app.
			const subject = typeof intent.subject?.name === "string" ? intent.subject.name.trim() : "";
			if (subject) return { kind: "approval", body: tr(`需要授权：${subject}`, `Permission needed: ${subject}`) };
			const asked = pick(first.question ?? "", 66);
			return { kind: "approval", body: asked ? tr(`需要授权：${asked}`, `Permission needed: ${asked}`) : tr("需要你授权", "Permission needed") };
		}
		const asked = pick(first.question ?? "", 72);
		return { kind: "question", body: asked ? tr(`在等你回答：${asked}`, `Waiting for your answer: ${asked}`) : tr("在等你回答", "Waiting for your answer") };
	};

	/**
	 * When a timed question will give up, in epoch milliseconds.
	 *
	 * The request's timeout handle names the deadline but not its duration. The
	 * User Questions service can report what is left; observing never pauses
	 * the timer. Anything unexpected leaves the push without a deadline.
	 */
	const questionExpiry = async (request) => {
		if (request?.timeout === undefined || request?.agent === undefined) return undefined;
		try {
			const service =
				(typeof ctx.get === "function" ? ctx.get("userQuestions") : undefined) ??
				(typeof ctx.reflect?.get === "function" ? ctx.reflect.get("userQuestions") : undefined);
			if (!service || typeof service.watchTimeout !== "function") return undefined;
			const controller = new AbortController();
			try {
				for await (const frame of service.watchTimeout(request.agent, request.timeout.id, controller.signal)) {
					if (typeof frame?.remainingMs !== "number") return undefined;
					const expiresAt = Date.now() + frame.remainingMs;
					return expiresAt > Date.now() ? expiresAt : undefined;
				}
			} finally {
				controller.abort();
			}
		} catch (error) {
			return undefined;
		}
		return undefined;
	};

	const push = (session, kind, body, appTag, turn, options = {}) => {
		const sessionId = session?.header?.id;
		if (sessionId === undefined) return undefined;
		if (!settings().enabled) return undefined;
		const title = titleOf(session);
		const item = {
			id: nextId++,
			at: Date.now(),
			kind,
			sessionId,
			title,
			body,
			// The browser lands on this Turn instead of the Session's tail, so a
			// tap shows the reply the moment was about. A moment raised outside a
			// Turn has none: the newest Turn is the one it is about.
			...(Number.isSafeInteger(turn) && turn >= 0 ? { turn } : {}),
			...(appTag ? { appTag } : {})
		};
		queue.push(item);
		// The queue is a delivery log, not a lookup table: one entry per moment,
		// so the same Session can hold many of them. Nothing removes a moment
		// from the log; a withdrawal is a later entry, so a reader's cursor still
		// moves forward. It is generous on purpose — a phone whose page was
		// suspended must still get everything that piled up.
		if (queue.length > MAX_QUEUE) queue = queue.slice(-MAX_QUEUE);
		if (options.deferPhone !== true && settings().phoneText === "plugin") notifyPhone(sessionId, title, body);
		// A held request is answered by the moment itself, not by a timer.
		wakeWaiters();
		return item;
	};

	/**
	 * Answer one waiting request and forget it.
	 * @param waiter - the waiting request.
	 * @param notifications - the moments it asked for.
	 * @param waited - whether the request was held before it was answered.
	 */
	const answerWaiter = (waiter, notifications, waited) => {
		if (!waiters.delete(waiter)) return;
		clearTimeout(waiter.timer);
		try {
			waiter.res.setHeader("content-type", "application/json; charset=utf-8");
			waiter.res.setHeader("cache-control", "no-store");
			waiter.res.end(JSON.stringify({ notifications, waited, ...settings() }));
		} catch (error) {
			// The client is gone; the waiter is forgotten either way.
		}
	};

	/**
	 * Hand the waiting requests the moments they asked for.
	 *
	 * Every waiter keeps its own cursor, so one request may read a moment that
	 * another one has already seen.
	 */
	const wakeWaiters = () => {
		for (const waiter of [...waiters]) {
			const notifications = queue.filter((item) => item.id > waiter.cursor);
			if (notifications.length === 0) continue;
			answerWaiter(waiter, notifications, true);
		}
	};

	/**
	 * Retire a moment whose question is no longer pending.
	 *
	 * A question can settle without the user: a timed question expires, another
	 * answerer claims it, or the turn is cancelled. Without this the banner
	 * still says permission is needed after the prompt has gone. The mark is
	 * appended rather than editing the moment, because clients that already
	 * passed its id only read what comes after their cursor.
	 * @param id - the id of the moment to retire.
	 */
	const withdraw = (id) => {
		if (typeof id !== "number") return;
		queue.push({ id: nextId++, at: Date.now(), kind: "withdrawn", ref: id });
		if (queue.length > MAX_QUEUE) queue = queue.slice(-MAX_QUEUE);
		wakeWaiters();
	};

	/** The open screen-recording prompt this instance is announcing, if any. */
	let screenAlertId;

	/**
	 * Announce macOS's own screen-recording permission prompt.
	 *
	 * The prompt is drawn by the system rather than by DSH, so it is not tied
	 * to a Session; clicking its notification only brings the app forward.
	 */
	const showScreenAlert = () => {
		if (screenAlertId !== undefined || !settings().enabled) return;
		const id = nextId++;
		screenAlertId = id;
		queue.push({
			id,
			at: Date.now(),
			kind: "screen",
			title: "DeepSeek Harness",
			body: tr("系统在等你允许屏幕录制", "macOS is waiting for you to allow screen recording")
		});
		if (queue.length > MAX_QUEUE) queue = queue.slice(-MAX_QUEUE);
		wakeWaiters();
	};

	/** Withdraw the prompt's moment once the system alert has closed. */
	const settleScreenAlert = () => {
		if (screenAlertId === undefined) return;
		const id = screenAlertId;
		screenAlertId = undefined;
		withdraw(id);
	};

	/**
	 * Send this moment to the phone with the plugin's own words.
	 *
	 * The host is the only half alive while the phone sleeps, so the push has
	 * to start here. DSH Mobile's web push is the phone's only lock-screen
	 * channel, and its own push carries fixed wording per category; a host
	 * plugin may put its own title and body into it instead.
	 * @param expiresAt - when the thing being announced stops being true; a
	 * timed question's push must not outlive the prompt itself.
	 */
	const notifyPhone = (sessionId, title, body, expiresAt) => {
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
					category: PHONE_CATEGORY,
					...(Number.isSafeInteger(expiresAt) ? { expiresAt } : {})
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
				case "turn/start":
					runningTurn.set(id, event.data?.turn);
					return;
				case "turn/end": {
					// A subagent turn is not the user's business: one root turn, one moment.
					// DSH classifies a child Session with `origin`, not with the presence
					// of `parentSession`: an ordinary fork may keep its source id there.
					const header = session?.header;
					if (header?.origin === "subagent") return;
					// A host that does not classify children yet still tells a child by
					// its parent link; a seeded fork is not one.
					if (header?.origin === undefined && header?.parentSession != null && header?.isSeeded !== true) return;
					const summary = pick(lastReply.get(id) ?? "");
					// The App announces this same moment with its own wording. Sharing
					// its tag makes Android replace that notification instead of
					// showing both.
					push(session, "stop", summary || tr("回合结束", "Turn finished"), appTaskTag(id, turnNumber(event.data?.turn)), event.data?.turn);
					return;
				}
				case "approval/asked": {
					const tool = event.data?.toolName ?? tr("工具", "a tool");
					push(session, "approval", tr(`需要批准：${tool}`, `Approval needed: ${tool}`));
					return;
				}
				default:
					return;
			}
		} catch (error) {
			// A notification must never disturb the run.
		}
	});

	/**
	 * Announce a question as it is asked, whoever asks it.
	 *
	 * `approval/asked` covers the sandbox's approval service only; a Computer Use
	 * application grant or pointer move asks through `userQuestions` directly and
	 * appends no Session event, so the event stream alone never hears about it.
	 * The request reaches this listener before any answerer sees it, which is what
	 * makes it the moment the user starts waiting.
	 */
	ctx.on(
		"user-questions/request",
		(request, next) => {
			let item;
			let sessionId;
			try {
				const session = request?.agent?.session;
				if (session?.header?.id !== undefined) {
					const moment = questionMoment(request);
					if (moment) {
						sessionId = session.header.id;
						item = push(session, moment.kind, moment.body, undefined, runningTurn.get(sessionId), { deferPhone: true });
					}
				}
			} catch (error) {
				// A notification must never disturb the run.
			}
			// Outermost on purpose: an answerer that claims the request never calls
			// `next()`, so a listener further in would hear only the requests nobody
			// answered — the one case where the user is not asked anything.
			let answer;
			try {
				answer = next();
			} catch (error) {
				if (item) withdraw(item.id);
				throw error;
			}
			if (item) {
				let settled = false;
				let releaseSignal;
				const settle = () => {
					if (settled) return;
					settled = true;
					try {
						releaseSignal?.();
					} catch (error) {
						// Losing the listener is harmless once the moment is withdrawn.
					}
					withdraw(item.id);
				};
				Promise.resolve(answer).then(settle, settle);
				// A timed question rejects at the deadline without necessarily
				// settling the answerer chain that `next()` returned, so the
				// request's own abort signal is the dependable end of the wait.
				try {
					if (request?.signal?.aborted === true) settle();
					else if (typeof request?.signal?.addEventListener === "function") {
						const signal = request.signal;
						const onAbort = () => settle();
						signal.addEventListener("abort", onAbort, { once: true });
						releaseSignal = () => signal.removeEventListener("abort", onAbort);
					}
				} catch (error) {
					// A missing signal leaves the answer chain as the only cue.
				}
				// The phone's push has no withdraw call, so carry the prompt's
				// deadline with it: a lock screen must not keep asking after the
				// question has timed out. A held question reports no deadline.
				if (settings().phoneText === "plugin") {
					void questionExpiry(request).then((expiresAt) => {
						if (settled) return;
						try {
							if (settings().phoneText === "plugin") notifyPhone(sessionId, item.title, item.body, expiresAt);
						} catch (error) {
							// A push must never disturb the run.
						}
					});
				}
			}
			return answer;
		},
		{ prepend: true }
	);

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
					// `wait=1` asks the host to hold the request until a moment
					// arrives; `wait=<ms>` asks for a shorter hold.
					const asked = url.searchParams.get("wait");
					const wanted = asked === null || asked === "" ? 0 : Number(asked);
					const duration = Number.isFinite(wanted) && wanted > 0 ? (wanted === 1 ? WAIT_MAX_MS : Math.min(wanted, WAIT_MAX_MS)) : 0;
					const respond = (items, waited) => {
						res.setHeader("content-type", "application/json; charset=utf-8");
						res.setHeader("cache-control", "no-store");
						res.end(JSON.stringify({ notifications: items, waited, ...settings() }));
					};
					if (duration === 0 || notifications.length > 0 || waiters.size >= WAITERS_MAX) {
						respond(notifications, false);
						return;
					}
					// Nothing to read yet: hold the request until a moment arrives
					// or the hold runs out.
					const waiter = { req, res, cursor, timer: null };
					waiter.timer = setTimeout(() => answerWaiter(waiter, [], true), duration);
					waiters.add(waiter);
					const drop = () => {
						if (!waiters.delete(waiter)) return;
						clearTimeout(waiter.timer);
						// A request that closed while it was held must not leave the
						// client waiting: answer it empty if it is still open.
						if (!res.writableEnded) {
							try {
								res.setHeader("content-type", "application/json; charset=utf-8");
								res.end(JSON.stringify({ notifications: [], waited: false, ...settings() }));
							} catch (error) {
								// The client is gone; nothing left to answer.
							}
						}
					};
					// The client may go away while the request is held.
					res.on("close", drop);
					req.on("close", drop);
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
	if (process.platform === "darwin") {
		ctx.effect(
			() =>
				watchScreenAlerts((event) => {
					if (event === "open") showScreenAlert();
					else settleScreenAlert();
				}),
			"desktop-notify: screen recording prompt"
		);
	}
}
