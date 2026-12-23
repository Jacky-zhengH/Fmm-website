# 深夜来信项目接续记录

先在独立网站仓库 `fmm-website` 检查 `git status --short --branch`、`git log -1 --oneline`、远端分支及 PR。当前优先简版主页与圣诞活动，留言板保留静态外观。正式部署需用户确认。

## 圣诞工坊与简版主页

2026-12-23，`codex/christmas-workshop` 从 `origin/main` 的 `43d9ede` 建立，P1 实现提交 `fb7b52f`。关联 [Issue #6](https://github.com/Jacky-zhengH/Fmm-website/issues/6) 和 [草稿 PR #7](https://github.com/Jacky-zhengH/Fmm-website/pull/7)。未合并到正式站。

- Cloudflare 已为实现提交生成 [受保护的预览](https://3227fbdb.fmm-website.pages.dev/)。开发分支的 [主页](https://codex-christmas-workshop.fmm-website.pages.dev/) 和 [工坊](https://codex-christmas-workshop.fmm-website.pages.dev/christmas/) 对未登录访客跳转到 Cloudflare Access。正式主站为 `https://fmm-website.pages.dev/`，活动路径为 `/christmas/`，旧来信为 `/memories/nemu-200/`。
- 实现位于 `index.html`、`src/home.css`、`src/night.css`、`christmas/index.html` 与 `src/christmas/`。多入口独立构建。P1 支持 10 层树冠加 2 层树干、两列输入、实时预览、落款、重填、超长提示与本地高清 PNG。刷新会丢失输入。首页无留言接口和投递控件。
- `npm.cmd run build` 与 `node --experimental-strip-types --test tests/*.test.mjs` 通过，12 项测试。Edge 本机开发及生产构建预览均在 320、390、1280 像素宽度通过首页跳转、直达刷新、改字、错误提示、重置及实际下载检查，PNG 为 1080 × 1920。390 和 1280 宽度验证原信解封、预览、拆信、静音、六章、两款海报和三种尺寸。开发环境测试倒计时边界。仅本机保留 `local-media/p1-qa.cjs` 和 `local-media/christmas-sample.png`。
- 待确认微信真机长按保存、受保护预览登录后的效果和 P1 视觉验收。下一阶段 P2 拟扩展四类字数模板、自动排版和换画风。P3 为手写与挂件树，P4 为互动收件与免登录撤回，P5 为举报、清理和正式运营。后续功能均未接入。

## 后续工作说明

下方记录来自独立的 `codex/guestbook` 分支 `3f959f9`。仅在恢复该分支的工作时使用。合并时保留圣诞入口与原纪念信地址。

## 留言板与主播收件箱

| 阶段 | 实际状态 | 完成或推进条件 |
| --- | --- | --- |
| 1. 实现与本机联调 | **已完成。** 2026-12-08 的实现提交 `f5beed8` 已推送到 `codex/guestbook`，对应 [草稿 PR #5](https://github.com/Jacky-zhengH/Fmm-website/pull/5)。Cloudflare 已为该提交生成 [受保护的页面预览](https://c673fa78.fmm-website.pages.dev/)。 | Vite 构建、16 项自动化测试、Pages Functions 编译、收件箱 Worker 构建预演和本机集成验证均通过。 |
| 2. 云端测试环境验收 | **待配置。本阶段留待后续。** 页面预览已部署，使用真实云端测试库和验证码的投稿及收件箱流程待验收。 | 恢复 Cloudflare 授权，在独立测试 D1 应用迁移，绑定 Pages Preview 和测试收件箱，配置测试域名的 Turnstile 和 Access。实测手机投稿、断网重试、私信隔离、站长审核和导出、主播只读及拒绝未授权邮箱。 |
| 3. 正式上线 | **待确认。** 正式 `main` 已核实仍是 `43d9ede`，保持 [Nemu 200 天来信](https://fmm-website.pages.dev/memories/nemu-200/) 基线。 | 云端验收通过后，确认站长及主播邮箱、正式发布和生产配置。迁移并绑定独立生产 D1，配置 Access 和 Turnstile，启用 `GUESTBOOK_ENABLED` 并实测正式地址。 |

已经确认的功能包括匿名文字投稿、可选昵称、正文最多 500 字、默认私下投递、主动申请公开后由站长审核。主播可查看和翻页，站长可以审核、隐藏和导出 JSON。公共列表只返回获准公开的留言。200 天来信继续沿用既有路径。

### 留言板分支的验证及恢复

- 在项目目录运行 `npm.cmd run build` 和 `node --experimental-strip-types --test tests/*.test.mjs`。本机的 `local-media/guestbook-smoke.mjs` 及已有的 Functions 编译产物可以复跑 `node local-media/guestbook-smoke.mjs`。加 `--serve` 可打开 `http://127.0.0.1:8788/`，使用临时 D1 和模拟验证码进行操作。临时服务需确认启动，测试内容随进程结束清空。
- 本机集成已验证成功投稿、请求去重、私信不上墙、审核和隐藏、未授权访问、主播权限及站长导出。窄屏浏览器已检查表单和可见性选择，真机投稿及真实 Cloudflare 验证码、邮箱验证码留到阶段 2。
- 留言板上次交接时 Wrangler 未登录，生产授权邮箱待确认。部署参数和操作顺序见 [留言板分支 README](https://github.com/Jacky-zhengH/Fmm-website/blob/3f959f948ad7d633862273ccc7c800426466a26a/README.md#留言板与主播收件箱)。授权邮箱和密钥保存在 Cloudflare Secrets。
- 每个阶段验收后更新本页，记录最终提交、PR、实际验证、部署环境和下一项动作，再提交并推送开发分支。短会话从本页和 Git 状态恢复，已通过的验收按记录接续。
