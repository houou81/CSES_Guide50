# CSES 算法课刷题路线

经典题库保留 50 道 CSES 精选题。打开「个性化题库」（网址末尾加 `#course`）可进入 12 周、48 学时的算法设计与分析题单，默认包含 18 道 CSES 题和 17 项原创练习，覆盖证明、推导、实验和期中自测。

按教学周或章节查看任务。点击「编辑题单」可按章增删题目，也可恢复推荐题单。更改只保存在当前浏览器和站点，两个题库中相同 CSES 题目的完成状态共用，移除题目不会删除进度。

## 从教学大纲生成题单

在「个性化题库」选择「从大纲生成 / 导入 JSON」。本地匹配、外部 AI 和浏览器直连共用同一套题号校验与预览，确认保存才会替换「我的题单」。原课程和进度独立保留。需要多份自建题单时，先切到要备份的题单并导出 JSON。

- 本地匹配：粘贴中英文内容，或选择 UTF-8 的 TXT、MD、TSV 文件，每行一章。也支持「章节 | 主题 | 周次 | 学时 | 教学方式」表格。图片和 PDF 请先转成文字。此模式不会向 AI 发送大纲。
- 外部 AI：复制含大纲与题目目录的提示词交给外部 AI，再粘贴结果或导入 JSON。已有 JSON 可以跳过大纲输入。
- 自带 API Key：输入支持浏览器跨域访问的 HTTPS Chat Completions 完整地址、模型和临时限额密钥。确认后浏览器直接向该服务商发送密钥、大纲和题目目录，费用由使用者承担。本站不保存密钥，也不提供 API 代理。只使用信任的服务商，发送前去除隐私信息。

题单格式示例（正数为站内收录的 CSES 题号，负数为本站原创题号；题号不可重复，未匹配的章节可用空数组）：

```json
{
  "version": 1,
  "title": "算法课",
  "chapters": [
    { "name": "贪心", "weeks": [1, 2], "hours": 4, "ids": [1629, 1090] },
    { "name": "分治", "ids": [2165, -301] }
  ]
}
```

## 功能

- 按优先级、CSES 合集、课程章节和完成状态筛选
- 搜索题名与章节
- 一键打开 CSES 官方题目和提交页面
- 在侧边面板中阅读完整中文题解
- 使用浏览器 `localStorage` 保存本机刷题进度
- 响应式布局、深色模式和减少动态效果支持

## 本地运行

```bash
pnpm install
pnpm run dev
```

构建和测试：

```bash
pnpm run build
node --test tests/rendered-html.test.mjs
node --experimental-strip-types --test tests/course.test.mjs tests/syllabus.test.mjs tests/direct.test.mjs
```

## GitHub Pages

项目保留 `vinext` 的 Worker 构建，同时提供独立的静态导出命令：

```bash
pnpm run build:pages
```

静态文件会生成到 `out/`。推送到 `main` 后，GitHub Actions 会自动构建并发布到：

```text
https://houou81.github.io/CSES_Guide50/
```

题意采用原创中文摘要，完整题目、样例和提交结果以 CSES 官方页面为准。

## 资料

- [课程信息](docs/课程信息.md)
- [算法设计与分析：教材大纲](docs/算法设计与分析：教材大纲.md)
- [最推荐的题库](docs/最推荐的题库.md)
