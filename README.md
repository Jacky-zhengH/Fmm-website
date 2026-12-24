# Midnight Letters｜深夜来信

首页 `/` 提供圣诞贺卡工坊和纪念档案。留言板暂时只展示外观，不受理投递。`/memories/nemu-200/` 是芙眠眠 Nemu 的 200 天特辑。特辑于北京时间 2026 年 11 月 28 日 00:00 自动解封。开发分支的验收记录见 [项目接续记录](docs/PROJECT_STATE.md)。

## 圣诞贺卡工坊

从首页点击「制作贺卡」，或直接访问 `/christmas/`。本分支 P2 在「换格式」里提供逐字长高、每层多两字、双层松枝和一长一短四组，每组 3 款。可预览左右字数和实际树形，再选择保留原话或使用示例。新树冠放不下已有对话时，保留原话的切换会暂停。换信纸和微调宽高不会改写文字。

左右各一句，最后两行每侧约 2 字。可以改写示例、清空逐格填，或点「粘贴对话」自动排版。每行写一轮，例如「在吗｜在呀」，也可以每句话单独一行，两句配成一轮。建议 6 到 12 轮。每格可多写一两个字，另按文字实测宽度校验。请按提示补齐空格或改短长句。树下寄语选填，最多 14 字，留空时不显示便笺。

选择「预览并保存贺图」下载 1080 × 1920 PNG，手机上也可尝试长按原图保存。文字和图片只在本页处理，刷新前请保存。当前版本不提供在线收件链接。

插画和简约信纸各 3 款。简约款可选「十二月笺」「松间初雪」「莓果针织」。所有信纸均可勾选半透明绕树丝带，或展开「左右署名与头像」单独为两侧添加名字和头像。每个名字最多 6 字，头像支持 10 MB 以内的 JPG、PNG、WebP，在本机居中裁切并以圆形显示。切换格式或清空对话保留这些设置，删除名字或点「移除头像」即可取消。

开启丝带后，切换信纸会一起更换配色、织纹和绕法。丝带根据树冠宽度和行距调整折角，短树会在树干多绕一次。「十二月笺」的金色树顶星独立于丝带开关。

模板和示例见 `src/christmas/formats.ts`，气泡测量见 `tree.ts`。预览与保存共用 `card.ts`、`journal.ts`、`ribbon.ts` 和 `personal.ts`。`src/christmas/art/` 包含三张由 ImageGen 生成的插画信纸及三张独立绘制的 SVG 简约信纸。

## 小芙的圣诞礼物

直接访问 `/christmas/2026/`，或在工坊点「预览礼物」。点击礼盒或按钮，约五秒后可再拆一次。无需登录，随时可玩。系统开启减少动态效果时直接显示结果。独立页面使用 `src/gift/` 中的三张桌宠表情和单独绘制的圣诞装饰。

六款信纸均可勾选「附上小芙的圣诞邮票」，默认关闭。开启后寄语会排入邮票旁的便笺。预览和导出共用 `src/christmas/stamp.ts`。二维码只指向 `https://fmm-website.pages.dev/christmas/2026/`，不包含对话、署名或头像。预览分支上的二维码同样指向正式域名，试用时请直接点「预览礼物」。

## 本地运行

推荐 Node.js 22 LTS（22.12 或以上）。在 `fmm-website` 目录运行以下命令。若 PowerShell 禁用 npm 脚本，使用 `npm.cmd` 替换 `npm`。

```powershell
npm ci
npm run dev
```

