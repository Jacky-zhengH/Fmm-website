# 深夜来信项目接续记录

先在独立网站仓库 `fmm-website` 检查 `git status --short --branch`、`git log -1 --oneline`、远端分支及 PR。当前优先简版主页与圣诞活动，留言板保留静态外观。正式部署需用户确认。

## 圣诞工坊与简版主页

### 圣诞小芙特别篇已公开

2026-12-24，分支 `codex/xiaofu-christmas-gift`，关联 [Issue #10](https://github.com/Jacky-zhengH/Fmm-website/issues/10) 和 [PR #11](https://github.com/Jacky-zhengH/Fmm-website/pull/11)。`cbfbdcf` 新增 `/christmas/2026/` 及 `src/gift/`，使用获准公开的三张桌宠表情副本，单独绘制帽子、雪景、礼盒和星星。点击播放约五秒，可重播，无日期限制。`accc33d` 增加横屏适配、工坊预览和六款信纸共用的可选邮票。二维码固定指向正式站，无个人数据。

- 用户确认发布后，PR #11 已合并至 `main` 的 `b7f6e61`，与验收提交 `d89cbd2` 文件树一致。[正式主页](https://fmm-website.pages.dev/)、[贺卡工坊](https://fmm-website.pages.dev/christmas/) 和 [拆礼盒](https://fmm-website.pages.dev/christmas/2026/) 均已公开。开发预览仍受 Access 保护。
- 2026-12-24，使用 `local-media/gift-live.cjs` 解析发布前导出的 `stamp-card3.png` 并直达正式站。全新 Edge 会话（390、1280 像素）匿名打开及刷新均返回 200，拆礼盒后出现祝福和重播按钮。主页、工坊、纪念信和新版工坊下载通过。正式导出图 `local-media/gift-live.png` 为 1080 × 1920，解码地址一致，旧图无需重新制作。未用微信真机检查长按识别与保存。
- 本机生产构建和 18 项测试通过。Edge 检查 320、390、横屏 820 和 1280 宽度，覆盖直达刷新、点礼盒、重复点击、键盘重播、减少动态效果。6 款信纸 × 12 款格式开启邮票与丝带生成画布，抽查双署名、头像、空寄语和 14 字寄语。OpenCV 从 6 张 1080 × 1920 PNG 及各自宽 720、540 的模拟压缩图读出同一目标。开发环境回归主页、纪念信解封边界、章节、静音按钮与三种海报尺寸，模拟媒体播放，未试听。
- 本机 `local-media/` 保留 `xiaofu-christmas.html`（断网试玩通过）、`xiaofu-gift.mp4`、`xiaofu-gift.gif`、`gift-stamps.jpg` 和 `stamp-card3.png` 等样图。原始桌宠项目未改动。

### P2 文字版已公开

2026-12-24，用户确认后 [PR #9](https://github.com/Jacky-zhengH/Fmm-website/pull/9) 已合并到 `main` 的 `523af54`，与 `d8d8c01` 文件树相同。[正式主页](https://fmm-website.pages.dev/) 和 [工坊](https://fmm-website.pages.dev/christmas/) 无需登录。上线时已在 390、1280 宽度检查主页、工坊、原纪念信、十二月笺、丝带、署名和 1080 × 1920 下载，见本机 `local-media/p2-live.cjs` 与 `local-media/p2-live.png`。手写及挂件树留待后续。

### P2 文字版评审记录

2026-12-24，`8451579` 在 P2 草稿 PR #9 补回「十二月笺」金色树顶星。六款信纸在 `src/christmas/ribbon.ts` 各自设置丝带正反面、织纹、折角位置和绕法，画在对话下层，短树增加一次回绕。默认关闭，星星始终保留。

- 生产构建及 16 项测试通过。本机 Edge 生产预览检查开丝带的 6 种信纸 × 12 款格式均可生成画布图片，抽查长短树、非对称树、头像及 PNG 导出。320、390、1280 宽度检查工坊，开发环境复测首页、纪念信解封、章节、静音与海报。微信真机保存待确认。正式站保持 P1。
- 本机对照图见 `local-media/ribbon-compare.jpg` 和 `local-media/ribbon-styles.jpg`，关丝带版本为 `local-media/ribbon-plain.png`。

### P2 简约信纸初版

2026-12-24，`76e1666` 在同一 P2 开发分支和草稿 PR #9 增加「十二月笺」「松间初雪」「莓果针织」三款简约信纸。六种信纸均支持两侧分别署名、添加本地头像以及可选半透明丝带。头像仅在浏览器解码和居中裁剪。默认不带署名、头像或丝带。没有使用参考截图中的角色和姓名。

- 构建和 16 项测试通过。Edge 在 320、390、1280 宽度复测原页面与工坊，检查本机生产构建的署名超长、错误图片提示、两侧头像添加与移除、切换格式保留资料、PNG 导出。另在桌面逐一验证三种简约信纸和 12 种字数格式的 36 种组合可生成图像。原纪念信倒计时、拆信、章节、静音和海报回归通过。微信真机长按仍待确认。
- 本机样图见 `local-media/simple-styles.jpg`、`local-media/simple-samples.jpg` 和 `local-media/simple-compare.jpg`。头像为测试用示例。正式站仍为 P1，P2 待用户确认发布。

### P2 初版记录

2026-12-23，`codex/christmas-workshop` 的 `789244c` 已推送，关联 [Issue #8](https://github.com/Jacky-zhengH/Fmm-website/issues/8) 和 [草稿 PR #9](https://github.com/Jacky-zhengH/Fmm-website/pull/9)。[分支预览](https://codex-christmas-workshop.fmm-website.pages.dev/christmas/) 沿用 Access 保护，正式站仍为 P1。是否发布由用户确认。

- `src/christmas/formats.ts` 提供四类 12 款模板与对应示例。支持逐格填、改写和粘贴自动排版。切换前可以试排，保留文字时不丢弃写过的树冠和树干。宽高及三款信纸可独立调整。画布加入吊签、贴纸和带邮戳的寄语便笺。没有引入微信或参考感谢信原图。
- 构建与 16 项测试通过。本机 Edge 开发预览检查倒计时边界，最终生产构建在 320、390、1280 像素宽度实测首页、工坊刷新、换画风、超长保护、混排与表情、粘贴及 PNG 下载。12 款均实际生成 1080 × 1920 PNG。390 和 1280 宽度复查纪念信直达、拆信、静音、章节与海报。
- 本机查看 `local-media/p2-before-after.jpg`、`p2-styles.jpg` 和 `p2-formats.jpg`。脚本 `p2-qa.cjs` 和 `p2-compare.cjs` 也仅在本机保留。待确认视觉细节与微信真机保存。P3 手写、挂件树及后续互动收件未接入。

### P1 公开版

2026-12-23，P1 已按用户要求公开上线。`codex/christmas-workshop` 从 `43d9ede` 建立，功能提交 `fb7b52f` 与交接提交 `cfe89fd` 已通过 [PR #7](https://github.com/Jacky-zhengH/Fmm-website/pull/7) 合并至 `main` 的 `cf3f40e`，关联 [Issue #6](https://github.com/Jacky-zhengH/Fmm-website/issues/6)。

- 分享给朋友使用 [正式主页](https://fmm-website.pages.dev/) 和 [圣诞贺卡工坊](https://fmm-website.pages.dev/christmas/)。[原纪念信](https://fmm-website.pages.dev/memories/nemu-200/) 继续沿用旧地址。正式站无需 Access 登录。开发分支预览保留访问保护。
- 生产验证使用全新 Edge 会话，在 390 和 1280 像素宽度下核对首页、活动页和原纪念信均返回 200，无登录跳转。实测由首页进入、直达及刷新工坊、修改气泡、下载 1080 × 1920 PNG 和打开原信封。
- 实现位于 `index.html`、`src/home.css`、`src/night.css`、`christmas/index.html` 与 `src/christmas/`。多入口独立构建。P1 支持 10 层树冠加 2 层树干、两列输入、实时预览、落款、重填、超长提示与本地高清 PNG。刷新会丢失输入。首页无留言接口和投递控件。
- `npm.cmd run build` 与 `node --experimental-strip-types --test tests/*.test.mjs` 通过，12 项测试。Edge 本机开发及生产构建预览均在 320、390、1280 像素宽度通过首页跳转、直达刷新、改字、错误提示、重置及实际下载检查，PNG 为 1080 × 1920。390 和 1280 宽度验证原信解封、预览、拆信、静音、六章、两款海报和三种尺寸。开发环境测试倒计时边界。仅本机保留 `local-media/p1-qa.cjs` 和 `local-media/christmas-sample.png`。
- P1 不含后续阶段的功能。P4 计划互动收件与免登录撤回，P5 计划举报、清理和正式运营。

## 后续工作说明

下方记录来自独立的 `codex/guestbook` 分支 `3f959f9`。仅在恢复该分支的工作时使用。合并时保留圣诞入口与原纪念信地址。

## 留言板与主播收件箱

| 阶段 | 实际状态 | 完成或推进条件 |
| --- | --- | --- |
| 1. 实现与本机联调 | **已完成。** 2026-12-08 的实现提交 `f5beed8` 已推送到 `codex/guestbook`，对应 [草稿 PR #5](https://github.com/Jacky-zhengH/Fmm-website/pull/5)。Cloudflare 已为该提交生成 [受保护的页面预览](https://c673fa78.fmm-website.pages.dev/)。 | Vite 构建、16 项自动化测试、Pages Functions 编译、收件箱 Worker 构建预演和本机集成验证均通过。 |
| 2. 云端测试环境验收 | **待配置。本阶段留待后续。** 页面预览已部署，使用真实云端测试库和验证码的投稿及收件箱流程待验收。 | 恢复 Cloudflare 授权，在独立测试 D1 应用迁移，绑定 Pages Preview 和测试收件箱，配置测试域名的 Turnstile 和 Access。实测手机投稿、断网重试、私信隔离、站长审核和导出、主播只读及拒绝未授权邮箱。 |
| 3. 正式上线 | **待确认。** 圣诞 P1 已公开，主页留言板仍为静态占位，未启用投稿。 | 云端验收通过后再单独确认留言板发布。保留现有圣诞与纪念信入口，迁移并绑定独立生产 D1，配置 Access 和 Turnstile，启用 `GUESTBOOK_ENABLED` 并实测正式地址。 |

已经确认的功能包括匿名文字投稿、可选昵称、正文最多 500 字、默认私下投递、主动申请公开后由站长审核。主播可查看和翻页，站长可以审核、隐藏和导出 JSON。公共列表只返回获准公开的留言。200 天来信继续沿用既有路径。

### 留言板分支的验证及恢复

- 在项目目录运行 `npm.cmd run build` 和 `node --experimental-strip-types --test tests/*.test.mjs`。本机的 `local-media/guestbook-smoke.mjs` 及已有的 Functions 编译产物可以复跑 `node local-media/guestbook-smoke.mjs`。加 `--serve` 可打开 `http://127.0.0.1:8788/`，使用临时 D1 和模拟验证码进行操作。临时服务需确认启动，测试内容随进程结束清空。
- 本机集成已验证成功投稿、请求去重、私信不上墙、审核和隐藏、未授权访问、主播权限及站长导出。窄屏浏览器已检查表单和可见性选择，真机投稿及真实 Cloudflare 验证码、邮箱验证码留到阶段 2。
- 留言板上次交接时 Wrangler 未登录，生产授权邮箱待确认。部署参数和操作顺序见 [留言板分支 README](https://github.com/Jacky-zhengH/Fmm-website/blob/3f959f948ad7d633862273ccc7c800426466a26a/README.md#留言板与主播收件箱)。授权邮箱和密钥保存在 Cloudflare Secrets。
- 每个阶段验收后更新本页，记录最终提交、PR、实际验证、部署环境和下一项动作，再提交并推送开发分支。短会话从本页和 Git 状态恢复，已通过的验收按记录接续。
