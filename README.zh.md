# dsh-plugin-desktop-notify

给 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 的桌面通知插件：
一轮跑完、我提问等你回答、有审批等你点的时候各弹一条。点通知会把 App 拉到前台，
**并直接打开发出这条通知的那条对话**。

不需要独立 App、不需要 `osascript`、不需要 shell hook。全部跑在 Harness 客户端里，
所以通知以 **DeepSeek Harness** 自己的身份发出（就是系统设置 → 通知里那条）。

[English](./README.md) | 简体中文

## 能做什么

| 时机 | 判断依据 | 通知 |
|---|---|---|
| 一轮结束 | 会话事件流里的 `turn/end` | 标题 = 会话名，正文 = 这条回复的第一行 |
| 我提问 | `ask_user_question` 的 `tool/call` | 正文 `在等你回答：<问题原文>` |
| 有审批 | 会话事件流里的 `approval/asked` | 正文 `需要批准：<工具名>` |
| 插件首次启用 | 每个浏览器配置一次 | 一条「通知已启用」的说明 |

- 点通知会切到发出它的那条会话。
- 如果平台点击通知时只把 App 拉到前台、没把点击传回页面（macOS 上的 Electron 有时如此），
  只有当通知在**刚刚**被关闭时，这次激活才算作点击；用 Cmd+Tab、Dock、菜单栏回到 App
  都不会改变你当前的视图。
- 子智能体会话、空白会话会被跳过，避免多智能体并行时刷屏。

## 环境要求

- 带 Web 客户端的 DeepSeek Harness：桌面版，或 `dsh web`。
- 支持 Web Notifications 的平台。桌面版里通知归属 Harness App 本身；浏览器标签页里
  通知归属浏览器，所以推荐用桌面版。
- 手机端另说，见下面的「手机端」。

## 手机端

手机上有两个客户端，各走各的通道：