- [深夜来信首页](http://127.0.0.1:5173/)
- [圣诞贺卡工坊](http://127.0.0.1:5173/christmas/)
- [小芙的圣诞礼物](http://127.0.0.1:5173/christmas/2026/)
- [Nemu · 200 Days](http://127.0.0.1:5173/memories/nemu-200/)
- [免登录预览](http://127.0.0.1:5173/memories/nemu-200/preview/)
- [从零点前五秒开始预览](http://127.0.0.1:5173/memories/nemu-200/?at=2026-11-27T23%3A59%3A55%2B08%3A00)
- [直接预览零点后的信封](http://127.0.0.1:5173/memories/nemu-200/?at=2026-11-28T00%3A00%3A01%2B08%3A00)

模拟从 URL 指定的北京时间开始按实际经过时间推进。生产构建忽略 `at`。运行 `node --experimental-strip-types --test tests/*.test.mjs` 验证排版、时钟和歌词。用 `npm run build` 检查类型并生成 `dist/`，然后用 `npm run preview` 预览生产产物。首页、圣诞工坊、特辑和免登录预览都有自己的 HTML，可以直接访问和刷新。

## 替换信件、图片和音乐

内容集中在 `public/memories/nemu-200/`。

| 路径 | 用途 |
| --- | --- |
| `letter.md` | 用 `## 章节名` 划分各章，段落之间空一行。标题须与配置中的 `title` 一致。 |
| `config.json` | 编辑 `recipient`、`days`、`unlockAt`、`displayDate`、`subtitle`、`signature`、章节顺序、音乐及海报。章节可设 `paper: "storybook"` 使用童话信纸。`unlockAt` 保持带时区的 ISO 时间。正式内容齐备后将 `draft` 改为 `false`。 |
| `images/` | 放 Fmm 立绘、截图和图像。推荐透明 PNG 或 WebP。章节可设 `image`、`imageAlt`、`imageWidth`、`imageHeight` 和 `background`。填写图片原始宽高可以提前留出位置。 |
| `music/` | 存放网站使用的音频。当前使用《ドキュメント》的 192 kbps 网页 MP3。 |

活动级 `music` 配置一首曲目，`title` 为曲名，`volume` 是 0–1 的初始增益，`music.src` 是活动目录内的相对路径。`music.cues` 按播放秒数切换环境色，章节的 `enter` 可填 `fade` 或 `rise`，`exit` 可填 `fade`，`animations` 可关闭活动过场。

读到落幕后，可在海报页切换月亮纪念和童话信笺，并分别保存 PNG。`poster.avatars` 设置月亮左右头像，`poster.storybookArtwork` 设置童话插图，均使用活动目录内的相对路径。月亮海报还支持 `message`、`accent` 和 `artwork`。

## 《ドキュメント》配乐

`local-media/document-original.flac` 保留 44.1 kHz、16 bit 双声道原件（31,947,810 字节）。FFprobe 实测约 4 分 44.814 秒。源文件在最后约 0.3 秒的近静音区有解码告警。网站使用可完整解码的 44.1 kHz、192 kbps 双声道转码（6,837,437 字节），发布文件为 `public/memories/nemu-200/music/document-web.mp3`。Vite 优先使用忽略目录中的同名本机 MP3，便于同时使用本机歌词预览。

拆信启动音乐，翻页、落幕和进入海报沿用同一个播放进度。早读完可以留在海报页继续听。读得更久时，歌曲自然结束，读者可选择重播。播放器提供进度拖动、静音、暂停、继续和音量调节。

下表用 FFmpeg 解码实际音源，按 8 秒窗测量波形 RMS 与频谱变化，并以频谱起音包络估算节奏。稳定脉冲约 160～162 次/分，也可按约 80 拍/分感受。边界为近似时间，供画面使用。

| 时间 | 音源观测 | 视觉参考 |
| --- | --- | --- |
| 0:00–0:12 | 低能量开场，低频逐步出现，约 0:12 能量明显跃升 | 保持夜色，让暖光慢慢抬起 |
| 0:12–1:52 | 节奏周期较稳定，能量多在 −11 至 −9 dBFS | 保持稳定环境光 |
| 1:52–2:33 | 频谱变化加密，平均能量升至约 −8 dBFS，约 2:24–2:32 更强 | 环境色略亮 |
| 2:33–3:15 | 平均能量回落，低频占比回升 | 降低环境亮度 |
| 3:15–4:32 | 进入持续高能量段，频谱变化再次加密 | 逐步加深蓝金层次 |
| 4:32–4:44.8 | 明显衰减，尾部趋近静音 | 若已打开落幕或海报，缓慢浮现柔和边光 |

### 双语字幕与正文长度

特辑的 UTF-8 字幕为 `public/memories/nemu-200/lyrics/document.ja.lrc` 和 `document.zh.lrc`，在 `music.lyrics.japanese` 和 `music.lyrics.chinese` 指定相对路径。日语时间轴沿用用户提供的 LRC，中文逐句使用同一时间戳。第一句在 0:36.64。文件在 2:30.69 和 4:11.72 用空字幕标记间奏和尾奏。

读取到配对歌词后，阅读和海报页面的播放器会显示歌词开关。电脑端同时呈现前一句、当前句和后一句，手机端只显示当前句。海报旁的字幕继续跟随歌曲进度，导出的 PNG 只包含海报画布。缺失歌词时自动隐藏字幕和开关。

两份文件用相同的时间戳（例如 `[00:12.34]`）配对。`[offset:+250]` 可让字幕提前 250 毫秒，负值用于延后。中文文件省略 `offset` 时沿用日语偏移。若两份都注明偏移，按调整后的时间配对。每句最多保留 8 秒。没有设置活动歌词时，Vite 开发版可读取 `local-media/document.ja.lrc` 和 `local-media/document.zh.lrc`。

当前特辑按原稿保留五章正文和一篇童话附页。宽屏正文沿插图环绕，图底以下恢复通栏。窄屏将插图放到开头段落之后。页面会提前准备第一张插图，阅读时也会准备后面最近的一张。纸张底部可翻页，电脑也可用方向键左右翻章，较长的正文可以自然滚动。

## Cloudflare Pages

静态页面可用 Cloudflare Pages 免费方案构建和托管。原型先在本机审看，正式发布前确认正文、图片、落款、可公开播放的音乐与解封保密要求。[Cloudflare Pages 免费方案限制](https://developers.cloudflare.com/pages/platform/limits/)

1. 将可公开发布的源码推送到 GitHub 仓库。Cloudflare 控制台中打开 **Workers & Pages → Create application → Pages → Connect to Git**，授权 Cloudflare 访问 `Jacky-zhengH/Fmm-website`。Git 集成会在生产分支更新时构建。[Cloudflare Git 集成](https://developers.cloudflare.com/pages/get-started/git-integration/)
2. 选择 Vue/Vite，Production branch 填 `main`，Build command 填 `npm run build`，Build output directory 填 `dist`，Root directory 留空。`.node-version` 选择 Node.js 22 LTS。需要手动指定时，设置 `NODE_VERSION=22`。[Cloudflare 构建环境](https://developers.cloudflare.com/pages/configuration/build-image/)
3. 确定 `pages.dev` 域名后，将其 HTTPS 来源设为构建环境变量 `SITE_ORIGIN`（无需尾部斜线），再部署以生成绝对分享图片地址。部署后检查五个入口直达及刷新、分享卡片、手机播放和海报保存，并用中国大陆网络验证访问。发送给纪念信收信人的链接使用 `/memories/nemu-200/`。

内测分支固定为 `codex/internal-review`。Cloudflare Pages 构建注入的 `CF_PAGES_BRANCH` 与分支完全一致时，预览域名下的 `/memories/nemu-200/` 直接进入已解封的信封，沿用正式的拆信、阅读和海报流程。搭建分支预览前在 Cloudflare Pages 启用 Access 并核实未登录访客会被拦截。本机可在运行 `npm run build` 前将 `CF_PAGES_BRANCH` 设为该分支值，构建后清除该变量，再用 `npm run preview` 查看产物。[Cloudflare 预览访问设置](https://developers.cloudflare.com/pages/configuration/preview-deployments/#customize-preview-deployments-access)

免登录预览使用正式站的 `/memories/nemu-200/preview/`，打开后即可拆信。发给收信人的正式链接使用 `/memories/nemu-200/`，按原定北京时间解封。两个地址可直接使用 Cloudflare Pages 提供的 `pages.dev` 域名。

所有 HTML 和 Cloudflare 的 `_headers` 都声明了 `noindex`。纯前端时间锁依赖访客设备时间。静态托管会公开 `letter.md` 和其他资源，知道路径的人在解封前也能请求。若正文必须等到零点才可获取，请先留在本地，待零点后发布正文或另行确认服务端方案。
