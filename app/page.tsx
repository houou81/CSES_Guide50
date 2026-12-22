"use client";

import { useEffect, useMemo, useState } from "react";
import { categoryAdvice, problems, type Problem, type Priority } from "./problems";
import { CourseBank } from "./course-bank";

const STORAGE_KEY = "cses-course-roadmap-completed-v1";
const priorityOrder: Record<Priority, number> = { S: 0, A: 1, B: 2 };
const priorityLabels: Record<Priority, string> = {
  S: "S 必刷",
  A: "A 重点",
  B: "B 热身",
};
const categoryOrder = [
  "Sorting and Searching",
  "Dynamic Programming",
  "Graph Algorithms",
  "Advanced Techniques",
  "Tree Algorithms",
  "Advanced Graph Problems",
  "Introductory Problems",
];

function ojUrl(id: number) {
  return `https://cses.fi/problemset/task/${id}/`;
}

export default function Home() {
  const [completed, setCompleted] = useState<Set<number>>(new Set());
  const [course, setCourse] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [promptOnly, setPromptOnly] = useState(false);
  const [selected, setSelected] = useState<Problem | null>(null);
  const [priority, setPriority] = useState("全部优先级");
  const [category, setCategory] = useState("全部合集");
  const [chapter, setChapter] = useState("全部章节");
  const [status, setStatus] = useState("全部状态");
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const syncBank = () => {
      setCourse(window.location.hash === "#course");
      setSelected(null);
      if (["#course", "#top"].includes(window.location.hash)) {
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    };
    syncBank();
    window.addEventListener("hashchange", syncBank);
    return () => window.removeEventListener("hashchange", syncBank);
  }, []);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
      if (Array.isArray(saved)) {
        setCompleted(new Set(saved.filter((id) => Number.isInteger(id))));
      }
    } catch {
      setStorageError(true);
    }
  }, []);

  useEffect(() => {
    if (!selected) return;
    document.body.classList.add("modal-open");
    return () => {
      document.body.classList.remove("modal-open");
    };
  }, [selected]);

  const categories = useMemo(
    () => categoryOrder.filter((name) => problems.some((p) => p.category === name)),
    [],
  );
  const chapters = useMemo(
    () => [...new Set(problems.flatMap((p) => p.chapters))].sort((a, b) => {
      const an = Number(a.match(/\d+/)?.[0] ?? 0);
      const bn = Number(b.match(/\d+/)?.[0] ?? 0);
      return an - bn;
    }),
    [],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return problems
      .filter((p) => priority === "全部优先级" || p.priority === priority)
      .filter((p) => category === "全部合集" || p.category === category)
      .filter((p) => chapter === "全部章节" || p.chapters.includes(chapter))
      .filter((p) => {
        if (status === "已刷") return completed.has(p.id);
        if (status === "未刷") return !completed.has(p.id);
        return true;
      })
      .filter((p) => {
        if (!needle) return true;
        return [p.title, p.summary, p.category, ...p.chapters]
          .join(" ")
          .toLowerCase()
          .includes(needle);
      })
      .sort((a, b) => {
        if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
          return priorityOrder[a.priority] - priorityOrder[b.priority];
        }
        return a.id - b.id;
      });
  }, [priority, category, chapter, status, query, completed]);

  const grouped = useMemo(() => {
    return categories
      .map((name) => ({ name, items: filtered.filter((p) => p.category === name) }))
      .filter((group) => group.items.length > 0);
  }, [categories, filtered]);

  const clearFilters = () => {
    setPriority("全部优先级");
    setCategory("全部合集");
    setChapter("全部章节");
    setStatus("全部状态");
    setQuery("");
  };

  const toggleCompleted = (id: number) => {
    const next = new Set(completed);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setCompleted(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
    } catch {
      setStorageError(true);
    }
  };

  const classicDone = problems.filter(p => completed.has(p.id)).length;
  function openTask(problem: Problem, prompt = false) {
    setPromptOnly(prompt);
    setCopied(false);
    setSelected(problem);
  }

  const copyCode = async () => {
    if (!selected) return;
    await navigator.clipboard.writeText(selected.solution.code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  return (
    <main id={course ? "course" : "top"}>
      <header className="site-header">
        <a className="wordmark" href={course ? "#course" : "#top"} aria-label="返回页面顶部">
          <span className="wordmark-mark">C</span>
          <span>CSES 课程路线</span>
        </a>
        <nav className="bank-nav" aria-label="切换题库">
          <a href="#top" aria-current={!course ? "page" : undefined}>经典题库</a>
          <a href="#course" aria-current={course ? "page" : undefined}>个性化题库</a>
        </nav>
      </header>
      {storageError && <p role="alert">浏览器存储不可用，刷题记录可能无法保存。</p>}
      {course ? (
        <CourseBank completed={completed} onToggle={toggleCompleted} onOpen={openTask} />
      ) : <>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">算法课配套刷题工具</p>
          <h1>50 道题，把算法范式练成判断力</h1>
          <p className="hero-lede">
            按课程优先级整理 CSES。每题都有原创中文摘要、证明路线、复杂度、易错点和实现骨架。
          </p>
          <a className="hero-cta" href="#problem-list">开始筛选题目</a>
        </div>
        <div className="hero-stats" aria-label="题单摘要">
          <div className="stat-feature">
            <span className="stat-number">{classicDone} / {problems.length}</span>
            <span className="stat-label">已完成题目</span>
          </div>
          <div>
            <span className="stat-number">{categories.length}</span>
            <span className="stat-label">CSES 合集</span>
          </div>
          <div>
            <span className="stat-number">{chapters.length}</span>
            <span className="stat-label">课程章节</span>
          </div>
          <div className="storage-note">
            勾选结果保存在当前浏览器中，关闭页面后仍会保留。
          </div>
        </div>
      </section>

      <section className="workspace" id="problem-list">
        <aside className="filter-panel" aria-label="题目筛选">
          <div className="filter-heading">
            <h2>筛选路线</h2>
            <button type="button" onClick={clearFilters}>清空</button>
          </div>

          <label className="search-field">
            <span>搜索题目</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="输入英文题名或章节"
            />
          </label>

          <FilterSelect label="优先级" value={priority} onChange={setPriority}>
            <option>全部优先级</option>
            <option value="S">S 必刷</option>
            <option value="A">A 重点</option>
            <option value="B">B 热身</option>
          </FilterSelect>

          <FilterSelect label="CSES 合集" value={category} onChange={setCategory}>
            <option>全部合集</option>
            {categories.map((item) => <option key={item}>{item}</option>)}
          </FilterSelect>

          <FilterSelect label="对应章节" value={chapter} onChange={setChapter}>
            <option>全部章节</option>
            {chapters.map((item) => <option key={item}>{item}</option>)}
          </FilterSelect>

          <FilterSelect label="完成状态" value={status} onChange={setStatus}>
            <option>全部状态</option>
            <option>未刷</option>
            <option>已刷</option>
          </FilterSelect>

          <div className="filter-summary">
            <strong>{filtered.length}</strong>
            <span>道题符合当前条件</span>
          </div>

          <p className="copyright-note">
            页面提供原创中文摘要。完整原题、样例和提交测试以 CSES 官方页面为准。
          </p>
        </aside>

        <div className="problem-area">
          {grouped.length === 0 ? (
            <div className="empty-state">
              <span>没有匹配的题目</span>
              <p>尝试清空筛选条件或换一个关键词。</p>
              <button type="button" onClick={clearFilters}>显示全部题目</button>
            </div>
          ) : grouped.map((group) => (
            <section className="problem-group" key={group.name}>
              <div className="group-heading">
                <h2>{group.name}</h2>
                <span>{group.items.length} 题</span>
                <p>{categoryAdvice[group.name]}</p>
              </div>
              <div className="problem-grid">
                {group.items.map((problem) => (
                  <ProblemCard
                    key={problem.id}
                    problem={problem}
                    done={completed.has(problem.id)}
                    onToggle={() => toggleCompleted(problem.id)}
                    onSolution={() => openTask(problem)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      </section>

      </>}
      <footer>
        <p>题单服务于算法课程复习。建议先写证明，再看题解。</p>
        <a href="https://cses.fi/problemset/list/" target="_blank" rel="noreferrer">
          查看 CSES 完整题库
        </a>
      </footer>

      {selected && (
          <dialog
            ref={dialog => { if (dialog && !dialog.open) dialog.showModal(); }}
            className="solution-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="solution-title"
            onCancel={() => setSelected(null)}
            onMouseDown={(event) => {
              event.stopPropagation();
              if (event.target === event.currentTarget) setSelected(null);
            }}
          >
            <div className="modal-topbar">
              <div>
                <span className={`priority priority-${selected.priority.toLowerCase()}`}>
                  {priorityLabels[selected.priority]}
                </span>
                <h2 id="solution-title">{selected.title}</h2>
              </div>
              <button className="modal-close" type="button" onClick={() => setSelected(null)} aria-label="关闭题解">
                ×
              </button>
            </div>

            <div className="solution-content" key={String(promptOnly)}>
              {selected.id < 0 && <section>
                <h3>{selected.category} · 作答要求</h3>
                <p>{selected.summary}</p>
                <p>提交内容：{selected.scale}</p>
              </section>}
              {promptOnly ? <section className="solution-intro">
                <h3>解题提示</h3>
                <p>{selected.recommendation}</p>
              </section> : <>
              <section className="solution-intro">
                <h3>先看结论</h3>
                <p>{selected.solution.idea}</p>
              </section>

              <section>
                <h3>一步一步做</h3>
                <ol>
                  {selected.solution.steps.map((step) => <li key={step}>{step}</li>)}
                </ol>
              </section>

              <section>
                <h3>为什么一定正确</h3>
                <p>{selected.solution.proof}</p>
              </section>

              <div className="solution-pair">
                <section>
                  <h3>{selected.category === "模拟卷" ? "复杂度核对" : "复杂度"}</h3>
                  <p>{selected.solution.complexity}</p>
                </section>
                <section>
                  <h3>最容易错的地方</h3>
                  <ul>
                    {selected.solution.pitfalls.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                </section>
              </div>

              {selected.solution.code && <section className="code-section">
                <div className="code-heading">
                  <div>
                    <h3>C++17 实现骨架</h3>
                    <p>保留了核心逻辑，请按题面输入格式放入 solve 函数。</p>
                  </div>
                  <button type="button" onClick={copyCode}>{copied ? "已复制" : "复制代码"}</button>
                </div>
                <pre><code>{selected.solution.code}</code></pre>
              </section>}
              </>}
            </div>

            <div className="modal-actions">
              {selected.id > 0 ? <a href={ojUrl(selected.id)} target="_blank" rel="noreferrer">
                前往 CSES 提交
              </a> : <button type="button" className="course-primary" onClick={() => setPromptOnly(!promptOnly)}>
                {promptOnly ? "查看完整题解" : "收起题解"}
              </button>}
              <label className={`done-control ${completed.has(selected.id) ? "is-done" : ""}`}>
                <input
                  type="checkbox"
                  checked={completed.has(selected.id)}
                  onChange={() => toggleCompleted(selected.id)}
                />
                <span>{completed.has(selected.id) ? "已刷完" : "标记已刷"}</span>
              </label>
            </div>
          </dialog>
      )}
    </main>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="filter-field">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {children}
      </select>
    </label>
  );
}

function ProblemCard({
  problem,
  done,
  onToggle,
  onSolution,
}: {
  problem: Problem;
  done: boolean;
  onToggle: () => void;
  onSolution: () => void;
}) {
  return (
    <article className={`problem-card ${done ? "problem-done" : ""}`}>
      <div className="card-topline">
        <span className={`priority priority-${problem.priority.toLowerCase()}`}>
          {priorityLabels[problem.priority]}
        </span>
        <span className="task-id">CSES {problem.id}</span>
      </div>
      <h3>{problem.title}</h3>
      <p className="problem-summary">{problem.summary}</p>
      <dl>
        <div>
          <dt>规模提示</dt>
          <dd>{problem.scale}</dd>
        </div>
        <div>
          <dt>刷题建议</dt>
          <dd>{problem.recommendation}</dd>
        </div>
      </dl>
      <div className="chapter-list">
        {problem.chapters.map((item) => <span key={item}>{item}</span>)}
      </div>
      <div className="card-actions">
        <a href={ojUrl(problem.id)} target="_blank" rel="noreferrer">
          前往 CSES
        </a>
        <button type="button" onClick={onSolution}>查看完整题解</button>
        <label className={`done-control ${done ? "is-done" : ""}`}>
          <input type="checkbox" checked={done} onChange={onToggle} />
          <span>{done ? "已刷完" : "标记已刷"}</span>
        </label>
      </div>
    </article>
  );
}
