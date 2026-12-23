import { useCallback, useEffect, useState } from "react";
import { libraryKey, readLibrary, updateLibrary, type Library, type PlanAction } from "./course-storage";
import { inWeek, recommended, restorePlan, units as original } from "./course";
import { Generator } from "./generator";
import { validatePlan, type Syllabus } from "./syllabus";
import { exercises } from "./exercises";
import { problems, type Problem } from "./problems";

const planKey = "cses-course-plan-v1";
const catalog = new Map([...problems, ...exercises].map(p => [p.id, p]));
const validate = (value: unknown) => validatePlan(value, catalog);
const labels = { S: "S 必刷", A: "A 重点", B: "B 热身" };
const courseAdvice: Record<number, string> = {
  1694: "手算一次增广，标出新出现的反向边，再把残量网络复用到割、匹配和路径题。",
  1684: "把每条二元子句画成两条蕴含边，说明为什么这类可满足性问题属于 P。",
  1690: "先写路径存在性的布尔状态，再改为计数并取模。注意计数模值为 0 不能证明路径不存在。",
  1140: "用一个高收益长项目和两个低收益短项目，构造最早结束贪心的反例。",
};
const weekRange = ([start, end]: number[]) => start === end ? start : start + "–" + end;

type Props = {
  completed: Set<number>;
  onToggle: (id: number) => void;
  onOpen: (problem: Problem, prompt?: boolean) => void;
};

