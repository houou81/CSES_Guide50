# CSES 算法课刷题路线

经典题库保留 50 道 CSES 精选题。打开「个性化题库」（网址末尾加 `#course`）可进入 12 周、48 学时的算法设计与分析题单，默认包含 18 道 CSES 题和 17 项原创练习，覆盖证明、推导、实验和期中自测。

按教学周或章节查看任务。点击「编辑题单」可按章增删题目，也可恢复推荐题单。更改只保存在当前浏览器和站点，两个题库中相同 CSES 题目的完成状态共用，移除题目不会删除进度。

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
node --experimental-strip-types --test tests/course.test.mjs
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
