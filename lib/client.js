window.__ModuleLoader__.load({
	id: "@owenzhao_is_here/dsh-desktop-notify",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		const React = require("react");

		/** Services this browser plugin waits for before `apply` runs. */
		const inject = ["sessions", "uiSession", "uiWorkspace", "slots", "locale"];

		const NS = "desktop-notify";
		const DICTS = {
			zh: {
				"pushCat.question": "问题",
				"pushCat.plan": "计划",
				"pushCat.approval": "审批",
				"pushCat.response": "回复",
				"pushCat.goal": "目标",
				"pushCat.failure": "失败",
				"list.separator": "、",
				"toast.phonePlugin": "已把手机推送切到插件通道：回复 / 问题 / 审批关闭，计划开启",
				"toast.phoneUpstream": "已把手机推送交回 DSH Mobile：回复 / 问题 / 审批开启",
				"toast.opened": "已回到对应会话",
				"toast.openFailed": "打开会话失败：{message}",
				"toast.pendingNotifications": "有 {count} 条通知待处理",
				"channel.native": "Android App 原生通知",
				"channel.web": "系统通知（桌面 App / iPhone 主屏应用）",
				"channel.push": "手机推送（由推送送达，本地不再重复）",
				"channel.app": "DSH Mobile App 通知（后台回合结束，本插件让位）",
				"channel.none": "尚未发出通知",
				"pushState.on": "已启用（插件自动让位，不再重复提醒）",
				"pushState.unknown": "未知（没有读到 Mobile Gateway 的状态）",
				"pushState.off": "未启用（手机端仍用本地通知）",
				"common.unknown": "未知",
				"push.allOff": "全部关闭",
				"permission.androidDenied": "Android 系统通知权限被拒绝（去系统设置里允许 DeepSeek Harness）",
				"permission.androidUnknown": "Android 系统通知权限（由 App 决定，网页读不到）",
				"permission.unsupported": "不支持（这个页面没有网页通知）",
				"permission.granted": "网页通知已授权",
				"permission.denied": "网页通知已被拒绝",
				"permission.default": "网页通知未询问",
				"settings.loadFailed": "读取设置失败：{error}",
				"settings.loading": "读取中…",
				"settings.intro": "回合结束、等你回答、等你批准时弹系统通知；macOS 的屏幕录制授权弹窗也会提醒。",
				"settings.enabled.title": "启用通知",
				"settings.enabled.hint": "关掉后不再弹任何通知，插件仍保持加载。",
				"settings.foreground.title": "前台也提醒",
				"settings.foreground.hint": "关掉后，只有当你不在看那条会话时才提醒。",
				"settings.mobileSilent.title": "手机端不弹本地通知",
				"settings.mobileSilent.hint": "开启后手机上只留 DSH Mobile 的网页推送，不再重复弹本地通知。",
				"settings.phoneText.title": "手机端用插件自己的文案",
				"settings.phoneText.hint": "开启后手机推送显示「会话名 + 摘要」，不再用 DSH Mobile 的固定文案。手机端请把「回复 / 问题 / 审批」关掉、保持「计划」开着，否则一条事情会响两次。",
				"settings.channel": "通知通道：{value}",
				"settings.push": "手机推送：{value}",
				"settings.pushCategories": "手机推送类别：{value}",
				"settings.clashWarning": "手机端的「{categories}」还开着，会和插件的文案撞车：一条事情两条通知。",
				"settings.permission": "通知权限：{value}",
				"settings.events.title": "最近事件",
				"settings.events.hint": "用于排查：通知是否弹出、点击是否被系统传回页面。",
				"settings.events.empty": "（暂无）",
				"settings.tab": "桌面通知",
				"body.fallback": "需要你看一眼",
				"fallback.turnFinished": "回合结束",
				"hello.body": "桌面通知已启用：回合结束、提问、审批时提醒你"
			},
			en: {
				"pushCat.question": "Question",
				"pushCat.plan": "Plan",
				"pushCat.approval": "Approval",
				"pushCat.response": "Reply",
				"pushCat.goal": "Goal",
				"pushCat.failure": "Failure",
				"list.separator": ", ",
				"toast.phonePlugin": "Phone push now uses the plugin's wording: Reply / Question / Approval off, Plan on",
				"toast.phoneUpstream": "Phone push handed back to DSH Mobile: Reply / Question / Approval on",
				"toast.opened": "Back to the session",
				"toast.openFailed": "Could not open the session: {message}",
				"toast.pendingNotifications": "You have {count} pending notifications",
				"channel.native": "Android app notification",
				"channel.web": "System notification (desktop app / iPhone home-screen app)",
				"channel.push": "Phone push (delivered by push; no local duplicate)",
				"channel.app": "DSH Mobile app notification (background turn ended; this plugin steps aside)",
				"channel.none": "No notification sent yet",
				"pushState.on": "On (this plugin steps aside to avoid duplicates)",
				"pushState.unknown": "Unknown (could not read the Mobile Gateway state)",
				"pushState.off": "Off (phones still use local notifications)",
				"common.unknown": "Unknown",
				"push.allOff": "All off",
				"permission.androidDenied": "Android notification permission denied (allow DeepSeek Harness in system settings)",
				"permission.androidUnknown": "Android notification permission (controlled by the app; not readable from the page)",
				"permission.unsupported": "Unsupported (this page has no Web Notifications)",
				"permission.granted": "Web notifications allowed",
				"permission.denied": "Web notifications blocked",
				"permission.default": "Web notification permission not requested",
				"settings.loadFailed": "Could not load settings: {error}",
				"settings.loading": "Loading…",
				"settings.intro": "Notifications for a finished turn, a question for you or an approval waiting, plus macOS's screen-recording consent prompt.",
				"settings.enabled.title": "Notifications",
				"settings.enabled.hint": "Turn every notification off without unloading the plugin.",
				"settings.foreground.title": "Notify in the foreground",
				"settings.foreground.hint": "When off, notify only when you are not looking at that session.",
				"settings.mobileSilent.title": "No local notifications on phones",
				"settings.mobileSilent.hint": "Phones only use DSH Mobile's web push, without a duplicate local notification.",
				"settings.phoneText.title": "Use the plugin's wording on phones",
				"settings.phoneText.hint": "Push shows the session title and summary instead of DSH Mobile's fixed wording. On the phone, turn off Reply / Question / Approval and keep Plan on, or one moment will ring twice.",
				"settings.channel": "Notification channel: {value}",
				"settings.push": "Phone push: {value}",
				"settings.pushCategories": "Phone push categories: {value}",
				"settings.clashWarning": "These phone push categories are still on: {categories}. They clash with the plugin's wording — one moment, two notifications.",
				"settings.permission": "Notification permission: {value}",
				"settings.events.title": "Recent events",
				"settings.events.hint": "For debugging: whether a notification appeared and whether its click reached the page.",
				"settings.events.empty": "(none yet)",
				"settings.tab": "Desktop notifications",
				"body.fallback": "Needs your attention",
				"fallback.turnFinished": "Turn finished",
				"hello.body": "Desktop notifications are on: you'll hear about finished turns, questions and approvals."
			}
		};

		/** Identity translation until the Client locale service hands one over. */
		let translate = (key, params) => {
			const template = DICTS.zh[key] ?? DICTS.en[key] ?? key;
			if (params === undefined) return template;
			return template.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match));
		};
		const t = (key, params) => translate(key, params);
		/** How often the page asks the host half for "the user is needed" moments. */
		const POLL_MS = 2000;
		/**
		 * How long the host half may hold a request before it answers empty.
		 *
		 * `1` asks for the host's own limit. A held request is not a timer, so
		 * the browser cannot throttle it: a phone page in the background hears
		 * about a moment at once instead of a minute later.
		 */
		const LONG_POLL_WAIT = 1;
		/**
		 * How long a moment still counts as recent for a page that starts now.
		 *
		 * A page that loads after the moment still owes the user that
		 * notification: the phone may already show the app's fixed wording for
		 * it, and this plugin's wording replaces that one.
		 */
		const FRESH_WINDOW_MS = 10 * 60 * 1000;
		/**
		 * The shortest a hold may take before it counts as a real hold.
		 *
		 * A host that answers right away but claims it held the request would
		 * make this loop spin; such an answer is treated as an ordinary one.
		 */
		const LONG_POLL_MIN_MS = 50;
		/** Safety net: a long poll that never answers must not stop the feed. */
		const POLL_FALLBACK_MS = 30000;
		/** After how long a long poll is given up on, so the feed can restart. */
		const POLL_ABORT_MS = 30000;
		/** localStorage key remembering that the one-time hello was shown. */
		const HELLO_KEY = "dsh.notify.hello-shown";
		/** localStorage key remembering the channel of the last notification. */
		const CHANNEL_KEY = "dsh.notify.channel";
		/**
		 * Prefix of a notification tag. The Session id rides along, so a phone
		 * that hands the tag back can open that Session without guessing. The
		 * Android app keeps tags lowercase and cuts them at 64 characters.
		 */
		const TAG_PREFIX = "dsh-dn-";
		/**
		 * The tag of the app's own page-side task notification:
		 * `dsh-task-done-<digest>-<turn>`.
		 *
		 * The app raises a task notification on two channels: its background
		 * service (`dsh-task-bg-…`) and its own page (`dsh-task-done-…`). Both
		 * land in the same notification slot — same id, same channel — but the
		 * tags differ, so Android keeps two records and the user sees the same
		 * fixed wording twice. Routing the page's tag into the background
		 * service's slot merges them into one.
		 */
		const APP_PAGE_TASK_TAG = /^dsh-task-done-([0-9a-f]{32})-(\d+)$/;
		/**
		 * localStorage key DSH Mobile uses for the push installation id of this
		 * browser. It only exists on a phone that went through the gateway's
		 * web-push setup, which makes it the cheapest marker for "this page is a
		 * phone page served by the Mobile Gateway".
		 */
		const MOBILE_PUSH_INSTALL_KEY = "dsh-mobile-push-installation";
		/** How often the page asks the gateway whether its web push is active. */
		const PUSH_CHECK_MS = 60000;
		/**
		 * How far below the scrollport's top edge a jumped-to Turn starts.
		 *
		 * DSH's own Turn rail lands a Turn at 24 pixels. A tap that used any
		 * other number would look like a different gesture than the one the
		 * rail makes.
		 */
		const TURN_HEAD_OFFSET_PX = 24;
		/**
		 * How long a tap keeps looking for its Turn before staying where it is.
		 *
		 * Opening a Session renders the Chat a frame or more later, and the
		 * first paint of that Chat still scrolls itself to the tail. A jump
		 * through the Turn rail also pages a Turn's history in first. The
		 * window only has to outlast all three.
		 */
		const REVEAL_TIMEOUT_MS = 6000;
		/**
		 * How long a click on the rail is left to finish before its landing counts.
		 *
		 * The rail owns the position from that click on: it pages an unloaded
		 * Turn's history in and tells the Chat's reading state where it landed,
		 * and both take a moment to settle.
		 */
		const RAIL_RIDE_SETTLE_MS = 600;
		/**
		 * How many corrections a landing may make before giving up on it.
		 *
		 * A landing normally lands on the first write. Repeating writes mean the
		 * view is being pulled elsewhere — a Turn still streaming follows its own
		 * newest row — and that view is not worth an argument.
		 */
		const REVEAL_WRITES_MAX = 60;
		/** `?notify-debug` turns on the on-page status line. */
		const DEBUG = (() => {
			try {
				return new URLSearchParams(window.location.search).has("notify-debug");
			} catch (error) {
				return false;
			}
		})();

		/** Notifications still on screen; keeping them referenced preserves click handlers. */
		const live = new Set();
		/** Notifications sent while unfocused: coming back to the app should return to their Session. */
		const awaitingOpen = [];
		/** Rolling log of notification lifecycle events, shown in the settings tab. */
		const EVENT_KEY = "dsh.notify.events";
		/**
		 * localStorage key remembering which moments this origin has announced.
		 *
		 * A moment is announced once per device. A page reload, a rebuilt client
		 * bundle and a second window all see the same host queue, including the
		 * moments of the last ten minutes a fresh page replays.
		 */
		const SEEN_KEY = "dsh.notify.seen";
		/** How many announced moment ids this origin remembers. */
		const SEEN_MEMORY = 64;

		function record(kind) {
			try {
				const raw = window.localStorage.getItem(EVENT_KEY);
				const events = raw ? JSON.parse(raw) : [];
				events.push({ at: Date.now(), kind });
				window.localStorage.setItem(EVENT_KEY, JSON.stringify(events.slice(-12)));
			} catch (error) {}
		}

		function readEvents() {
			try {
				const raw = window.localStorage.getItem(EVENT_KEY);
				const events = raw ? JSON.parse(raw) : [];
				return Array.isArray(events) ? events.slice(-8).reverse() : [];
			} catch (error) {
				return [];
			}
		}

		/**
		 * Claim one queued moment for this device.
		 *
		 * The first caller announces it; every later caller — the same page after
		 * a rebuild, another window, a reload replaying the last ten minutes —
		 * stays quiet. A moment without an id is never deduplicated.
		 * @param id - the host's moment id.
		 * @returns whether this caller should announce the moment.
		 */
		function claimMoment(id) {
			if (typeof id !== "number" || !Number.isFinite(id)) return true;
			try {
				const raw = window.localStorage.getItem(SEEN_KEY);
				const seen = raw ? JSON.parse(raw) : [];
				const ids = Array.isArray(seen) ? seen.filter((value) => typeof value === "number") : [];
				if (ids.includes(id)) {
					record("skip-seen");
					return false;
				}
				ids.push(id);
				window.localStorage.setItem(SEEN_KEY, JSON.stringify(ids.slice(-SEEN_MEMORY)));
				return true;
			} catch (error) {
				// A storage that refuses to answer must not swallow the moment.
				return true;
			}
		}

		/**
		 * Take back the notifications of a moment whose question has settled.
		 *
		 * A Web Notification has `close()`; the Android bridge only offers
		 * `notify`, so there dropping the entry is all that is left. Either way
		 * the entry has to go, or a late app activation would reopen a
		 * conversation that no longer waits for an answer.
		 * @param id - the host's moment id.
		 */
		function withdrawMoment(id) {
			if (typeof id !== "number") return;
			let removed = false;
			for (const entry of [...awaitingOpen]) {
				if (entry.momentId !== id) continue;
				removed = true;
				const index = awaitingOpen.indexOf(entry);
				if (index >= 0) awaitingOpen.splice(index, 1);
				if (entry.notification) {
					live.delete(entry.notification);
					try {
						entry.notification.close();
					} catch (error) {}
				}
			}
			if (removed) record("withdrawn");
		}

		/** Last thing the plugin did, surfaced in the status line while debugging. */
		let lastNote = "none";
		/** The native-bridge wrapper this plugin installed, if any. */
		let ownInvokeRouter;
		/**
		 * The services this plugin works with, taken while the context is alive.
		 *
		 * A notification outlives the plugin instance that raised it: the page
		 * replaces a rebuilt client bundle by tearing the old instance down,
		 * and the click then arrives at a context that is no longer active.
		 * Asking that context for a service throws ("cannot get required
		 * service ... in inactive context"), so the service objects are read
		 * once, when the plugin applies, and used from then on.
		 */
		let workspace;
		let sessions;
		/**
		 * Which Turn landing is the current one.
		 *
		 * Two taps in a row put two landings in flight; the newer one is the one
		 * the user meant, so the older stops touching the transcript.
		 */
		let landingRun = 0;
		/**
		 * The wording of the moments this page knows, keyed by the app's tag.
		 *
		 * The app posts its own task notification a moment after the plugin
		 * does, so it would overwrite the plugin's wording with its fixed
		 * text. Remembering the wording lets the router hand the app's post
		 * the plugin's words instead.
		 */
		const moments = new Map();
		/** How many moments the page keeps the wording of. */
		const MOMENT_MEMORY = 32;
		/** Which channel raised the last notification: native, web, push, app or none. */
		let lastChannel = readChannel();
		/** Web push of DSH Mobile on this device: "on", "off" or "unknown". */
		let mobilePushState = "off";
		/** Which kinds of moment DSH Mobile's push covers: `{ question, approval, response }`. */
		let mobilePushPreferences;
		/** The user told the plugin to keep quiet on the phone. */
		let mobileSilent = false;
		/** Who writes the phone's wording: DSH Mobile's own push or this plugin. */
		let phoneText = "upstream";
		/** The wording the phone's categories were last arranged for. */
		let appliedPhoneText = "";
		/** The push category this plugin uses for its own wording. */
		let phoneCategory = "plan";
		/** The categories the phone's push settings offer, in the phone's words. */
		const PUSH_CATEGORY_KEYS = ["question", "plan", "approval", "response", "goal", "failure"];
		/** The Android app refused to post a notification: the system permission is off. */
		let nativeDenied = false;

		/** The channel of the last notification, kept across plugin reloads. */
		function readChannel() {
			try {
				const value = window.localStorage.getItem(CHANNEL_KEY);
				return typeof value === "string" && value ? value : "none";
			} catch (error) {
				return "none";
			}
		}

		/** Remember the channel of the last notification, so a reload does not hide it. */
		function rememberChannel(channel) {
			lastChannel = channel;
			try {
				window.localStorage.setItem(CHANNEL_KEY, channel);
			} catch (error) {}
		}

		function debugLine(text) {
			if (!DEBUG) return;
			try {
				let node = document.getElementById("dsh-notify-debug");
				if (!node) {
					node = document.createElement("div");
					node.id = "dsh-notify-debug";
					node.style.cssText =
						"position:fixed;left:12px;bottom:12px;z-index:2147483647;padding:6px 10px;border-radius:8px;" +
						"background:rgba(0,0,0,.78);color:#fff;font:12px/1.4 -apple-system,sans-serif;max-width:560px";
					(document.body || document.documentElement).appendChild(node);
				}
				node.textContent = `desktop-notify: ${text}`;
			} catch (error) {}
		}

		/** Short-lived on-page confirmation, so a notification click is visibly acknowledged. */
		function toast(text, duration = 2500) {
			try {
				const node = document.createElement("div");
				node.textContent = text;
				node.style.cssText =
					"position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:2147483647;" +
					"padding:8px 14px;border-radius:9px;background:rgba(0,0,0,.82);color:#fff;" +
					"font:13px/1.4 -apple-system,sans-serif;pointer-events:none";
				(document.body || document.documentElement).appendChild(node);
				setTimeout(() => node.remove(), duration);
			} catch (error) {}
		}

		function supported() {
			return typeof Notification !== "undefined";
		}

		async function ensurePermission() {
			if (!supported()) return false;
			if (Notification.permission === "granted") return true;
			if (Notification.permission === "denied") return false;
			try {
				return (await Notification.requestPermission()) === "granted";
			} catch (error) {
				return false;
			}
		}

		/**
		 * The native bridge of the DSH Mobile Android app, when the page runs inside it.
		 * @returns the bridge object, or undefined when this is a plain browser.
		 */
		function nativeBridge() {
			try {
				const bridge = window.__DSH_MOBILE_NATIVE__;
				if (!bridge || typeof bridge.invoke !== "function" || typeof bridge.capabilities !== "function") return undefined;
				return bridge;
			} catch (error) {
				return undefined;
			}
		}

		/**
		 * Whether this page is a phone page: the DSH Mobile Android app, or a
		 * browser that went through the gateway's web-push setup. The phone-only
		 * switch must not silence the desktop.
		 */
		function phonePage() {
			if (nativeBridge()) return true;
			try {
				return Boolean(window.localStorage.getItem(MOBILE_PUSH_INSTALL_KEY));
			} catch (error) {
				return false;
			}
		}

		/**
		 * The tag an app-side task notification should use.
		 *
		 * The app's page posts with `dsh-task-done-…` while its background
		 * service posts with `dsh-task-bg-…`; the digest and the turn are the
		 * same. Routing both into the background service's slot leaves one
		 * record instead of two. Every other tag is returned untouched.
		 * @param tag - the tag the caller wanted.
		 * @returns the tag to post with.
		 */
		function retagAppTaskTag(tag) {
			if (typeof tag !== "string") return tag;
			const match = APP_PAGE_TASK_TAG.exec(tag);
			if (!match) return tag;
			return `dsh-task-bg-${match[1]}-${match[2]}`;
		}

		/**
		 * The wording this page used for one moment.
		 *
		 * The app posts its task notification about a second after the plugin
		 * does, and a post with the same tag replaces the earlier one. Handing
		 * the app's post the plugin's wording keeps the moment's text, whoever
		 * posts last.
		 * @param tag - the app's tag for that moment.
		 * @param title - the title the plugin showed.
		 * @param body - the body the plugin showed.
		 */
		function rememberMoment(tag, title, body) {
			if (typeof tag !== "string" || tag === "") return;
			moments.delete(tag);
			moments.set(tag, { title, body });
			while (moments.size > MOMENT_MEMORY) {
				const oldest = moments.keys().next().value;
				moments.delete(oldest);
			}
		}

		/**
		 * Route the app's own task notifications into one slot.
		 *
		 * The app posts a task notification on two channels with two tags, so
		 * Android shows the same fixed wording twice. Wrapping the native
		 * bridge rewrites the page-side tag into the background service's tag;
		 * nothing is swallowed, the notification is only posted once, in the
		 * slot the plugin's own notification shares.
		 *
		 * The app's post arrives after the plugin's own, so it also carries the
		 * plugin's wording: the app's fixed text would otherwise replace it.
		 *
		 * The bridge arrives after the page starts and the app may inject a new
		 * one, so the wrapper is (re)installed on every poll and skipped when
		 * the bridge already carries it.
		 */
		function ensureNotificationRouter() {
			const bridge = nativeBridge();
			if (!bridge) return;
			const current = bridge.invoke;
			if (typeof current !== "function") return;
			// Already ours: wrapping twice would rewrite a rewritten tag.
			if (current.__dshNotifyRouter === true) return;
			const original = current;
			const wrapper = function (action, input) {
				let payload = input;
				try {
					if (action === "notification.notify" && payload && typeof payload === "object") {
						const tag = payload.tag;
						const rewritten = retagAppTaskTag(tag);
						if (rewritten !== tag) {
							const moment = moments.get(rewritten);
							payload = moment
								? { ...payload, tag: rewritten, title: moment.title, body: moment.body }
								: { ...payload, tag: rewritten };
							record(moment ? "rewrite-app" : "retag-app");
							lastNote = `${moment ? "rewrite" : "retag"} ${tag} -> ${rewritten}`;
							debugLine(lastNote);
						}
					}
				} catch (error) {
					// A tag that cannot be read must not stop the notification.
				}
				return original.call(bridge, action, payload);
			};
			wrapper.__dshNotifyRouter = true;
			try {
				bridge.invoke = wrapper;
				ownInvokeRouter = { bridge, original, wrapper };
			} catch (error) {
				// A bridge that refuses the assignment keeps its own invoke.
			}
		}

		/**
		 * Ask the Android app to raise a system notification. The app owns the
		 * notification channel and the lock-screen privacy rules; a plain browser
		 * has no such bridge.
		 * @returns {Promise<boolean>} true when the app took the notification.
		 */
		async function showViaNative(title, body, tag, sessionId) {
			const bridge = nativeBridge();
			if (!bridge) return false;
			try {
				const capabilities = await bridge.capabilities();
				if (!Array.isArray(capabilities) || !capabilities.includes("notification.notify")) return false;
				const payload = { title, body };
				if (tag) payload.tag = tag;
				// `navigate` is the tap target: the app reopens that path when the
				// notification is tapped. The app accepts one shape only, so the
				// Session id travels encoded in the route it knows.
				const navigate = taskNotificationNavigate(sessionId);
				if (navigate) payload.navigate = navigate;
				await bridge.invoke("notification.notify", payload);
				return true;
			} catch (error) {
				const code = error && error.code ? String(error.code) : "";
				if (code === "permission_denied" || code === "denied") nativeDenied = true;
				lastNote = `native failed: ${code || (error && error.message)}`;
				debugLine(lastNote);
				return false;
			}
		}

		/**
		 * Ask the Mobile Gateway whether its web push already carries this
		 * device's notifications. Only the phone origin answers; on the desktop
		 * the request finds no route and the plugin keeps its own notifications.
		 * @returns {Promise<{state: "on"|"off"|"unknown", preferences: object|undefined}>}
		 */
		async function detectMobilePush() {
			let installId = "";
			try {
				installId = window.localStorage.getItem(MOBILE_PUSH_INSTALL_KEY) || "";
			} catch (error) {
				return { state: "unknown", preferences: undefined };
			}
			if (!installId) return { state: "off", preferences: undefined };
			try {
				const response = await fetch(`/mobile-access/push/config?installationId=${encodeURIComponent(installId)}`, {
					credentials: "same-origin",
					cache: "no-store"
				});
				if (!response.ok) return { state: "unknown", preferences: undefined };
				const config = await response.json();
				const preferences = config && typeof config.preferences === "object" ? config.preferences : undefined;
				return { state: config && config.status === "enabled" ? "on" : "off", preferences };
			} catch (error) {
				return { state: "unknown", preferences: undefined };
			}
		}

		/** Whether the page sits in the background right now. */
		function backgrounded() {
			try {
				if (typeof document === "undefined") return false;
				return document.hidden === true || document.hasFocus() === false;
			} catch (error) {
				return false;
			}
		}

		/**
		 * Whether the page is not visible. DSH Mobile's own app notification
		 * only fires in that state, so it decides when the two would overlap.
		 */
		function hidden() {
			try {
				return typeof document !== "undefined" && document.hidden === true;
			} catch (error) {
				return false;
			}
		}

		/**
		 * Whether DSH Mobile's Android app already announces this moment itself:
		 * the host half broadcasts every finished root turn to the phone, and the
		 * app raises its own notification for it while the page is hidden.
		 */
		function appAnnounces(kind) {
			return kind === "stop" && nativeBridge() !== undefined && hidden();
		}

		/**
		 * Tag of one notification: the Session id rides along, so a tap that
		 * hands the tag back can open that Session without guessing.
		 */
		function tagForSession(sessionId) {
			const id = String(sessionId ?? "")
				.toLowerCase()
				.replace(/[^a-z0-9-]+/g, "-")
				.replace(/^-+|-+$/g, "");
			return `${TAG_PREFIX}${id}`.slice(0, 64);
		}

		/** The Session id a tag carries, or undefined when the tag is not ours. */
		function sessionOfTag(tag) {
			if (typeof tag !== "string" || !tag.startsWith(TAG_PREFIX)) return undefined;
			const id = tag.slice(TAG_PREFIX.length);
			return id.length > 0 ? id : undefined;
		}

		/**
		 * The route the Android app opens on a tap.
		 *
		 * The app accepts one shape only: `/?dsh-session=<base64url(session id)>`.
		 * The Session id is opaque, so it travels encoded; the app puts the
		 * route into the tap Intent and the page decodes it back.
		 * @param sessionId - the opaque Session id.
		 * @returns the route, or undefined when there is nothing to route to.
		 */
		function taskNotificationNavigate(sessionId) {
			const id = String(sessionId ?? "");
			if (id === "") return undefined;
			try {
				const bytes = new TextEncoder().encode(id);
				let binary = "";
				for (const byte of bytes) binary += String.fromCharCode(byte);
				const encoded = globalThis.btoa(binary)
					.replace(/\+/g, "-")
					.replace(/\//g, "_")
					.replace(/=+$/, "");
				const route = `/?dsh-session=${encoded}`;
				// The app accepts at most 256 characters of route value.
				return encoded.length <= 256 ? route : undefined;
			} catch (error) {
				return undefined;
			}
		}

		/**
		 * Decode the app's internal Session route back into a Session id.
		 * @param value - the `dsh-session` parameter.
		 * @returns the Session id, or undefined when the value is not one.
		 */
		function decodeTaskNotificationSession(value) {
			if (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,256}$/.test(value)) return undefined;
			try {
				const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (value.length % 4)) % 4);
				const binary = globalThis.atob(padded);
				const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
				const decoded = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
				return decoded === "" ? undefined : decoded;
			} catch (error) {
				return undefined;
			}
		}

		/**
		 * A Session id a phone handed back through the page URL. The parameter
		 * name is not fixed: any value that looks like one of our tags counts.
		 * @returns `{ name, sessionId }` or undefined.
		 */
		function taggedSession() {
			try {
				const params = new URLSearchParams(window.location.search);
				for (const [name, value] of params.entries()) {
					const sessionId = sessionOfTag(value);
					if (sessionId) return { name, sessionId };
				}
				// The app's own route: `/?dsh-session=<base64url>`. DSH Mobile's
				// mobile page opens it too; this is the fallback for the pages
				// it does not own.
				const routed = params.get("dsh-session");
				if (routed) {
					const sessionId = decodeTaskNotificationSession(routed);
					if (sessionId) return { name: "dsh-session", sessionId };
				}
			} catch (error) {
				// No readable URL on this platform.
			}
			return undefined;
		}

		/**
		 * Whether the phone's web push already delivers this kind of moment.
		 * The push categories are per kind, so a category the user turned off
		 * still needs a local notification.
		 * @param kind - "stop", "approval" or "question".
		 */
		function pushCovers(kind) {
			// DSH Mobile's web push is the phone's only push channel; the
			// plugin must not raise the same moment a second time.
			if (mobilePushState !== "on") return false;
			// The macOS screen-recording prompt is raised by the computer, not by a
			// Session; no phone push category carries it.
			if (kind === "screen") return false;
			// When the plugin writes the phone's wording, its own push carries the
			// moment — and that push uses the plugin's own category.
			const key =
				phoneText === "plugin"
					? phoneCategory
					: kind === "stop"
						? "response"
						: kind === "approval"
							? "approval"
							: kind === "question"
								? "question"
								: undefined;
			if (!key || !mobilePushPreferences) return true;
			return mobilePushPreferences[key] !== false;
		}

		/**
		 * Headers for a state-changing request to the Mobile Gateway: it asks
		 * for the CSRF token the gateway put in a cookie.
		 */
		function csrfHeaders() {
			const headers = { "content-type": "application/json" };
			try {
				const cookies = document.cookie.split(";").map((value) => value.trim());
				const host = cookies.filter((value) => value.startsWith("__Host-dsh_ma_csrf="));
				const candidates = host.length === 0 ? cookies.filter((value) => value.startsWith("dsh_ma_csrf=")) : host;
				if (candidates.length === 1) headers["x-dsh-mobile-csrf"] = candidates[0].slice(candidates[0].indexOf("=") + 1);
			} catch (error) {}
			return headers;
		}

		/**
		 * Whether the phone's own push still carries the moments DSH Mobile
		 * announces with its fixed wording.
		 */
		function phoneClashes(preferences) {
			if (!preferences) return false;
			return ["response", "question", "approval"].some((key) => preferences[key] !== false);
		}

		/**
		 * Move this device's push categories onto the plugin's own channel.
		 *
		 * DSH Mobile's built-in push announces the same moments with its fixed
		 * wording, and the two share one switch per category, so the plugin's
		 * push uses a category the built-in one leaves alone. The built-in
		 * categories are switched off here: the phone asked for the plugin's
		 * wording, and two pushes would say one thing twice.
		 */
		async function setPhoneCategories(enabled) {
			let installId = "";
			try {
				installId = window.localStorage.getItem(MOBILE_PUSH_INSTALL_KEY) || "";
			} catch (error) {
				return;
			}
			if (!installId) return;
			try {
				const response = await fetch(`/mobile-access/push/config?installationId=${encodeURIComponent(installId)}`, {
					credentials: "same-origin",
					cache: "no-store"
				});
				if (!response.ok) return;
				const config = await response.json();
				if (!config || config.status !== "enabled" || !config.preferences) return;
				const preferences = { ...config.preferences };
				if (enabled) {
					preferences.response = false;
					preferences.question = false;
					preferences.approval = false;
					preferences.plan = true;
				} else {
					preferences.response = true;
					preferences.question = true;
					preferences.approval = true;
				}
				if (JSON.stringify(preferences) === JSON.stringify(config.preferences)) return;
				const saved = await fetch("/mobile-access/push/preferences", {
					method: "POST",
					credentials: "same-origin",
					headers: csrfHeaders(),
					body: JSON.stringify({
						installationId: installId,
						preferences,
						ownerGeneration: config.ownerGeneration,
						registrationGeneration: config.registrationGeneration
					})
				});
				if (!saved.ok) return;
				mobilePushPreferences = preferences;
				record(enabled ? "phone categories -> plugin" : "phone categories -> upstream");
				lastNote = `phone categories ${enabled ? "-> plugin" : "-> upstream"}`;
				debugLine(lastNote);
				toast(t(enabled ? "toast.phonePlugin" : "toast.phoneUpstream"));
			} catch (error) {
				debugLine(`phone categories failed: ${error && error.message}`);
			}
		}

		/**
		 * Raise one notification through the channel this platform offers.
		 * @param title - normally the Session's display title.
		 * @param body - what the user has to do or look at.
		 * @param onClick - focus the app and open the Session.
		 * @param meta - `{ id, tag, sessionId, kind, appTag }`; `id` is the host
		 * moment a withdrawal may name.
		 */
		async function show(title, body, onClick, meta) {
			const sessionId = (meta && meta.sessionId) || undefined;
			const momentId = meta && typeof meta.id === "number" ? meta.id : undefined;
			// The App's own task notification and this plugin's share one slot on
			// Android: same id, same channel. The tag decides whether Android
			// replaces the App's notification or shows both, so the App's tag wins
			// when the host half could compute it.
			const appTag = (meta && meta.appTag) || undefined;
			const tag = appTag || (sessionId ? tagForSession(sessionId) : (meta && meta.tag) || undefined);
			// The phone's web push already carries these; a local copy would double them.
			// The stand-down switch is phone-only: the desktop keeps its own notifications.
			if ((mobileSilent && phonePage()) || pushCovers(meta && meta.kind)) {
				record("skip-push");
				rememberChannel("push");
				lastNote = `skip(push active) ${title}`;
				debugLine(lastNote);
				return;
			}
			// DSH Mobile's app announces the finished turn itself while the phone's
			// page is hidden. Adding ours on top would ring twice for one moment —
			// unless we hold the app's own tag, in which case our notification
			// replaces the app's instead of joining it.
			if (appAnnounces(meta && meta.kind) && !appTag) {
				record("skip-app");
				rememberChannel("app");
				lastNote = `skip(app announced) ${title}`;
				debugLine(lastNote);
				return;
			}
			// The Android app owns its own notification channel; ask it first.
			if (await showViaNative(title, body, tag, sessionId)) {
				record("shown-native");
				rememberChannel("native");
				// The app routes the tap itself: it reopens the page with the
				// Session in the URL. The resume fallback below still covers
				// apps that do not carry the route.
				if (onClick) {
					awaitingOpen.push({
						at: Date.now(),
						open: onClick,
						closedAt: undefined,
						native: true,
						raisedInBackground: backgrounded(),
						...(momentId === undefined ? {} : { momentId })
					});
				}
				lastNote = `native: ${title} / ${body}`;
				debugLine(lastNote);
				return;
			}
			if (supported() && Notification.permission === "default") {
				await ensurePermission();
			}
			let failure = supported() ? Notification.permission : "no-api";
			if (supported() && Notification.permission === "granted") {
				try {
					// The web channel gets no tag: Electron derives the platform
					// notification id from the tag, so a per-Session tag would give every
					// notification of one Session the same id. Raising the next one then
					// closes the live one, and the click on it reaches no notification
					// at all — the page never hears about the tap.
					const notification = new Notification(title, { body });
					const entry = {
						at: Date.now(),
						open: onClick,
						notification,
						closedAt: undefined,
						...(momentId === undefined ? {} : { momentId })
					};
					live.add(notification);
					awaitingOpen.push(entry);
					record("shown");
					rememberChannel("web");
					notification.onclick = () => {
						record("click");
						live.delete(notification);
						const index = awaitingOpen.findIndex((item) => item.notification === notification);
						if (index >= 0) awaitingOpen.splice(index, 1);
						// Focus on its own: a failing focus must not swallow the click.
						try {
							window.focus();
						} catch (error) {}
						if (onClick) reportOpen(onClick, "opened after click");
						try {
							notification.close();
						} catch (error) {}
					};
					notification.onclose = () => {
						entry.closedAt = Date.now();
						live.delete(notification);
						record("close");
					};
					lastNote = `sent: ${title} / ${body}`;
					debugLine(lastNote);
					return;
				} catch (error) {
					// This platform refuses the constructor and has no other channel.
					failure = `constructor failed: ${error && error.message}`;
					debugLine(failure);
				}
			}
			rememberChannel("none");
			lastNote = `skip(${failure})`;
			debugLine(lastNote);
		}

		/**
		 * Switch the app to a Session; the workspace service owns the view.
		 *
		 * The id comes from the notification, so the client's own list has to know
		 * it. A list that does not know it yet is stale rather than wrong: pull
		 * it once and try again.
		 * @param id - the Session to show.
		 * @param turn - the Turn the notification was about; omitted opens the newest.
		 */
		async function openSession(id, turn) {
			if (!workspace || typeof workspace.openSession !== "function") {
				throw new Error("no session-navigation service available");
			}
			try {
				workspace.openSession(id);
				revealTurn(id, turn);
				return;
			} catch (error) {
				if (!/unknown session/i.test(String(error && error.message))) throw error;
			}
			try {
				if (sessions && typeof sessions.refresh === "function") await sessions.refresh();
			} catch (error) {
				// The retry below reports the real problem.
			}
			workspace.openSession(id);
			revealTurn(id, turn);
		}

		/**
		 * Run an open and report the outcome where the user can see it: the event
		 * log, the status line, and a toast. The failure used to be a toast that
		 * was gone before it could be read.
		 */
		function reportOpen(action, note) {
			Promise.resolve()
				.then(action)
				.then(
					() => {
						lastNote = note;
						record(note);
						toast(t("toast.opened"));
					},
					(error) => {
						lastNote = `open failed: ${error && error.message}`;
						debugLine(lastNote);
						record(`open failed: ${error && error.message}`);
						toast(t("toast.openFailed", { message: error && error.message }), 8000);
					}
				);
		}

		/** The Session currently shown, when the client exposes its selection. */
		function currentSessionId() {
			try {
				const selection = workspace && workspace.selection;
				const value = selection && typeof selection.getSnapshot === "function" ? selection.getSnapshot() : undefined;
				return value && value.sessionId;
			} catch (error) {
				return undefined;
			}
		}

		/**
		 * Land the freshly opened Chat on the head of one Turn.
		 *
		 * DSH selects a Session, not a place inside it: the Chat opens at the
		 * tail, and reading the reply the notification was about costs one more
		 * tap on the Turn rail. This makes that tap: the rail's own mark for the
		 * Turn is clicked, so the notification's click is the only one the user
		 * has to make.
		 *
		 * The rail is the only jump that works. A Turn older than the loaded
		 * window is reached by paging its history in, which the rail does and
		 * a scroll cannot; and the rail tells the Chat's reading state where it
		 * landed, so the fold animation that follows a jump keeps the Turn in
		 * place instead of re-anchoring the transcript to its tail. A scroll
		 * this page makes on its own is read as the reader's movement, but the
		 * Chat keeps owning the position: it was observed to undo such a
		 * landing within a frame and leave the reader at the tail.
		 *
		 * The scroll stays as the fallback for a Chat with no rail of its own —
		 * a Session holding a single Turn renders none — where nothing argues
		 * with it.
		 * @param sessionId - the Session that was just opened.
		 * @param turn - the Turn the notification was about; omitted lands on the newest.
		 */
		function revealTurn(sessionId, turn) {
			try {
				if (typeof document === "undefined" || typeof requestAnimationFrame !== "function") return;
				let stopped = false;
				/** A gesture of the reader's own ends the search: their scroll wins. */
				const stop = () => {
					stopped = true;
				};
				const gestures = ["wheel", "pointerdown", "keydown", "touchstart"];
				for (const type of gestures) {
					window.addEventListener(type, stop, { capture: true, passive: true });
				}
				const finish = (note) => {
					stopped = true;
					for (const type of gestures) {
						window.removeEventListener(type, stop, { capture: true });
					}
					if (note) record(note);
				};
				const deadline = Date.now() + REVEAL_TIMEOUT_MS;
				const generation = ++landingRun;
				let landedOn = null;
				let settled = 0;
				let writes = 0;
				/** The last measured distance from the scrollport's top, and how still it is. */
				let offsetAt = null;
				let quiet = 0;
				/** The rail mark this landing rides, and the Chat it rode in. */
				let ride = null;
				let rideFlow = null;
				let rodeAt = 0;
				const next = () => {
					if (Date.now() > deadline) return finish("landing: gave up");
					requestAnimationFrame(step);
				};
				/**
				 * Click the rail mark of one Turn, once, and remember the ride.
				 *
				 * The click is the whole navigation: DSH pages an unloaded Turn's
				 * history in and lands the mark's Turn at the top of the
				 * transcript. Nothing else is written while it works.
				 * @param targetTurn - the Turn to ride to.
				 * @param flow - the Chat this landing is measuring.
				 * @returns whether a mark was found and clicked.
				 */
				const rideTo = (targetTurn, flow) => {
					const mark = railMark(targetTurn);
					if (mark === null) return false;
					ride = mark;
					rideFlow = flow;
					rodeAt = Date.now();
					try {
						mark.click();
					} catch (error) {
						ride = null;
						return false;
					}
					return true;
				};
				const step = () => {
					if (stopped || generation !== landingRun) return finish();
					const selected = currentSessionId();
					// The Chat still shows the previous Session; its rows are not this Turn's.
					if (typeof selected === "string" && selected !== sessionId) return next();
					const flow = document.querySelector("[data-chat-flow]");
					// A Chat rebuilt under this landing makes an earlier click stale:
					// its marks went away with it, and this Chat has its own.
					if (ride !== null && flow !== rideFlow) ride = null;
					const row = turnHeadRow(turn);
					if (row === null) {
						// The rail is the only way into a Turn the window does not
						// hold: its mark pages that history in. Nothing to measure
						// until it lands.
						if (ride === null && Number.isSafeInteger(turn) && rideTo(turn, flow)) return next();
						// Not on screen yet: the Chat is still paging the Turn in.
						return next();
					}
					const shown = Number(row.dataset.chatTurn);
					if (ride === null && rideTo(Number.isSafeInteger(shown) ? shown : turn, flow)) return next();
					const scroller = scrollportOf(row);
					// A landed rail jump in a transcript with no room to scroll has
					// nothing left to measure, and nothing that could undo it.
					if (scroller === null && ride !== null) {
						return finish(`landing: turn ${Number.isSafeInteger(shown) ? shown : "?"} railed`);
					}
					if (scroller !== null) {
						const offset = row.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
						if (ride !== null) {
							// The rail owns this landing already; what is left is watching
							// the view stop moving as the history it paged in settles. Its
							// own jump is the one a reader makes, so its result is kept.
							if (offsetAt !== null && Math.abs(offset - offsetAt) <= 1) quiet++;
							else quiet = 0;
							offsetAt = offset;
							if (quiet >= 3 && Date.now() - rodeAt >= RAIL_RIDE_SETTLE_MS) {
								return finish(`landing: turn ${Number.isSafeInteger(shown) ? shown : "?"} railed`);
							}
							return next();
						}
						const floor = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
						const target = Math.max(0, Math.min(floor, scroller.scrollTop + offset - TURN_HEAD_OFFSET_PX));
						// A transcript with no room left to lift the row already shows it
						// as high as it can: that is where this landing ends too.
						const landed = Math.abs(offset - TURN_HEAD_OFFSET_PX) <= 1.5
							|| Math.abs(target - scroller.scrollTop) <= 1;
						if (row !== landedOn) {
							landedOn = row;
							settled = 0;
						}
						if (landed) settled++;
						else {
							settled = 0;
							// A Turn still streaming keeps pulling the view back to its
							// newest row. Losing that argument is fine — the panel asking
							// for the user sits at the tail — so stop after a second of it
							// instead of fighting the rest of the turn.
							if (++writes > REVEAL_WRITES_MAX) return finish("landing: gave up");
							scroller.scrollTop = target;
						}
						// Three quiet frames on one row, with the tail already released,
						// is a landing nothing is going to move again. A transcript too
						// short to scroll has nowhere to release from.
						if (settled >= 3 && (floor <= 0 || !tailPinned())) {
							return finish(`landing: turn ${Number.isSafeInteger(shown) ? shown : "?"} scrolled`);
						}
					}
					return next();
				};
				requestAnimationFrame(step);
			} catch (error) {
				// A landing is a convenience: opening the Session already worked.
			}
		}

		/**
		 * The Turn rail's mark for one Turn, as far as the rail is showing it.
		 *
		 * The rail renders the marks around the Turn being read, so a Turn far
		 * outside the loaded window has no mark here — it has no jump either.
		 * The mark itself carries no Turn name a page can rely on except the one
		 * its label spells out in the reader's language: the index is the rail's
		 * own counter and the class names are hashed.
		 * @param turn - the Turn to find.
		 * @returns its mark, or null while the rail does not show that Turn.
		 */
		function railMark(turn) {
			if (!Number.isSafeInteger(turn)) return null;
			for (const nav of document.querySelectorAll("nav[aria-label]")) {
				const marks = nav.querySelectorAll("button[data-index]");
				// One mark is a stray control, not a rail: a Session with a single
				// Turn renders no rail at all.
				if (marks.length < 2) continue;
				for (const mark of marks) {
					const found = /(\d+)/u.exec(mark.getAttribute("aria-label") ?? "");
					if (found !== null && Number(found[1]) === turn) return mark;
				}
			}
			return null;
		}

		/**
		 * The row one Turn starts at, as far as the transcript has loaded it.
		 *
		 * Every row carries its Turn number. The Turn rail anchors a Turn at its
		 * prompt, so a prompt row wins; any first row of that Turn is the
		 * fallback for a window that starts mid-Turn. No Turn means "the newest
		 * one", which is the Turn a moment is about when the host could not say.
		 * @param turn - the Turn to land on, or undefined for the newest.
		 * @returns the row, or null while that Turn is not on screen.
		 */
		function turnHeadRow(turn) {
			const flow = document.querySelector("[data-chat-flow]");
			if (flow === null) return null;
			const wanted = Number.isSafeInteger(turn) ? turn : null;
			let head = null;
			let newest = null;
			let newestTurn = -1;
			for (const row of flow.querySelectorAll("[data-chat-turn]")) {
				const value = Number(row.dataset.chatTurn);
				if (!Number.isSafeInteger(value) || !rowOnScreen(row)) continue;
				if (value > newestTurn) {
					newestTurn = value;
					newest = row;
				}
				if (wanted === null || value !== wanted) continue;
				if (row.dataset.chatFlowKind === "user") return row;
				if (head === null) head = row;
			}
			return wanted === null ? newest : head;
		}

		/** Whether a transcript row is on screen rather than folded away. */
		function rowOnScreen(row) {
			if (typeof row.checkVisibility === "function") {
				try {
					return row.checkVisibility({ checkOpacity: false });
				} catch (error) {
					// Older engines answer through the geometry test below.
				}
			}
			return row.getClientRects().length > 0;
		}

		/**
		 * The element that scrolls a transcript row into view.
		 *
		 * DSH puts a scrollport around the whole Conversation, so the Chat's own
		 * box is not always the one that scrolls, and its class names are hashed.
		 * The nearest ancestor that can scroll is the only stable answer.
		 * @param row - the row to measure from.
		 * @returns the scrollport, or null when nothing above the row scrolls.
		 */
		function scrollportOf(row) {
			let element = row.parentElement;
			while (element !== null && element !== document.body && element !== document.documentElement) {
				if (element.scrollHeight > element.clientHeight + 1) {
					const overflow = window.getComputedStyle(element).overflowY;
					if (overflow === "auto" || overflow === "scroll" || overflow === "overlay") return element;
				}
				element = element.parentElement;
			}
			return null;
		}

		/** Whether the Chat is still pinned to the newest row. */
		function tailPinned() {
			return document.querySelector("[data-chat-following-tail]") !== null;
		}

		function apply(ctx) {
			try {
				if (ctx.locale !== undefined && typeof ctx.locale.register === "function") {
					const dispose = ctx.locale.register(NS, DICTS);
					ctx.effect(() => dispose, "desktop-notify: locale");
					translate = ctx.locale.bind(NS);
				}
			} catch (error) {
				// The built-in Chinese copy still renders when the locale service is absent.
			}
			try {
				// Take the services while the context is alive: a notification
				// raised now may be clicked long after this context is gone.
				workspace = ctx.uiWorkspace;
				sessions = ctx.sessions;
				install(ctx);
			} catch (error) {
				lastNote = `apply failed: ${error && error.message}`;
				debugLine(lastNote);
			}
		}


		/** One labelled switch row inside the settings tab. */
		function SwitchRow({ title, hint, checked, onChange }) {
			return React.createElement(
				"div",
				{
					style: {
						display: "flex",
						alignItems: "center",
						justifyContent: "space-between",
						gap: 16,
						padding: "14px 0",
						borderBottom: "0.5px solid var(--dsw-alias-border-l2, rgba(0,0,0,.12))"
					}
				},
				React.createElement(
					"div",
					null,
					React.createElement(
						"div",
						{ style: { fontSize: 14, color: "var(--dsw-alias-label-primary, inherit)" } },
						title
					),
					hint
						? React.createElement(
								"div",
								{ style: { fontSize: 12, marginTop: 4, color: "var(--dsw-alias-label-tertiary, rgba(0,0,0,.55))" } },
								hint
							)
						: null
				),
				React.createElement("input", {
					type: "checkbox",
					checked: Boolean(checked),
					onChange: (event) => onChange(event.target.checked),
					style: { width: 18, height: 18, cursor: "pointer", accentColor: "#0a84ff" }
				})
			);
		}

		/** Human label of the channel that raised the last notification. */
		function channelLabel(channel) {
			switch (channel) {
				case "native":
					return t("channel.native");
				case "web":
					return t("channel.web");
				case "push":
					return t("channel.push");
				case "app":
					return t("channel.app");
				default:
					return t("channel.none");
			}
		}

		/** Human label of the phone's web push state. */
		function pushLabel(state) {
			switch (state) {
				case "on":
					return t("pushState.on");
				case "unknown":
					return t("pushState.unknown");
				default:
					return t("pushState.off");
			}
		}

		/** The categories the phone's push still delivers, in the phone's words. */
		function pushCategoryLabel(preferences) {
			if (!preferences) return t("common.unknown");
			const on = PUSH_CATEGORY_KEYS.filter((key) => preferences[key] !== false);
			return on.length ? on.map((key) => t(`pushCat.${key}`)).join(t("list.separator")) : t("push.allOff");
		}

		/**
		 * The categories that would ring twice while the plugin writes the
		 * phone's own wording: DSH Mobile pushes them with its fixed text.
		 */
		function pushClashLabel(preferences) {
			if (!preferences) return "";
			return ["response", "question", "approval"]
				.filter((key) => preferences[key] !== false)
				.map((key) => t(`pushCat.${key}`))
				.join(t("list.separator"));
		}

		/**
		 * What this platform's notification permission is. The Android app owns
		 * the system permission, and a page cannot read it; the web permission
		 * is the one the page itself can see.
		 */
		function permissionLabel() {
			if (nativeBridge()) {
				return nativeDenied
					? t("permission.androidDenied")
					: t("permission.androidUnknown");
			}
			if (!supported()) return t("permission.unsupported");
			if (Notification.permission === "granted") return t("permission.granted");
			if (Notification.permission === "denied") return t("permission.denied");
			return t("permission.default");
		}

		/** Settings → Plugins tab: the plugin's runtime switches. */
		function DesktopNotifySettings() {
			const [state, setState] = React.useState(null);
			const [error, setError] = React.useState("");
			const [events, setEvents] = React.useState(() => readEvents());
			const [channel, setChannel] = React.useState(lastChannel);
			const [push, setPush] = React.useState(mobilePushState);
			const [phone, setPhone] = React.useState(phoneText);
			const [categories, setCategories] = React.useState(mobilePushPreferences);

			React.useEffect(() => {
				let alive = true;
				fetch("/desktop-notify/config", { cache: "no-store" })
					.then((response) => response.json())
					.then((value) => {
						if (alive) setState(value);
					})
					.catch((reason) => {
						if (alive) setError(String(reason && reason.message ? reason.message : reason));
					});
				const timer = setInterval(() => {
					if (!alive) return;
					setEvents(readEvents());
					setChannel(lastChannel);
					setPush(mobilePushState);
					setPhone(phoneText);
					setCategories(mobilePushPreferences);
				}, 2000);
				return () => {
					alive = false;
					clearInterval(timer);
				};
			}, []);

			const update = (patch) => {
				setState((previous) => ({ ...(previous ?? {}), ...patch }));
				fetch("/desktop-notify/config", {
					method: "POST",
					headers: { "content-type": "application/json" },
					body: JSON.stringify(patch)
				})
					.then((response) => response.json())
					.then((value) => {
						setState(value);
						setError("");
					})
					.catch((reason) => setError(String(reason && reason.message ? reason.message : reason)));
			};

			if (error) {
				return React.createElement(
					"div",
					{ style: { padding: 16, fontSize: 13, color: "var(--dsw-alias-state-error-primary, #c00)" } },
					t("settings.loadFailed", { error })
				);
			}
			if (state === null) {
				return React.createElement("div", { style: { padding: 16, fontSize: 13, opacity: 0.7 } }, t("settings.loading"));
			}

			return React.createElement(
				"div",
				{ style: { padding: "4px 0 8px" } },
				React.createElement(
					"div",
					{ style: { fontSize: 13, opacity: 0.7, padding: "8px 0 4px" } },
					t("settings.intro")
				),
				React.createElement(SwitchRow, {
					title: t("settings.enabled.title"),
					hint: t("settings.enabled.hint"),
					checked: state.enabled !== false,
					onChange: (checked) => update({ enabled: checked })
				}),
				React.createElement(SwitchRow, {
					title: t("settings.foreground.title"),
					hint: t("settings.foreground.hint"),
					checked: state.notifyInForeground !== false,
					onChange: (checked) => update({ notifyInForeground: checked })
				}),
				React.createElement(SwitchRow, {
					title: t("settings.mobileSilent.title"),
					hint: t("settings.mobileSilent.hint"),
					checked: state.mobileSilent === true,
					onChange: (checked) => update({ mobileSilent: checked })
				}),
				React.createElement(SwitchRow, {
					title: t("settings.phoneText.title"),
					hint: t("settings.phoneText.hint"),
					checked: state.phoneText === "plugin",
					onChange: (checked) => update({ phoneText: checked ? "plugin" : "upstream" })
				}),
				React.createElement(
					"div",
					{ style: { fontSize: 12, opacity: 0.7, padding: "10px 0 0" } },
					t("settings.channel", { value: channelLabel(channel) })
				),
				React.createElement(
					"div",
					{ style: { fontSize: 12, opacity: 0.7, padding: "4px 0 0" } },
					t("settings.push", { value: pushLabel(push) })
				),
				React.createElement(
					"div",
					{ style: { fontSize: 12, opacity: 0.7, padding: "4px 0 0" } },
					t("settings.pushCategories", { value: pushCategoryLabel(categories) })
				),
				phone === "plugin" && pushClashLabel(categories)
					? React.createElement(
							"div",
							{ style: { fontSize: 12, padding: "4px 0 0", color: "var(--dsw-alias-state-error-primary, #c00)" } },
							t("settings.clashWarning", { categories: pushClashLabel(categories) })
						)
					: null,
				React.createElement(
					"div",
					{ style: { fontSize: 12, opacity: 0.7, padding: "4px 0 0" } },
					t("settings.permission", { value: permissionLabel() })
				),
				React.createElement(
					"div",
					{ style: { marginTop: 18 } },
					React.createElement(
						"div",
						{ style: { fontSize: 13, fontWeight: 500, marginBottom: 6 } },
						t("settings.events.title")
					),
					React.createElement(
						"div",
						{ style: { fontSize: 12, opacity: 0.7, marginBottom: 6 } },
						t("settings.events.hint")
					),
					events.length === 0
						? React.createElement("div", { style: { fontSize: 12, opacity: 0.6 } }, t("settings.events.empty"))
						: React.createElement(
								"div",
								{ style: { fontSize: 12, fontFamily: "ui-monospace, Menlo, monospace", lineHeight: "18px" } },
								events.map((event, index) =>
									React.createElement(
										"div",
										{ key: `${event.at}-${index}` },
										`${new Date(event.at).toLocaleTimeString()}  ${event.kind}`
									)
								)
							)
				)
			);
		}

		/** Mount this plugin's page into Settings as a `settings.section` entry. */
		function registerSettingsTab(ctx) {
			try {
				ctx.slots.inject("settings.section", () =>
					ctx.slots.register(
						{
							name: "settings.section",
							id: "desktop-notify",
							order: 40,
							label: () => t("settings.tab"),
							locale: NS
						},
						DesktopNotifySettings
					)
				);
			} catch (error) {
				debugLine(`settings tab failed: ${error && error.message}`);
			}
		}

		function install(ctx) {
			registerSettingsTab(ctx);

			// The app posts its task notification on two channels with two tags;
			// the router merges them into one slot.
			ensureNotificationRouter();
			ctx.effect(
				() => () => {
					const router = ownInvokeRouter;
					if (router && router.bridge.invoke === router.wrapper) {
						try {
							router.bridge.invoke = router.original;
						} catch (error) {
							// The bridge keeps the wrapper; nothing else to undo.
						}
					}
					ownInvokeRouter = undefined;
				},
				"desktop-notify: android notification router"
			);

			let notifyInForeground = true;
			let hostFeedWorks = false;
			let cursor = 0;
			let seeded = false;
			/** Whether a poll is in flight; only one may fly at a time. */
			let polling = false;
			/** The timer of the next poll, when the host did not hold the request. */
			let pollTimer = null;
			/**
			 * The loop this page currently lets run.
			 *
			 * Teardown stops a loop on its own, but a loop that outlives its
			 * instance any other way — a teardown that never ran, a held request
			 * answered late — would keep announcing every moment. Each instance
			 * takes this slot as it applies, and every round of an older loop
			 * finds it is no longer the owner and goes quiet.
			 */
			const ownLoop = {};
			try {
				window.__dshNotifyPollLoop = ownLoop;
			} catch (error) {
				// A page that refuses the slot keeps the teardown path.
			}
			const ownsLoop = () => {
				try {
					return window.__dshNotifyPollLoop === ownLoop;
				} catch (error) {
					return true;
				}
			};
			/** The request being held right now, so teardown can cancel it. */
			let request = null;
			/**
			 * Whether this plugin instance has been torn down.
			 *
			 * A rebuilt client bundle disposes the old instance and imports the
			 * new one. The old instance's held request still answers, and without
			 * this flag its loop would restart itself and announce every later
			 * moment a second time — one more copy per rebuild.
			 */
			let disposed = false;

			/**
			 * Ask again: at once when the host held the request, after the
			 * polling interval when it answered right away.
			 *
			 * The immediate retry must not go through a timer: a hidden page has
			 * its timers throttled to a minute, and that is exactly what this
			 * loop exists to avoid.
			 * @param delay - 0 for an immediate retry, else the milliseconds.
			 */
			function schedulePoll(delay) {
				if (pollTimer !== null) {
					clearTimeout(pollTimer);
					pollTimer = null;
				}
				if (delay <= 0) {
					void poll();
					return;
				}
				pollTimer = setTimeout(() => {
					pollTimer = null;
					void poll();
				}, delay);
			}

			/**
			 * Whether a queued moment is recent enough to show on a fresh page.
			 *
			 * A moment without a timestamp counts as recent: an older host that
			 * does not stamp its items must not hide them all.
			 * @param item - the queued moment.
			 * @returns whether the moment still belongs to the user.
			 */
			function isRecent(item) {
				if (!item || typeof item.at !== "number") return true;
				return Date.now() - item.at <= FRESH_WINDOW_MS;
			}

			async function poll() {
				if (polling || disposed || !ownsLoop()) return;
				polling = true;
				// The native bridge can arrive after this plugin applies, so every
				// poll re-checks the notification router.
				ensureNotificationRouter();
				let again = POLL_MS;
				try {
					const started = Date.now();
					// The host holds the request for at most its own limit; the
					// abort is the safety net for a request that never comes back,
					// and teardown uses it too.
					const controller = typeof AbortController === "function" ? new AbortController() : undefined;
					request = controller ?? null;
					const abortTimer = controller ? setTimeout(() => controller.abort(), POLL_ABORT_MS) : undefined;
					// The very first request is a plain one: it tells the page what
					// the queue already holds, and the long poll starts after it.
					const ask = seeded ? `?after=${cursor}&wait=${LONG_POLL_WAIT}` : `?after=${cursor}`;
					let response;
					try {
						response = await fetch(`/desktop-notify/pending${ask}`, {
							cache: "no-store",
							...(controller ? { signal: controller.signal } : {})
						});
					} finally {
						if (abortTimer !== undefined) clearTimeout(abortTimer);
						if (request === controller) request = null;
					}
					if (!response.ok) throw new Error(`HTTP ${response.status}`);
					const data = await response.json();
					if (disposed || !ownsLoop()) return;
					const held = Date.now() - started;
					hostFeedWorks = true;
					if (typeof data.notifyInForeground === "boolean") notifyInForeground = data.notifyInForeground;
					if (typeof data.mobileSilent === "boolean") mobileSilent = data.mobileSilent;
					if (data.phoneText === "plugin" || data.phoneText === "upstream") phoneText = data.phoneText;
					if (typeof data.phoneCategory === "string" && data.phoneCategory) phoneCategory = data.phoneCategory;
					if (phoneText !== appliedPhoneText) {
						// The phone's categories follow the wording: one channel per moment.
						appliedPhoneText = phoneText;
						void setPhoneCategories(phoneText === "plugin");
					}
					const items = Array.isArray(data.notifications) ? data.notifications : [];
					const newest = items.reduce((max, item) => (typeof item.id === "number" && item.id > max ? item.id : max), cursor);
					const firstRun = !seeded;
					cursor = newest;
					seeded = true;
					// The first request also brings the moments that arrived before this
					// page loaded. The app posts its own fixed wording for those, so the
					// recent ones are shown now and this plugin's wording replaces it.
					// Older moments are left alone.
					const fresh = firstRun ? items.filter((item) => isRecent(item)) : items;
					// A page that loads after a question settled receives both its
					// moment and its withdrawal in this one replay. Do not raise the
					// banner only to take it back in the same loop.
					const withdrawn = new Set(
						fresh
							.filter((item) => item && item.kind === "withdrawn" && typeof item.ref === "number")
							.map((item) => item.ref)
					);
					for (const item of fresh) {
						if (item && item.kind === "withdrawn") {
							withdrawMoment(item.ref);
							continue;
						}
						if (!item || withdrawn.has(item.id)) continue;
						const hasSession = typeof item.sessionId === "string";
						// Only the system screen-recording prompt is Session-less: it is
						// raised by the computer, so clicking only brings the app forward.
						if (!hasSession && item.kind !== "screen") continue;
						const focused = typeof document !== "undefined" && document.hasFocus();
						if (!notifyInForeground && focused && (!hasSession || item.sessionId === currentSessionId())) {
							lastNote = `skip(focused,current) ${item.title}`;
							debugLine(lastNote);
							continue;
						}
						// One moment, one notification per device: the replay of a
						// fresh page, a rebuilt plugin and a second window all read
						// the same queue.
						if (!claimMoment(item.id)) {
							lastNote = `skip(seen) ${item.title}`;
							debugLine(lastNote);
							continue;
						}
						// Prefer the client's own title: a Session resumed after a restart
						// never re-emits its `session/title` event, so the host only has the
						// working-directory fallback.
						const row = hasSession ? snapshotOf(sessions.list) : undefined;
						const known = row && row.byId ? row.byId[item.sessionId] : undefined;
						const title = (known && known.displayTitle) || item.title || "DeepSeek Harness";
						const body = item.body || t("body.fallback");
						// Remember the wording: the app posts the same moment a
						// moment later, and its post would otherwise replace this
						// text with the app's fixed wording.
						if (typeof item.appTag === "string") rememberMoment(item.appTag, title, body);
						void show(title, body, hasSession ? () => openSession(item.sessionId, item.turn) : undefined, {
							id: item.id,
							sessionId: item.sessionId,
							kind: item.kind,
							appTag: item.appTag
						});
					}
					// The host held the request: ask again without a timer. A host
					// that answered at once (or does not know `wait`) falls back to
					// the polling interval. Moments that just arrived are answered
					// right away too, so the next request goes out immediately.
					if (items.length > 0 || (data.waited === true && held >= LONG_POLL_MIN_MS)) again = 0;
				} catch (error) {
					debugLine(`poll failed: ${error && error.message}`);
				} finally {
					polling = false;
				}
				// A torn-down instance owns no feed: starting another round would
				// leave a loop nobody can stop, and every later moment would be
				// announced once more per rebuild.
				if (disposed || !ownsLoop()) return;
				schedulePoll(again);
			}

			// Fallback for a client whose host half serves no route: watch the Session
			// list for a running → finished transition.
			const list = sessions.list;
			const running = new Map();
			let listSeeded = false;
			const snapshotOf = (source) => {
				try {
					return source && typeof source.getSnapshot === "function" ? source.getSnapshot() : undefined;
				} catch (error) {
					return undefined;
				}
			};
			const fallbackEvaluate = () => {
				if (hostFeedWorks) return;
				const state = snapshotOf(list);
				if (!state || !Array.isArray(state.ids)) return;
				for (const id of state.ids) {
					const row = state.byId ? state.byId[id] : undefined;
					if (!row) continue;
					const wasRunning = running.get(id);
					running.set(id, row.running === true);
					if (!listSeeded) continue;
					if (wasRunning !== true || row.running === true) continue;
					if (row.origin === "subagent" || row.blank === true) continue;
					void show(row.displayTitle || "DeepSeek Harness", t("fallback.turnFinished"), () => openSession(id), {
						sessionId: id,
						kind: "stop"
					});
				}
				listSeeded = true;
			};

			const unsubscribers = [];
			try {
				if (typeof list.subscribe === "function") unsubscribers.push(list.subscribe(fallbackEvaluate));
			} catch (error) {
				// The host feed is the primary path anyway.
			}

			try {
				fallbackEvaluate();
			} catch (error) {}

			void poll();
			// The long poll carries the feed; this timer is the safety net for a
			// request that never comes back.
			const fallbackTimer = setInterval(() => void poll(), POLL_FALLBACK_MS);
			unsubscribers.push(() => {
				clearInterval(fallbackTimer);
				if (pollTimer !== null) {
					clearTimeout(pollTimer);
					pollTimer = null;
				}
			});

			// Ask the Mobile Gateway now and then whether its web push is active:
			// once it is, this plugin keeps quiet on the phone.
			const refreshPush = async () => {
				const detected = await detectMobilePush();
				mobilePushState = detected.state;
				mobilePushPreferences = detected.preferences;
				debugLine(`mobile push: ${mobilePushState}`);
				// The plugin's push and DSH Mobile's own push would both ring for
				// one moment unless the built-in categories are out of the way.
				if (phoneText === "plugin" && detected.state === "on" && phoneClashes(detected.preferences)) {
					await setPhoneCategories(true);
				}
			};
			void refreshPush();
			const pushTimer = setInterval(() => void refreshPush(), PUSH_CHECK_MS);
			unsubscribers.push(() => clearInterval(pushTimer));

			debugLine(`ready (permission=${supported() ? Notification.permission : "no-api"})`);

			// Electron sometimes only activates the app instead of delivering the click.
			// Navigate on activation only when a notification was dismissed moments
			// before it — that is what a real click looks like. Any other way of
			// returning to the app (Cmd+Tab, Dock, menu bar) leaves the view alone.
			/** Open the Session a handed-back tag points at, and drop the parameter. */
			const openForwarded = () => {
				const forwarded = taggedSession();
				if (!forwarded) return false;
				try {
					const url = new URL(window.location.href);
					url.searchParams.delete(forwarded.name);
					window.history.replaceState(window.history.state, "", url.toString());
				} catch (error) {
					// The parameter stays; the next focus tries again.
				}
				reportOpen(() => openSession(forwarded.sessionId), "opened from forwarded tag");
				return true;
			};
			const onFocus = () => {
				record("focus");
				const now = Date.now();
				for (const entry of [...awaitingOpen]) {
					if (now - entry.at > 10 * 60 * 1000) {
						const index = awaitingOpen.indexOf(entry);
						if (index >= 0) awaitingOpen.splice(index, 1);
					}
				}
				const openEntry = (entry, note) => {
					const index = awaitingOpen.indexOf(entry);
					if (index >= 0) awaitingOpen.splice(index, 1);
					setTimeout(() => reportOpen(entry.open, note), 200);
				};
				const clicked = awaitingOpen.filter(
					(entry) => entry.closedAt !== undefined && now - entry.closedAt < 1500
				);
				if (clicked.length > 0) {
					openEntry(clicked[clicked.length - 1], "opened after click");
					return;
				}
				// A phone that hands the tag back carries the Session itself.
				if (openForwarded()) return;
				// The Android app brings itself to the front on a tap but cannot report
				// which Session it was about, so coming back to the front right after
				// a notification raised in the background counts as that tap.
				const resumed = awaitingOpen.filter(
					(entry) => entry.native === true && entry.raisedInBackground === true && now - entry.at < 5 * 60 * 1000
				);
				if (resumed.length === 0) return;
				if (resumed.length > 1) {
					// Several notifications are waiting; picking one would be a guess.
					lastNote = `skipped(ambiguous) ${resumed.length}`;
					debugLine(lastNote);
					toast(t("toast.pendingNotifications", { count: resumed.length }));
					return;
				}
				openEntry(resumed[0], "opened after app resume");
			};
			window.addEventListener("focus", onFocus);
			unsubscribers.push(() => window.removeEventListener("focus", onFocus));
			// A phone app reports the return to the front as a visibility change.
			const onVisibility = () => {
				if (typeof document === "undefined" || document.hidden) return;
				onFocus();
			};
			document.addEventListener("visibilitychange", onVisibility);
			unsubscribers.push(() => document.removeEventListener("visibilitychange", onVisibility));
			// A phone that opens the page with a handed-back tag lands on that Session.
			const forwardedTimer = setTimeout(() => openForwarded(), 300);
			unsubscribers.push(() => clearTimeout(forwardedTimer));

			ctx.effect(
				() => () => {
					// The held request is answered even when the page keeps it; it
					// must not restart the loop of an instance that is gone.
					disposed = true;
					try {
						if (request !== null) request.abort();
					} catch (error) {
						// A request already settled needs no abort.
					}
					for (const unsubscribe of unsubscribers) {
						try {
							if (typeof unsubscribe === "function") unsubscribe();
						} catch (error) {
							// Disposal stays best-effort.
						}
					}
				},
				"desktop-notify: subscriptions"
			);

			// One-time hello: makes the plugin visibly live and lets the platform ask
			// for the notification permission up front instead of mid-task.
			void (async () => {
				const granted = await ensurePermission();
				if (!granted && !nativeBridge()) return;
				try {
					if (window.localStorage.getItem(HELLO_KEY) === "1") return;
					window.localStorage.setItem(HELLO_KEY, "1");
				} catch (error) {
					return;
				}
				void show("DeepSeek Harness", t("hello.body"), undefined);
			})();
		}

		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});