export function CourseBank({ completed, onToggle, onOpen }: Props) {
  const [baseline, setBaseline] = useState(recommended);
  const [{plans,active}, setLibrary] = useState<Library>({plans:[],active:""});
  const [rename, setRename] = useState<string | null>(null);
  const [building, setBuilding] = useState(false);
  const current = plans.find(row => row.id === active)?.plan;
  const duplicate = plans.some(row => row.id !== active && row.plan.title === rename?.trim());
  const units = current?.chapters ?? original;
  const plan = current ? units.map(u => u.ids) : baseline;
  const title = current?.title ?? "算法设计与分析";
  const weeks = Math.max(...units.map(u => u.weeks[1]));
  const hours = units.reduce((sum,u) => sum + u.hours, 0);
  const [editing, setEditing] = useState(false);
  const [week, setWeek] = useState(0);
  const [chapter, setChapter] = useState(-1);
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      setBaseline(restorePlan(JSON.parse(localStorage.getItem(planKey) ?? "null"), catalog));
      setLibrary(readLibrary(localStorage, validate));
    } catch {
      setError("无法读取本地题单，请检查浏览器存储权限。");
    }
  }, []);

  function apply(action: PlanAction) {
    try {
      setLibrary(updateLibrary(localStorage,validate,action));
      setError("");
      setRename(null);
      if (action.type !== "edit" && action.type !== "rename") {
        setEditing(false);
        clear();
      }
      return true;
    } catch {
      setError("题单未保存。请检查浏览器存储空间和权限后重试。");
      return false;
    }
  }

  function snapshot(): Syllabus {
    return {version:1, title, chapters:units.map((u,i) => ({...u,ids:plan[i]}))};
  }

  function download() {
    const file = new Blob([JSON.stringify(snapshot(),null,2)], {type:"application/json"});
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "cses-course.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  function save(next: number[][]) {
    if (current) {
      apply({type:"edit",id:active,rows:next});
      return;
    }
    setBaseline(next);
    try {
      localStorage.setItem(planKey, JSON.stringify(next));
      setError("");
    } catch {
      setError("无法保存原课程，请导出 JSON 备份。");
    }
  }

  function replace(index: number, ids: number[]) {
    save(plan.map((row, i) => i === index ? ids : row));
  }

  const clear = useCallback(() => {
    setWeek(0);
    setChapter(-1);
    setStatus("");
    setPriority("");
    setQuery("");
  }, []);

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key !== libraryKey && event.key !== null) return;
      try {
        const next = readLibrary(localStorage,validate);
        // Different tabs may be working on different plans.
        const removed = active && !next.plans.some(row => row.id === active);
        setLibrary({plans:next.plans,active:removed ? "" : active});
        if (removed) {
          setEditing(false);
          setRename(null);
          clear();
        }
      } catch {
        setError("无法同步本地题单。");
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [active,clear]);

  function removeCurrent() {
    if (current && window.confirm("确定删除题单「" + current.title + "」吗？\n此操作无法撤销。其他题单和所有已刷记录都会保留。")) {
      apply({type:"delete",id:active});
    }
  }

  const ids = plan.flat();
  const count = (row: number[]) => row.filter(id => completed.has(id)).length;
  const done = count(ids);
  const ojCount = ids.filter(id => id > 0).length;
  const needle = query.trim().toLowerCase();
  const groups = units.map((unit, index) => {
    const label = "第 " + (index + 1) + " 章 " + unit.name;
    const tasks = plan[index].map(id => catalog.get(id)!).filter(p =>
      editing || (
        (!priority || p.priority === priority) &&
        (!status || completed.has(p.id) === (status === "done")) &&
        [label, p.title, p.category, p.summary, p.id > 0 ? p.id : ""].join(" ").toLowerCase().includes(needle)
      )
    );
    return { unit, index, label, tasks };
  }).filter(({ unit, index, tasks }) =>
    (chapter === -1 || index === chapter) && inWeek(unit, week) &&
    (editing || tasks.length > 0 || (current && !plan[index].length && !needle && !priority && !status))
  );

  return (
    <section className="course">
      <div className="course-head">
        <div>
          <p className="eyebrow">个性化题库 · {units.length} 章{weeks > 0 && " / " + weeks + " 周"}{hours > 0 && " / " + hours + " 学时"}</p>
          <h1>{title}</h1>
          <p>{ojCount} 道 CSES 编程题，{ids.length - ojCount} 项课程练习。题单保存在本机，同一站点的经典题库和个性化题库按题号同步勾选与取消。</p>
        </div>
        <div className="course-progress">
          <div aria-live="polite"><strong>{done} / {ids.length}</strong> 已完成</div>
          <progress value={done} max={ids.length || 1} aria-label="课程总进度" />
          <button className="course-primary" type="button" aria-pressed={editing} disabled={building}
            onClick={() => { clear(); setEditing(!editing); }}>
            {editing ? "完成编辑" : "编辑题单"}
          </button>
        </div>
      </div>
      <div className="builder-line bank-tools">
        {!building && <select aria-label="当前题单" value={active}
          onChange={e => apply({type:"select",id:e.target.value})}>
          <option value="">原课程 · 算法设计与分析</option>
          {plans.length > 0 && <optgroup label={"我的题单 · " + plans.length + " 份"}>
            {plans.map(({id,plan}) => <option key={id} value={id}>{plan.title}</option>)}
          </optgroup>}
        </select>}
        {current && !building && <button type="button" aria-expanded={rename !== null}
          onClick={() => setRename(rename === null ? current.title : null)}>重命名</button>}
        {!building && <button className="course-primary" type="button"
          onClick={() => {setEditing(false);setRename(null);setBuilding(true);}}>从大纲生成 / 导入 JSON</button>}
        <button type="button" onClick={download}>导出当前题单 JSON</button>
        {current && !building && <button type="button" className="delete-plan" onClick={removeCurrent}>
          删除当前题单
        </button>}
      </div>
      {current && rename !== null && <form className="builder-line rename-plan" onSubmit={e => {
        e.preventDefault();
        if (rename.trim() && !duplicate) apply({type:"rename",id:active,title:rename});
      }}>
        <label htmlFor="plan-name">题单名称</label>
        <input id="plan-name" autoFocus required maxLength={80} value={rename}
          onChange={e => setRename(e.target.value)}
          onKeyDown={e => {if (e.key === "Escape") setRename(null);}} />
        <button type="submit" className="course-primary" disabled={!rename.trim() || duplicate}>保存名称</button>
        <button type="button" onClick={() => setRename(null)}>取消</button>
        {duplicate && <span role="alert">已有同名题单，请换一个名称。</span>}
      </form>}
      {error && <p role="alert">{error}</p>}
      {building ? <Generator catalog={catalog} onClose={() => setBuilding(false)}
        onApply={value => {
          if (!apply({type:"add",plan:value})) return;
          setBuilding(false);
          window.scrollTo(0,0);
        }} /> :
      <div className="course-body">
        <nav className="syllabus" aria-label="课程章节">
          <button type="button" aria-pressed={chapter < 0} onClick={clear}>全部章节 <span>{done}/{ids.length}</span></button>
          {units.map((unit, i) => (
            <button type="button" key={unit.name} aria-pressed={chapter === i}
              onClick={() => { clear(); setChapter(i); }}>
              <span>{String(i + 1).padStart(2, "0")}</span>{unit.name}
              <span>{count(plan[i])}/{plan[i].length}</span>
            </button>
          ))}
        </nav>
        <div className="course-list">
          {editing ? <div className="course-edit">
            <p>可按章添加或移除题目。改动自动保存，移除题目不会清除进度。</p>
            {!current && <button type="button" onClick={() => {
              if (window.confirm("恢复全部章节的推荐题目？已刷记录会保留。")) {
                save(recommended);
                clear();
              }
            }}>恢复推荐题单</button>}
          </div> : <div className="course-filters">
            <input type="search" value={query} onChange={e => setQuery(e.target.value)}
              placeholder="搜索题名、题号或主题" aria-label="搜索课程题目" />
            {weeks > 0 && <select value={week} aria-label="教学周" onChange={e => { setWeek(Number(e.target.value)); setChapter(-1); }}>
              <option value="0">全部周次</option>
              {Array.from({ length: weeks }, (_, i) => <option key={i} value={i+1}>第 {i+1} 周</option>)}
            </select>}
            <select value={priority} aria-label="优先级" onChange={e => setPriority(e.target.value)}>
              <option value="">全部优先级</option>
              {Object.entries(labels).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
            </select>
            <select value={status} aria-label="完成状态" onChange={e => setStatus(e.target.value)}>
              <option value="">全部状态</option>
              <option value="todo">未刷</option>
              <option value="done">已刷</option>
            </select>
            <button type="button" onClick={clear}>重置筛选</button>
          </div>}
          {groups.length === 0 && <div className="empty-state">
            <p>{ids.length ? "当前条件下没有题目" : "题单为空，请编辑题单添加练习。"}</p>
            {ids.length > 0 && <button type="button" onClick={clear}>显示全部题目</button>}
          </div>}
          {groups.map(({ unit, label, index, tasks }) => (
            <section className="unit" key={label}>
              <div className="unit-head">
                <h2>{label}</h2>
                <span>{[unit.weeks[0] && "第 " + weekRange(unit.weeks) + " 周", unit.hours && unit.hours + " 学时",unit.mode].filter(Boolean).join(" · ")}</span>
                {unit.goal && <p>{unit.goal}</p>}
                {!tasks.length && <p>本章待补题，可在「编辑题单」中添加。</p>}
              </div>
              {tasks.map(p => {
                const checked = completed.has(p.id);
                return <article key={p.id} className={"course-row" + (checked ? " checked" : "")}>
                  <div>
                    <div className="row-info">
                      <span className={"priority priority-" + p.priority.toLowerCase()}>{labels[p.priority]}</span>
                      {p.id > 0 ? "CSES " + p.id + " · " + p.category : "课程原创 · " + p.category}
                    </div>
                    <h3>{p.title}</h3>
                    <p>{p.summary}</p>
                    <p className="row-advice">{courseAdvice[p.id] ?? p.recommendation}</p>
                  </div>
                  {editing ? <button className="remove" type="button" aria-label={"移除 " + p.title}
                    onClick={() => replace(index, plan[index].filter(id => id !== p.id))}>移除</button>
                    : <div className="row-actions">
                      {p.id > 0 ? <a className="course-primary" href={"https://cses.fi/problemset/task/" + p.id + "/"} target="_blank" rel="noreferrer">前往 CSES</a>
                        : <button type="button" className="course-primary" onClick={() => onOpen(p, true)}>查看任务</button>}
                      <button type="button" onClick={() => onOpen(p)}>查看完整题解</button>
                      <label className={"done-control" + (checked ? " is-done" : "")}>
                        <input type="checkbox" aria-label={"标记已刷 " + p.title} checked={checked} onChange={() => onToggle(p.id)} />
                        {checked ? "已刷完" : "标记已刷"}
                      </label>
                    </div>}
                </article>;
              })}
              {editing && <div className="add-task">
                <select value="" aria-label={label + " 添加题目"} onChange={e => {
                  if (e.target.value) replace(index, [...plan[index], Number(e.target.value)]);
                }}>
                  <option value="" disabled>选择题目加入本章</option>
                  {[...catalog.values()].filter(p => !ids.includes(p.id) && (current || p.id > 0 || unit.ids.includes(p.id)))
                    .map(p => <option key={p.id} value={p.id}>{p.id > 0 ? p.id : p.category} · {p.title}</option>)}
                </select>
              </div>}
            </section>
          ))}
        </div>
      </div>}
    </section>
  );
}