| 手机上的客户端 | 通知通道 | 说明 |
|---|---|---|
| [DSH Mobile](https://github.com/saya-ch/dsh-mobile) Android App | App 的原生通知通道 | App 内置 WebView 没有 Web Notifications，插件改为请 App 代发系统通知。 |
| iPhone：DSH Mobile 的网页应用 | DSH Mobile 的网页推送 | 锁屏提醒插件自己发不了，归上游推送负责，见下面的「iPhone 的锁屏提醒」。 |

前提：

- 手机访问的地址必须是 **HTTPS**（安全上下文），否则浏览器不给通知权限。DSH Mobile
  的局域网网关本身就是 HTTPS。
- Android App 还要在系统里允许 **DeepSeek Harness** 发送通知；App 内
  「设置 → 通用设置 → 任务通知」只是打开系统通知设置页，它给的权限对插件的通知
  同样生效——这两条通知在系统层面没法拆开。

Android 上，**页面在后台但仍然活着**时，DSH Mobile 自己就会为回合结束发一条通知（固定模板的
标题和正文）。插件在这一刻让位，所以一个回合只响一次；前台时、以及审批和提问，
仍然由插件用自己的标题和正文发。

但"页面还活着"是前提：手机熄屏、切后台太久被系统回收进程之后，WebView 里的 JS 不再
运行，网关那条任务事件也就没人接收了——这时**任何客户端都发不出通知**。Android App
目前没有自己的后台通道（没有前台服务，也没有 FCM），这一段是上游待补的一跳：
[saya-ch/dsh-mobile#377](https://github.com/saya-ch/dsh-mobile/issues/377)。
- iPhone 上第一次要手动允许该站点发通知。

Android App 的原生通道只带 `title`、`body`、`tag` 三个字段，其中 `tag` 由插件自己拼：
`dsh-dn-<session id>`。**App 目前没有把 tag 还回页面**——它的点击 PendingIntent 里
没有任何附加数据，所以点通知只会把 App 拉到前台，页面无从知道是哪一条。

插件这边已经准备好精确跳转：只要页面地址里带回一个这样的 tag（参数名不限，例如
`?dsh-notify=dsh-dn-session-xxx`），页面就会直接打开那条会话，不做任何猜测。插件发
通知时同时带上 `navigate: "/?dsh-notify=<tag>"`——这是建议上游补的字段，形状和网页推送
payload 里已有的 `navigate` 一致；现在的 App 会忽略它。

上游要补的是（见 [dsh-mobile](https://github.com/saya-ch/dsh-mobile)）：

- **推荐**：`notification.notify` 增加可选 `navigate` 字段，App 把它放进 Intent 附加
  数据，点击时用该路径打开页面。页面只负责定义参数含义，App 只负责搬运，和网页推送
  的做法一致。
- **最小改动**：把 `tag` 放进 Intent 附加数据，点击时用 `?dsh-notify=<tag>` 打开页面。

在那之前，App 回到前台时的兜底是：只有一条待处理通知就直接打开它；有两条以上就不猜，
只提示「有 N 条通知待处理」。

插件设置页（**设置 → 插件 → 桌面通知**）底部有一行「通知通道」，显示最近一次通知走
的是哪条通道：App 原生通知 / 系统通知 / 手机推送。

### iPhone 的锁屏提醒：DSH Mobile 的网页推送

本地通知要页面活着才能弹——iOS 把主屏 Web App 切后台后 JS 就停了，所以手机锁屏时
收不到。锁屏那一段由
[DSH Mobile](https://github.com/saya-ch/dsh-mobile) 0.8.0 起自带的**网页推送**负责：

1. Safari 打开网关地址 → 配对 → 分享 → **添加到主屏幕**，之后**从主屏幕图标启动**。
2. 在 DSH 页面里：**设置 → 通用设置 → 网页推送通知** → 启用 → 允许通知 → 发送测试。
3. 需要 iOS / iPadOS **18.4+**，不需要原生 App，也不需要苹果开发者会员。

插件和这条推送是**接力**，不是重复：

- 插件在手机上会问网关「网页推送是不是已经开着」（`/mobile-access/push/config`）。
  开着的时候插件**自动让位**，不再弹本地通知，避免一条事情响两次。
- 推送是按类别开关的（问题 / 计划 / 审批 / 回复 / 目标 / 失败）。某个类别被你关掉时，
  插件会对这一类**补一条本地通知**，不会漏。
- 读不到网关状态时（设置页显示「未知」），用设置页的**「手机端不弹本地通知」**
  开关手动让位。

**iOS 上一个 Origin 只有一个页面级推送订阅**，所以本插件**不会**自己订阅推送：
一旦插件订阅了，上游那条推送就再也订不上，整条锁屏提醒都会哑掉。推送的活儿交给
上游，插件只负责让位。

#### 手机端用自己的文案（上游 0.8.6 起）

上游 0.8.6 给受信任的宿主插件开了 `ctx.mobilePush.notify({ sessionId, title, body,
category })`：走同一条投递管线（VAPID、加密、引用解析），但**标题和正文由插件写**。
插件设置页里的**「手机端用插件自己的文案」**打开后，锁屏上看到的就是「会话名 +
回复第一行」，不再是上游按类别写死的「回复已就绪 / 有一项回复已准备好查看。」。

上游的推送和插件的推送共用**同一个类别开关**，所以两边都开着时一件事会响两次
（上游那条固定文案 + 插件那条自己的文案）。插件因此用自己的推送走**「计划」**这个
类别——上游只在计划审核时才用它——并在手机上把「回复 / 问题 / 审批」关掉。
这一步由手机上的插件自己完成（它认得自己的安装），页面里会弹一条提示。

上游还差的一块（已在上游提 issue 跟踪）：

- [saya-ch/dsh-mobile#373](https://github.com/saya-ch/dsh-mobile/issues/373) —— iOS 上停用后重订收不到

### iPhone 上"授权 granted 但收不到通知"的坑

通知授权是**按站点**记的，不是按主屏上那个 web app 记的。于是会出现这种局面：
换了页面、重新"添加到主屏幕"，新的 web app 继承了站点上那个 `granted`——
**它自己从来没真正拿到过推送授权**，而且因为站点已经是 granted，
`Notification.requestPermission()` 不会再弹框、也没法让它自己再要一次。

表现就是：订阅建得出来、服务商回 201、设备就是不给显示。

治法是把站点的痕迹清干净，两样都要清：

1. 长按主屏上的 App → **移除**（不要选"删除 App"）。
2. Safari → 设置 → 应用 → Safari → 高级 → 网站数据 → 删掉这个站点
   （iOS 27 上没有单独的"网站设置"入口，清站点数据是唯一能重置授权的办法）。
3. Safari 打开网关地址重新配对 → 分享 → 添加到主屏幕 → **从主屏图标启动**。
4. 这次会真的再弹一次"允许通知"，点了才有推送。

另一个 iOS 的脾气：**退订会把那个 web app 的推送状态搞坏**——之后重新订阅出来的
订阅，服务商照收（201），设备却不投递。只有重建 web app（上面第 1、2 步）才恢复。

## 安装

这是一个双面包：宿主半边（`lib/index.js`）+ 浏览器半边（`lib/client.js`）。
它像普通插件一样作为 profile 依赖安装，浏览器半边由 Loader 的一行启用后下发。

1. 装进你的 profile：

   ```sh
   # 发布到 npm 之后
   dsh plugin --profile <profile> add dsh-plugin-desktop-notify

   # 或者直接从源码目录安装
   dsh plugin --profile <profile> add link:/绝对路径/dsh-plugin-desktop-notify
   ```

   安装时 DSH 会警告「declares no dsh.bundle」，这是正常的：bundle 是整层 patch 层，
   而这里只是单个插件行。

2. 在 `$DSH_HOME/profiles/<profile>/cordis.patch.yml` 里加一行：

   ```yaml
   - insert:
       - id: desktop-notify
         name: dsh-plugin-desktop-notify
   ```

3. 重启 Harness。客户端启动图是在页面渲染时组装的，所以重启才会激活插件。

4. 系统询问时，允许 **DeepSeek Harness** 发送通知。首次启用会弹一条一次性说明，
   那次调用也正是触发权限询问的时机。

5. 可选：系统设置 → 通知 → DeepSeek Harness → 提醒样式 改成 **提醒（Persistent）**，
   通知就会一直停在屏幕上直到你点掉，而不是几秒后自己缩走。

## 配置

**设置 → 插件 → 桌面通知**（插件自己在那一页注册了一个 Tab）：

| 开关 | 默认 | 含义 |
|---|---|---|
| 启用通知 | 开 | 关掉后不再弹任何通知，插件仍然保持加载。 |
| 前台也提醒 | 开 | 关掉后，只有当你不在看那条会话时才提醒。 |
| 手机端不弹本地通知 | 关 | 强制手机端只走 DSH Mobile 的网页推送。检测不到推送状态时用这个手动让位。 |
| 手机端用插件自己的文案 | 关 | 手机推送显示「会话名 + 摘要」，不再用上游按类别写死的文案。开启后手机端会把「回复 / 问题 / 审批」关掉、改走「计划」，避免一条事情响两次。 |

开关写入 `$DSH_HOME/state/desktop-notify.json`，下一次轮询就生效，**不用重启**。

Loader 行上的 `notifyInForeground` 仍然是**默认值**；设置页保存过的值优先于它：

```yaml
- insert:
    - id: desktop-notify
      name: dsh-plugin-desktop-notify
      config:
        notifyInForeground: false
```

## 实现

```
宿主半边（Node）                                浏览器半边
┌──────────────────────────────┐                 ┌──────────────────────────────┐
│ 监听 session/event           │                 │ 每 2 秒轮询                  │
│  turn/end                    │   GET           │  /desktop-notify/pending     │
│  approval/asked      ────────┼──?after=<id>───▶│  ──▶ 系统通知                │
│  tool/call ask_user_question │                 │      点击 ──▶ openSession()  │
│ 队列 {id, sessionId, title}  │                 │ 窗口焦点 ──▶ openSession()   │
└──────────────────────────────┘                 └──────────────────────────────┘
```

浏览器端的客户端接口只暴露「会话列表」，审批和提问根本到不了它手上。所以宿主半边
改去监听会话事件流，维护一个短队列，用一个只读路由发出去。这样每条通知都带着它
所属的 `sessionId`，点击才能准确跳到对应对话。

浏览器半边保留了兜底：如果那个路由拿不到（比如没有 Web 服务器的组合），就退回到
监听会话列表的「运行中 → 已结束」，至少覆盖最常见的情况。

通知走哪条通道由浏览器半边按平台挑：DSH Mobile Android App 里走 App 的原生通道，
桌面端和 iPhone 主屏应用走 `Notification` 构造器。

## 排查

- 在 Harness 窗口地址后加 `?notify-debug`，左下角会显示状态行，包含最近一次动作
  （`sent:`、`native:`、`skip(...)`、`open failed: …`）。
- 直接看队列：

  ```sh
  curl "http://127.0.0.1:<端口>/desktop-notify/pending?after=0"
  ```

  返回 `200` 和 `{"notifications":[...]}` 就说明宿主半边在跑。
- 完全没通知：先确认系统设置里 **DeepSeek Harness** 的通知是允许的，再看提醒样式。
- 点击只把 App 拉到前台、没切会话：这是上面说的 Electron 限制，正常由焦点兜底解决；
  如果仍失败，状态行里会有 `open failed: …` 和具体原因。
- 手机上没通知：看设置页那一行「通知通道」。停在「尚未发出通知」说明根本没找到可用
  通道，多半是地址不是 HTTPS；显示「手机推送」说明是手机自己的推送送达的，插件让位
  了。

## 已知限制

- 只在 Harness 窗口开着时才有通知，没有后台进程。
- 页面是轮询的，事件到弹出之间最多约 2 秒延迟。
- 通知权限属于 Harness App 或浏览器，插件无法替你授予。
- 手机端需要 HTTPS；地址不是 HTTPS 时插件无法通知。
- 在 Android App 里，页面在后台但仍活着时 DSH Mobile 自己就会为回合结束发一条通知；
  插件在这一刻让位，所以一个回合只响一次。页面一旦被系统挂起（熄屏、进程被杀），
  这条链路就断了，锁屏上不会有任何通知——见
  [saya-ch/dsh-mobile#377](https://github.com/saya-ch/dsh-mobile/issues/377)。
- iPhone 上锁屏通知靠 DSH Mobile 的网页推送；插件自己只在页面活着时弹本地通知。
- 还没发布到 npm，目前按上面的方式从源码安装。

## 许可证

MIT，见 [LICENSE](./LICENSE)。
