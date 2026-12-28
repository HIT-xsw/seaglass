# 汐页 · Seaglass 1.0

为 ChatGPT 网页设计的个性化阅读和改稿空间。另有离线单文件和三个桌面接入包。代码使用 TypeScript、React、esbuild 和 MCP SDK。无需提供模型 API Key。

## 本地构建

推荐 Node.js 22 或 24。进入包含 package.json 的目录执行下列命令。

```sh
npm ci
npx playwright install chromium --no-shell
npm run qa
```

- npm run check 检查全部前端、扩展和 MCP 服务的类型。
- npm run build 生成 dist/ChatGPT、dist/Seaglass.html、dist/Desktop 与单元测试需要的 .test/core.mjs。
- npm test 在构建后运行核心规则和三个 stdio 接入包测试。
- npm run e2e 在构建后使用全新 Chrome for Testing 临时配置。第一组安装实际扩展，将 chatgpt.com 的所有页面请求替换成本地夹具。第二组经 file URL 打开独立版，并检查 MCP App 沙箱和本机链接。截图在 .test/screens。
- 可选的 node tests/live.mjs 只访问未登录的 ChatGPT 首页，检查工作区与输入区，不发消息。网站拒绝自动化访问时会失败，不属于离线验收。

## 主要目录

| 文件 | 职责 |
| --- | --- |
| src/core.ts | 预设、配置白名单、个人锁定、文本配对和差异提醒 |
| src/background.ts、src/content.ts | 当前标签授权、侧栏、网页排版、定位及路由隔离 |
| src/runtime.ts、src/useDesk.ts | 页面通信、设置保存、预览、恢复和临时工作状态 |
| src/App.tsx、Scenery.tsx、styles.css | 工作区、原创矢量插画和主题 |
| src/reading.tsx、writing.tsx | 摘录、追问和逐句定稿 |
| src/settings.tsx、dialogs.tsx | 预设、导入导出、授权与个性化 |
| src/server.mts | stdio MCP、MCP App 资源与本机一次性入口 |
| scripts/desktop.mjs、config.cjs | 三端清单、技能与本机配置样例 |

## 数据与能力边界

扩展默认由用户点击图标按标签启动，只为 https://chatgpt.com/* 提供可选常驻权限。聊天材料由用户粘贴或拖入，不调用 ChatGPT 私有接口，不自动发送。样式、站点标记和绑定依赖网页结构，无法识别时可手动使用独立工作区。没有账号范围或稳定聊天标识时不创建长期绑定。关闭、刷新、路径或账号变化会清空本页材料。导入只接收限定字段，用户的文字和本地图片不进入配置。

桌面接入返回三个 MCP 工具。宿主把用户指定的内容作为工具参数传给服务，宿主自身可能将它留在会话记录中。独立入口只监听 127.0.0.1，单次取用，最多保留 8 份待取材料，10 分钟过期，关闭服务时清除。不要转发链接。

本项目独立实现。发行文件夹内的 THIRD_PARTY_NOTICES.txt 列出捆绑依赖的许可。作者尚未为项目代码指定对外开源许可。

