# CSES 算法课刷题路线

一个按算法课程章节和优先级整理的 CSES 交互式题单，包含 50 道精选题目的中文摘要、证明路线、复杂度、易错点和 C++17 实现骨架。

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
