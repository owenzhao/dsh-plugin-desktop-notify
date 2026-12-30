# @owenzhao_is_here/dsh-desktop-notify

[简体中文](./README.zh.md) | English

> [DSH Plugins](https://owenzhao.github.io/dsh-plugins/) · my DeepSeek Harness plugin collection

Desktop notifications for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) —
one ping when a turn finishes, when the agent asks you a question, and when an
approval is waiting. Clicking a notification brings the app forward, **opens the
conversation that raised it, and lands on the head of that reply** — the same
landing as clicking its mark on the turn rail, without the extra click.

No helper app, no `osascript`, no shell hooks. Everything runs inside the Harness
client, so the notification is delivered under the **DeepSeek Harness** identity
(the same one macOS shows in 系统设置 → 通知).

![DSH Settings → Desktop notifications: switches, channel status and recent events](docs/screenshot.png)

*Real macOS app screenshot: Settings → Desktop notifications.*

## Features

| Moment | Detected from | Notification |
|---|---|---|
| A turn finishes | `turn/end` in the Session event stream | title = Session title, body = the first line of the reply |
| The agent asks a question | the `user-questions/request` waterfall | body = `在等你回答：<the question>` |
| An approval is waiting | `approval/asked` in the Session event stream | body = `需要批准：<tool name>` |
| Computer Use asks for an application or the pointer | the same `user-questions/request`, with `intent.kind: approval` | body = `需要授权：<app name>` |
| macOS screen-recording consent prompt | `SCAlert` lines in the system log from `replayd` | body = `系统在等你允许屏幕录制`; withdrawn once the prompt is answered or closed |
| Plugin first activated | once per browser profile | a "notifications enabled" hello |

- Clicking a notification opens the Session that raised it and lands on the head of
  the reply it was about (the newest one when the moment named no turn).
- If the platform activates the app without delivering the click (Electron on macOS
  sometimes does), that activation counts as a click only when the notification was
  dismissed a moment earlier. Coming back to the app any other way — Cmd+Tab, the Dock,
  the menu bar — leaves your current view alone.
