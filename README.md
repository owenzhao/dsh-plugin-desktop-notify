# dsh-plugin-desktop-notify

Desktop notifications for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) —
one ping when a turn finishes, when the agent asks you a question, and when an
approval is waiting. Clicking a notification brings the app forward **and opens the
conversation that raised it**.

No helper app, no `osascript`, no shell hooks. Everything runs inside the Harness
client, so the notification is delivered under the **DeepSeek Harness** identity
(the same one macOS shows in 系统设置 → 通知).

English | [简体中文](./README.zh.md)

## Features

| Moment | Detected from | Notification |
|---|---|---|
| A turn finishes | `turn/end` in the Session event stream | title = Session title, body = the first line of the reply |
| The agent asks a question | a `tool/call` of `ask_user_question` | body = `在等你回答：<the question>` |
| An approval is waiting | `approval/asked` in the Session event stream | body = `需要批准：<tool name>` |
| Plugin first activated | once per browser profile | a "notifications enabled" hello |

- Clicking a notification opens the Session that raised it.
- If the platform activates the app without delivering the click (Electron on macOS
  sometimes does), that activation counts as a click only when the notification was
  dismissed a moment earlier. Coming back to the app any other way — Cmd+Tab, the Dock,
  the menu bar — leaves your current view alone.
- Subagent Sessions and blank Sessions are skipped, so a fan-out does not spam you.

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
stands down for that exact moment, so one turn rings once; in the foreground, and for
approvals and questions, the plugin speaks with its own title and body.

"The page is still alive" is the catch: once the screen goes off, or the process is
reclaimed, the WebView stops running and nobody receives the task event — no client
can notify then. The Android app has no background channel of its own today (no
foreground service, no FCM). That last hop is upstream:
[saya-ch/dsh-mobile#377](https://github.com/saya-ch/dsh-mobile/issues/377).

The Android app's native channel carries only `title`, `body` and `tag`, and the
plugin builds the tag itself: `dsh-dn-<session id>`. **The app does not hand that
tag back today** — its tap PendingIntent carries no extras, so a tap merely brings
the app to the front and the page never learns which notification was tapped.

The plugin side is ready for the exact case: whenever the page URL carries such a tag
(any parameter name, e.g. `?dsh-notify=dsh-dn-session-xxx`), the page opens that
Session directly, with no guessing. The plugin also sends
`navigate: "/?dsh-notify=<tag>"` with the notification — the field proposed upstream,
shaped like the `navigate` the web push payload already uses. Today's app ignores it.

What the app side needs ([dsh-mobile](https://github.com/saya-ch/dsh-mobile)):

- **Preferred**: an optional `navigate` field on `notification.notify`. The app puts
  it into the Intent extras and opens that path on tap. The page owns the meaning of
  the parameter, the app only carries it — the same split the web push uses.
- **Smallest change**: put the `tag` into the Intent extras and open the page with
  `?dsh-notify=<tag>` on tap.

Until then, the fallback when the app returns to the front is: with exactly one
notification waiting, open it; with several, do not guess and just report how many
are waiting.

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

The plugin is a dual-face package: a host half (`lib/index.js`) and a browser half
(`lib/client.js`). It installs as an ordinary profile dependency, and the Loader
serves the browser half from an enabled row.

1. Install it into your profile:

   ```sh
   # from npm, once published
   dsh plugin --profile <profile> add dsh-plugin-desktop-notify

   # or straight from a checkout
   dsh plugin --profile <profile> add link:/absolute/path/to/dsh-plugin-desktop-notify
   ```

   DSH warns that the package "declares no dsh.bundle". That is expected: a bundle is
   a whole patch layer, while this is a single plugin row.

2. Add the row to `$DSH_HOME/profiles/<profile>/cordis.patch.yml`:

   ```yaml
   - insert:
       - id: desktop-notify
         name: dsh-plugin-desktop-notify
   ```

3. Restart the Harness app. The client boot graph is composed when the page renders,
   so a restart is what activates the plugin.

4. Allow notifications for **DeepSeek Harness** when the system asks. The first
   activation raises a one-time "notifications enabled" notification, which is also
   what triggers the permission prompt.

5. Optional: set 系统设置 → 通知 → DeepSeek Harness → **Alert Style** to
   *Persistent* if you want the banner to stay until dismissed instead of sliding
   away after a few seconds.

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
      name: dsh-plugin-desktop-notify
      config:
        notifyInForeground: false
```

## How it works

```
host half (Node)                                  browser half
┌──────────────────────────────┐                 ┌──────────────────────────────┐
│ session/event firehose       │                 │ polls every 2s               │
│  turn/end                    │   GET           │  /desktop-notify/pending     │
│  approval/asked      ────────┼──?after=<id>───▶│  ──▶ Web Notification        │
│  tool/call ask_user_question │                 │      click ──▶ openSession() │
│ queue {id, sessionId, title} │                 │  focus ──────▶ openSession() │
└──────────────────────────────┘                 └──────────────────────────────┘
```

The browser client only exposes the Session list — approvals and questions never
reach it. The host half watches the Session event firehose instead and keeps a short
queue, served on one read-only route. That is what lets every notification carry the
`sessionId` it belongs to, so a click always navigates to the right conversation.

The browser half keeps a fallback: if the route is unavailable (a composition without
a web server), it falls back to watching the Session list for a running → finished
transition, which still covers the most common case.

The browser half then picks the channel the platform offers: the Android app's native
channel inside the DSH Mobile app, and the plain `Notification` constructor on the
desktop and in the iPhone web app.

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
- Nothing on a phone: read the "通知通道" line in the settings tab. "尚未发出通知"
  means no channel was found at all, which usually means the address is not HTTPS;
  "手机推送" means the phone's own push delivered it and the plugin stood down.

## Limitations

- Notifications are only raised while a Harness window is open; nothing runs in the
  background.
- The page polls, so the delay between the event and the banner is up to ~2 seconds.
- Notification permission belongs to the Harness app or the browser; the plugin cannot
  grant it.
- A phone needs HTTPS; over plain HTTP the plugin has no way to notify.
- In the Android app, DSH Mobile announces a finished turn itself while the
  phone's page is hidden but still alive. The plugin stands down there, so one turn
  rings once. Once the page is suspended (screen off, process reclaimed) that chain
  breaks and a locked screen stays silent — see
  [saya-ch/dsh-mobile#377](https://github.com/saya-ch/dsh-mobile/issues/377).
- The plugin is not published to npm yet; install it from a checkout as shown above.

## License

MIT — see [LICENSE](./LICENSE).
