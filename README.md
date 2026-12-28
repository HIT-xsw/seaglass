# 汐页 · Seaglass

为 ChatGPT 做的个性化阅读与改稿空间。把长回答里的几段话摘到一起，整理成下一次提问，或者对照两版文字，逐句选出想留下的内容。

A customizable reading and revision workspace for ChatGPT. Collect excerpts, compare drafts sentence by sentence and share layouts without sharing your text. The current interface is in Simplified Chinese.

**[下载 Chrome 扩展](https://github.com/HIT-xsw/seaglass/releases/download/v1.0.0/Seaglass-Chrome-1.0.0.zip)**　·　[离线单文件](https://github.com/HIT-xsw/seaglass/releases/download/v1.0.0/Seaglass.html)　·　[完整发行包](https://github.com/HIT-xsw/seaglass/releases/download/v1.0.0/Seaglass-1.0.0.zip)　·　[更新说明](https://github.com/HIT-xsw/seaglass/releases/tag/v1.0.0)

![汐页的海风主题，左边放入阅读材料，右边整理摘录与追问](docs/screenshots/workspace.png)

## 用一分钟试试

下载 `Seaglass.html`，在本机用浏览器打开，点 **试用夜拍示例**。切到「逐句定稿」，新版邀请写着「傍晚在码头见」，原稿中的时间与地点被省略了。选回第二行原句，保留新版开头和结尾，检查右侧终稿，再切回阅读。刚才的摘录仍在。

![月夜主题中的两版夜拍邀请，醒目标出漏掉的 17:00 和老码头](docs/screenshots/review.png)

## 安装到 Chrome

1. 下载并解压 [Seaglass-Chrome-1.0.0.zip](https://github.com/HIT-xsw/seaglass/releases/download/v1.0.0/Seaglass-Chrome-1.0.0.zip)，把文件夹放在固定位置。
2. 地址栏打开 `chrome://extensions`，开启开发者模式，点击「加载已解压的扩展程序」。
3. 选择解压后含有 `manifest.json` 的 **ChatGPT** 文件夹。
4. 进入 [ChatGPT](https://chatgpt.com/)，点扩展图标打开侧栏。默认只在当前标签启动，需要常驻时再到「使用与隐私」里授权。

> v1.0.0 已在 Chrome for Testing 中使用本地模拟对话验证。访问未登录实站时收到 HTTP 403，登录后页面的兼容性仍待确认。若站点结构变化，可随时切换到独立页面继续使用。

## 把工作空间调成自己的样子

| 场景 | 适合的工作 | 默认排版 |
| --- | --- | --- |
| 海岸手记 | 整理长回答，准备追问 | 阅读路径、右侧摘录与问题框 |
| 晚霞写作 | 对照邀请函、文章和邮件 | 宽版双栏、终稿预览 |
| 灯下校稿 | 核对日期、数量和关键措辞 | 深色紧凑排版，优先显示保留词 |
| 山雾长读 | 慢读长文，随手摘录 | 大字、宽行距、左侧工具 |

切换场景时可以保留当前主题。点「自定义」调整正文与代码字体、强调色、背景、行距、侧栏位置和工具顺序。也可以用自己的本地图片临时替换海岸插画。配置支持导入预览、保存副本和撤销。

<details>
<summary>展开查看场景、侧栏和摘录界面</summary>

![四套场景预设](docs/screenshots/themes.png)

![扩展在本地模拟聊天页面的侧栏](docs/screenshots/sidebar.png)

![摘录并组合追问](docs/screenshots/reading.png)

</details>

- **阅读**　手动粘贴或拖入选中文字。用段落旁的加号摘录，拖动排序，复制组合问题后自行发送。网页标记可以逐级返回，原文变化时可能失效。
- **定稿**　放入 A、B 两版文字，选择原句、改句、保留两句或略过。对齐不准时可手动调整。数字、单位、否定词和保留词变化只作提醒，仍需人工核对。
- **快捷键**　默认用 `Alt+M` 切换阅读与定稿，`Alt+J` 回到上一处。文字输入框内不触发。

## 桌面接入

[完整发行包](https://github.com/HIT-xsw/seaglass/releases/download/v1.0.0/Seaglass-1.0.0.zip) 包含 WorkBuddy、Antigravity 和 Codex 的接入文件、源码、操作说明和测试报告。解压后打开 `开始使用.html`。桌面 MCP 服务需要 Node.js 20 以上版本，推荐 22 或 24。扩展和独立页面均可直接运行。

| MCP 工具 | 用途 |
| --- | --- |
| `open_workspace` | 打开独立工作空间。宿主没有内嵌界面时可用 `external=true` 生成仅本机可用的一次性链接 |
| `review_drafts` | 检查两版文字中的时间、数字、单位、否定词及指定短语 |
| `compose_question` | 按指定顺序组合摘录和追问，返回待发送草稿 |

三个接入包均已通过 stdio 协议测试。Codex CLI 另做了隔离安装测试。三端图形界面尚未逐一验收。

## 数据与开发

正文、草稿和网页位置只在当前工作区临时保留，**切换聊天、刷新或关闭前请保存**。场景文件不包含正文、本地图片、账号或聊天地址。桌面宿主可能按照自身规则保留工具输入。

```sh
npm ci
npx playwright install chromium --no-shell
npm run qa
```

[构建和源码说明](docs/development.md) · [隐私与数据](docs/privacy.md) · [测试范围与局限](docs/verification.md) · [第三方许可](THIRD_PARTY_NOTICES.txt)

汐页是独立开发的项目。仓库公开供查看，目前尚未为项目自身代码指定开源许可证。