- Subagent Sessions and blank Sessions are skipped, so a fan-out does not spam you.
- On macOS 15 and later, the system occasionally shows its own screen-recording consent prompt; the plugin reminds you when it appears and withdraws the reminder when you answer it.
- A question's notification is withdrawn once the question is answered, cancelled, or times out. A timed question's phone push expires with its prompt; a banner that has already arrived cannot be taken back (Android's bridge has no dismiss call), so it may remain until dismissed.

## Requirements

- DeepSeek Harness with the web client — the desktop app or `dsh web`.
- A platform that supports the Web Notifications API. In the desktop app the
  notification belongs to the Harness app itself; in a browser tab it belongs to the
  browser, so the desktop app is the intended target.
- Phones are a separate story, see [Phones](#phones).

## Phones

The phone side has two clients, and each one has its own channel:

| Phone client | Channel | Why |
|---|---|---|
| [DSH Mobile](https://github.com/saya-ch/dsh-mobile) Android app | the app's native notification channel | Its WebView has no Web Notifications, so the plugin asks the app to raise the system notification. |
| iPhone: the DSH Mobile web app | DSH Mobile's web push | The plugin cannot notify a locked iPhone on its own — see [Lock-screen reminders on iPhone](#lock-screen-reminders-on-iphone-dsh-mobiles-web-push). |

The address you open on the phone has to be **HTTPS** — a secure context.
Without it the browser grants no notification permission. The DSH Mobile LAN
gateway is already HTTPS. The Android app also needs **DeepSeek Harness** allowed
to post notifications in system settings; the "任务通知" entry in Settings →
General only opens that system screen, and the permission it grants covers this
plugin's notifications too — the two cannot be separated there.

DSH Mobile raises its own Android notification for a finished turn while the
phone's page is hidden **but still alive**, with a fixed title and body. The plugin
posts into the app's own notification slot, so its own wording *replaces* the app's
instead of joining it: in the foreground, in the background, and for approvals and
questions, one moment produces one notification — with the plugin's title and body.

"The page is still alive" is the catch: once the screen goes off, or the process is
reclaimed, the WebView stops running and nobody receives the task event — no client
can notify then. The Android app grew a background channel for exactly this in
**0.7.3**: an opt-in `dataSync` foreground service keeps the event stream alive
after the WebView is suspended
([saya-ch/dsh-mobile#377](https://github.com/saya-ch/dsh-mobile/issues/377)).
Older apps have none (no foreground service, no FCM).

When the page is frozen or reclaimed, the plugin cannot post anything and the
lock screen shows the app's own fixed wording — the one Android case that still
cannot carry the plugin's text. Carrying it there needs the wording to travel with
the upstream event itself, see
[saya-ch/dsh-mobile#400](https://github.com/saya-ch/dsh-mobile/issues/400).

The Android app's native channel carries `title`, `body`, `tag` and `navigate`. The
tap target is the route the app accepts: `/?dsh-session=<base64url(session id)>` —
the Session id is opaque, so it travels encoded, and the app puts the route into
the tap Intent.

The tag decides how many notifications one moment produces. The app's own task
notification and this plugin's land in the same slot — same id, same channel — so
Android shows one notification when the tags match and two when they do not. The
plugin therefore borrows the app's tag, `dsh-task-bg-<digest>-<turn>`, where
`<digest>` is the first 16 bytes of `sha256(JSON.stringify(session id))` in hex,
and falls back to its own `dsh-dn-<session id>` when the host half could not
compute it.

The app itself posts a task notification on **two** channels: its background
service (`dsh-task-bg-…`) and its own page (`dsh-task-done-…`). The digest and the
turn are the same in both, but the tags differ, so Android keeps two records and the
user sees the same fixed wording twice. The plugin therefore also routes the app's
page-side tag into the background service's slot — it wraps the native bridge and
rewrites `dsh-task-done-<digest>-<turn>` to `dsh-task-bg-<digest>-<turn>` before the
call goes out. Nothing is swallowed: the notification is posted, only in the slot
everybody shares.

Known limit: the app's background path uses `dsh-task-bg-` in the debug build and
after upstream #395, but `dsh-task-done-` in the 0.7.3 release. On the 0.7.3
release the plugin's own notification therefore lands in the app's *page* slot, and
the two still show side by side.

The plugin owns the meaning of the parameter: whenever the page URL carries that
route — or one of our own tags, under any parameter name, e.g.
`?dsh-notify=dsh-dn-session-xxx` — the page opens that Session directly, with no
guessing. DSH Mobile's own mobile page understands the same route, so a tap opens
the right conversation either way.

Apps older than 0.7.3 ignore `navigate` and only bring themselves to the front. The
fallback when the app returns to the front is then: with exactly one notification
waiting, open it; with several, do not guess and just report how many are waiting.

A tap does not have to restart the page. The app asks the live page to open the
Session through `window.__dshMobileOpenSession(route)` and reloads the document
only when the call does not answer `true`. That page-side half belongs to the
mobile page itself (upstream #395, shipped in dsh-mobile 0.8.7), so the plugin
does not register the global and leaves whoever owns it alone. The plugin once
carried a shim for older pages; it was removed once 0.8.7 shipped the real one,
because the two implementations would only diverge. Against a dsh-mobile older
than 0.8.7 a tap still restarts the page.

Settings → Plugins → **桌面通知** ends with a "通知通道" line showing which channel
raised the last notification: app native / system / mobile push.

### Lock-screen reminders on iPhone: DSH Mobile's web push

A local notification needs a live page — iOS suspends a Home Screen web app in
the background, so a locked phone hears nothing. The lock-screen part
belongs to [DSH Mobile](https://github.com/saya-ch/dsh-mobile)'s **web push**
(plugin 0.8.0+):

1. Open the gateway address in Safari, pair, share → **Add to Home Screen**, then
   launch it from the Home Screen icon.
2. In the DSH page: **Settings → General → 网页推送通知** → enable → allow
   notifications → send a test.
3. Needs iOS / iPadOS **18.4+**; no native app, no Apple developer membership.

The plugin and that push are a relay, not a duplicate:

- On a phone the plugin asks the gateway whether web push is already active
  (`/mobile-access/push/config`). When it is, the plugin **stands down** and stops
  raising local notifications, so one moment never buzzes twice.
- Push is switched per category (questions / plans / approvals / responses / goals /
  failures). A category you turned off still gets a **local notification** from the
  plugin, so nothing goes missing.
- When the state cannot be read (the settings tab shows "未知"), use the
  **"手机端不弹本地通知"** switch to stand down by hand.

**iOS gives one page-level push subscription per origin**, so this plugin never
subscribes to push itself: the moment it did, the upstream push could no longer
subscribe and every lock-screen reminder would go mute. The delivery is the
upstream's job; the plugin only stands down.

Two gaps are tracked as upstream issues:

- [saya-ch/dsh-mobile#373](https://github.com/saya-ch/dsh-mobile/issues/373) — iOS: after disabling and enabling again, the new subscription is never delivered

#### The plugin's own wording on the phone (upstream 0.8.6+)

Upstream 0.8.6 opened `ctx.mobilePush.notify({ sessionId, title, body, category })`
for trusted host plugins: the same delivery pipeline (VAPID, encryption, reference
resolution), but with the **title and body written by the plugin**. With
**"手机端用插件自己的文案"** on in the settings tab, the lock screen shows the
Session name and the first line of the reply instead of the upstream's fixed
"回复已就绪 / 有一项回复已准备好查看。".

The Session name in that title is the name DSH gives the Session — the one it
writes after the first message, or the one you gave it by renaming the Session.
It is not the working directory's folder name: the host half asks the host's
title service, which folds the Session log, so the name is right even when the
plugin started after the Session did or another instance of the plugin was live
when the name arrived. Without that, the lock screen showed the folder name
instead — a long `dsh-plugin-…` that meant nothing on a phone.

The upstream push and the plugin's push share **one switch per category**, so with
both on, one moment buzzes twice (the upstream's fixed wording plus the plugin's
own). The plugin therefore sends its push under the **"计划"** category — the one the
upstream only uses for plan reviews — and switches "回复 / 问题 / 审批" off on the
phone. The phone does that itself (it knows its own installation); the page says so
in a toast.

### The "granted but nothing arrives" trap on iPhone

The notification permission belongs to the **site**, not to the Home Screen web
app. Re-adding the page to the Home Screen therefore hands the new web app the
old one's `granted` — while the new web app was never actually allowed to
notify, and because the site already says granted, `requestPermission()` never
prompts and cannot fix it.

What you see: the subscription is created, the push service answers 201, and
the device shows nothing.

The cure is to clear both traces:

1. Long-press the App on the Home Screen → **Remove** (not "Delete App").
2. Safari → Settings → Apps → Safari → Advanced → Website Data → delete the
   site (on iOS 27 there is no separate website-settings entry; clearing the
   site data is the only way to reset the permission).
3. Pair again in Safari, share → Add to Home Screen, and **launch it from the
   icon**.
4. Now the permission prompt really appears — allow it and push works.

The other iOS temper: an **unsubscribe leaves that web app's push state
broken** — a subscription created afterwards is accepted by the service (201) and
never delivered. Only a fresh web app (steps 1 and 2) brings it back.

## Install

```sh
dsh plugin --profile <profile> add @owenzhao_is_here/dsh-desktop-notify
```

The package is a bundle: `dsh.bundle.patch` inserts its `desktop-notify` row, so no manual `cordis.patch.yml` edit is needed. Restart the Harness app after installing: the client boot graph is composed when the page renders.

Allow notifications for **DeepSeek Harness** when the system asks. The first activation raises a one-time "notifications enabled" notification, which also triggers the permission prompt.

Optional: set 系统设置 → 通知 → DeepSeek Harness → **Alert Style** to *Persistent* if you want the banner to stay until dismissed instead of sliding away after a few seconds.

## Configuration

Settings → Plugins → **桌面通知** (the plugin registers its own tab there):

| Switch | Default | Meaning |
|---|---|---|
| 启用通知 | on | Turn every notification off without unloading the plugin. |
| 前台也提醒 | on | Notify even while the app window has focus. Turn it off to stay quiet when you are already looking at the Session that just finished. |
| 手机端不弹本地通知 | off | Force phones to use DSH Mobile's web push only. Turn it on when the push state cannot be detected. |
| 手机端用插件自己的文案 | off | Let the phone's push show the Session name and the summary instead of DSH Mobile's fixed wording. The phone then switches "回复 / 问题 / 审批" off and uses "计划", so one moment does not buzz twice. |

The switches write `$DSH_HOME/state/desktop-notify.json` and take effect on the next
poll — no restart needed.

The Loader row still supplies the **default** for `notifyInForeground`; a value saved
from the settings tab wins over it:

```yaml
- insert:
    - id: desktop-notify
      name: "@owenzhao_is_here/dsh-desktop-notify"
      config:
        notifyInForeground: false
```

## How it works

```
host half (Node)                                  browser half
┌──────────────────────────────┐                 ┌──────────────────────────────┐
│ session/event firehose       │                 │ long-polls the route         │
│  turn/end                    │   GET           │  /desktop-notify/pending     │
│  approval/asked      ────────┼──?after=<id>───▶│    ?wait=1                   │
│ user-questions/request       │   &wait=1       │  ──▶ Web Notification        │
│ queue {id, sessionId, turn,  │                 │      click ──▶ openSession() │
│       title}                 │                 │               + revealTurn() │
│ holds a request until a      │                 │  focus ──────▶ openSession() │
│ moment arrives               │                 └──────────────────────────────┘
└──────────────────────────────┘
```

The browser client only exposes the Session list — approvals and questions never
reach it. The host half watches the Session event firehose instead and keeps a short
queue, served on one read-only route. That is what lets every notification carry the
`sessionId` it belongs to, so a click always navigates to the right conversation.
The turn `turn/end` and `turn/start` carry rides along too, so the click can land on
the reply instead of the tail: `revealTurn()` clicks that turn's mark on the rail —
the same jump a reader makes — so the turn arrives at the top of the transcript even
when its history has to be paged in first. The workspace service selects a Session
but has no notion of a place inside it, and a scroll the page makes on its own does
not hold: the Chat re-anchors and the reader ends up back at the tail.

Questions are the exception to the event stream: the `ask_user_question` tool,
Computer Use's application grant, and a physical pointer move all ask through
`ctx.userQuestions`, which dispatches a `user-questions/request` waterfall and
appends no Session event. The host half listens to that waterfall instead — prepended,
because an answerer that claims the request never calls `next()`, so a listener further
in would hear only the requests nobody answered.

The browser half keeps a fallback: if the route is unavailable (a composition without
a web server), it falls back to watching the Session list for a running → finished
transition, which still covers the most common case.

The browser half then picks the channel the platform offers: the Android app's native
channel inside the DSH Mobile app, and the plain `Notification` constructor on the
desktop and in the iPhone web app.

### The route is long-polled

`GET /desktop-notify/pending?after=<id>&wait=1` asks the host to **hold** the request
when there is nothing to read yet, and to answer it the moment a moment arrives
(within 20 s; `wait=<ms>` asks for a shorter hold). The answer says whether it was
held (`"waited": true`).

That matters on a phone: a hidden page has its timers throttled by the browser, so a
plain poll can take a minute to notice a new moment — and the phone's lock screen
keeps showing the app's own fixed wording until then. A held request is not a timer,
so it cannot be throttled.

The browser half asks again at once when the host held the request, and after two
seconds when the host answered right away (an older host that does not know `wait`).
A 30-second timer is the safety net for a request that never comes back. Requests
without `wait` keep their old behaviour: they answer immediately.

### A fresh page still owes the recent moments

When the page asks for the first time, the queue may already hold a moment from a
few minutes ago: the app's background service has already posted its fixed wording
("Task finished") for it. The browser half does not drop that queue — the moments
from the last ten minutes are shown with this plugin's wording, which replaces the
app's fixed text. Older moments are left alone.

So after an app restart or a page reload the phone shows this plugin's session name
and summary, not the app's fixed wording.

A moment is still announced once per device. The ids this origin has shown live in
`dsh.notify.seen` (the last 64), so a reload, a rebuilt client bundle or a second
window stays quiet about what the user has already seen. The polling loop also
belongs to its plugin instance: when the harness replaces the bundle, teardown
aborts the held request and the loop does not start another round, and a new
instance takes a page-level slot so a loop that outlived its teardown any other
way goes quiet on its own. Without that, every rebuild left one more loop behind,
and one moment arrived as two or three identical notifications.

## Troubleshooting

- Open the Harness window with `?notify-debug` appended to its URL to show a status
  line in the bottom-left corner:
  `desktop-notify: running=…` and the last action taken (`sent:`, `native:`,
  `skip(...)`, `open failed: …`).
- Check the queue directly:

  ```sh
  curl "http://127.0.0.1:<port>/desktop-notify/pending?after=0"
  ```

  A `200` with `{"notifications":[...]}` means the host half is running.
- No notification at all: check that notifications are allowed for **DeepSeek
  Harness** in the system settings, and that the Alert Style is not fighting you.
- Clicking focuses the app but does not switch Sessions: this is the Electron
  limitation described above; the focus fallback is what normally resolves it. If it
  still fails, the status line reports `open failed: …` with the reason.
- It switches Sessions but stays at the tail: the reply may be older than the loaded
  page, which the plugin cannot page back to; or the turn is still running, in which
  case the view follows its own newest row and the landing gives up within a second
  rather than fight it.
- Nothing on a phone: read the "通知通道" line in the settings tab. "尚未发出通知"
  means no channel was found at all, which usually means the address is not HTTPS;
  "手机推送" means the phone's own push delivered it and the plugin stood down.

## Limitations

- Notifications are only raised while a Harness window is open; nothing runs in the
  background.
- The page long-polls, so the delay between the event and the banner is a moment.
  A host half that does not know `wait` falls back to a two-second poll.
- Notification permission belongs to the Harness app or the browser; the plugin cannot
  grant it.
- The macOS screen-recording prompt reminder relies on the system log stream
  (`/usr/bin/log stream`); with logging disabled, that reminder will not appear.
- A phone needs HTTPS; over plain HTTP the plugin has no way to notify.
- In the Android app, DSH Mobile announces a finished turn itself while the
  phone's page is hidden but still alive. The plugin stands down there, so one turn
  rings once. Once the page is suspended (screen off, process reclaimed) that chain
  breaks and a locked screen stays silent — app 0.7.3 covers that gap with its own
  opt-in foreground service, see
  [saya-ch/dsh-mobile#377](https://github.com/saya-ch/dsh-mobile/issues/377).
- The plugin is not published to npm yet; install it from a checkout as shown above.

## License

MIT — see [LICENSE](./LICENSE).
