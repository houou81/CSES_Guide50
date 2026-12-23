import { useEffect, useRef, useState } from "react";
import { endpointFor, requestPlan } from "./direct";
import { localPlan, makePrompt, maxText, parsePlan, validatePlan, type Syllabus } from "./syllabus";
import type { Problem } from "./problems";

type Props = {
  catalog: Map<number, Problem>;
  onApply: (value: Syllabus) => void;
  onClose: () => void;
};

const modes = ["本地匹配", "外部 AI / JSON", "自带 API Key"];
const example = "课程名称：算法设计入门\n第 1 周 复杂度分析\n第 2–3 周 贪心算法\n第 4 周 分治\n第 5–6 周 动态规划\n第 7 周 网络流";
export function Generator({catalog, onApply, onClose}: Props) {
  const [mode, setMode] = useState(0);
  const [input, setInput] = useState("");
  const [json, setJson] = useState("");
  const [draft, setDraft] = useState<Syllabus>();
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const ids = draft?.chapters.flatMap(row => row.ids) ?? [];
  const prompt = makePrompt(input, catalog);

  function attempt(action: () => void) {
    setMessage("");
    try { action(); } catch (error) {
      setMessage(error instanceof Error ? error.message : "题单格式有误。");
    }
  }

  async function read(file: File, isJson: boolean) {
    try {
      if (file.size > 512000) throw Error();
      const text = await file.text();
      if (text.includes("\0") || text.includes("�") || text.length > (isJson ? 128000 : maxText)) throw Error();
      if (isJson) setJson(text);
      else setInput(text);
      setMessage("");
      setCopied(false);
    } catch {
      setMessage("请使用 UTF-8 文本文件，大纲最多 32000 字，JSON 最多 128000 字。");
    }
  }

  function uploader(isJson: boolean) {
    return <label className="file-action">{isJson ? "导入 JSON" : "上传大纲"}
      <input type="file" accept={isJson ? ".json" : ".txt,.md,.tsv"} onChange={e => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (file) void read(file, isJson);
      }} />
    </label>;
  }

  function changeRow(index: number, patch: Partial<Syllabus["chapters"][number]>) {
    if (!draft) return;
    setDraft({...draft, chapters: draft.chapters.map((row,i) => index === i ? {...row,...patch} : row)});
    setMessage("");
  }

  return <section className="generator" aria-label="从大纲生成题单">
      <div className="builder-line">
      <h2>{draft ? "预览与调整" : "从教学大纲生成题单"}</h2>
      <button type="button" onClick={onClose}>取消</button>
    </div>
    {!draft ? <>
      <div className="builder-line">
        {modes.map((label,i) => <button key={label} type="button" aria-pressed={i === mode}
          onClick={() => { setMode(i); setMessage(""); }}>{label}</button>)}
      </div>
      <div className="builder-line">
        <label htmlFor="outline">教学大纲 · TXT / MD / TSV</label>
        {uploader(false)}
        <button type="button" onClick={() => { setInput(example); setCopied(false); }}>填入示例</button>
      </div>
      <textarea id="outline" value={input} placeholder={example} rows={6}
        onChange={e => { setInput(e.target.value); setCopied(false); }} />
      {mode === 0 && <>
        <p>每行一章，支持中英文或「章节 | 主题 | 周次 | 学时 | 教学方式」表格。只在本机匹配，每章最多 5 题。</p>
        <button type="button" className="course-primary" onClick={() => attempt(() => setDraft(localPlan(input,catalog)))}>生成并预览</button>
      </>}
      {mode === 1 && <>
        <p>复制提示词交给你选择的 AI，再把结果粘贴到下方。提示词含本站题目目录和上方大纲，请先移除个人信息。已有题单可直接导入。</p>
        <div className="builder-line">
          <button type="button" onClick={async () => {
            try {
              await navigator.clipboard.writeText(prompt);
              setCopied(true);
            } catch { setMessage("无法自动复制，请展开提示词手动复制。"); }
          }}>{copied ? "已复制提示词" : "复制 AI 提示词"}</button>
        </div>
        <details><summary>查看提示词与 JSON 示例</summary>
          <textarea aria-label="AI 提示词" readOnly value={prompt} rows={7} onFocus={e => e.target.select()} />
        </details>
        <div className="builder-line"><label htmlFor="response">题单 JSON</label>{uploader(true)}</div>
        <textarea id="response" rows={5} placeholder='{"version":1,"title":"算法课","chapters":[{"name":"贪心","ids":[1629]}]}'
          value={json} onChange={e => setJson(e.target.value)} />
        <button type="button" className="course-primary" onClick={() => attempt(() => setDraft(parsePlan(json,catalog)))}>校验并预览</button>
      </>}
      {mode === 2 && <DirectInput input={input} prompt={prompt} catalog={catalog}
        onReady={value => {setMessage("");setDraft(value);}} />}
    </> : <>
      <label>题单名称<input value={draft.title} maxLength={80} onChange={e => setDraft({...draft,title:e.target.value})} /></label>
      <p>{draft.chapters.length} 章 · {ids.length} 题 · {draft.chapters.filter(c => !c.ids.length).length} 章待补题。将另存为新题单，同名时自动加序号。相同题目共用已刷记录。</p>
      {draft.chapters.map((row,i) => <div className="draft-row" key={i}>
        <div className="builder-line">
          <span>第 {i+1} 章</span>
          <input aria-label={"章节名称 " + (i+1)} value={row.name} maxLength={120} onChange={e => changeRow(i,{name:e.target.value})}/>
          {!!row.weeks[0] && <span>第 {[...new Set(row.weeks)].join("–")} 周</span>}
          {!!row.hours && <span>{row.hours} 学时</span>}
          <button type="button" disabled={draft.chapters.length === 1}
            onClick={() => setDraft({...draft,chapters:draft.chapters.filter((_,j) => i !== j)})}>删除此章</button>
        </div>
        <div className="builder-line">
          {!row.ids.length && <span>待补题</span>}
          {row.ids.map(id => <button key={id} type="button" aria-label={"移除 " + catalog.get(id)!.title}
            onClick={() => changeRow(i,{ids:row.ids.filter(n => n !== id)})}>{catalog.get(id)!.title} ×</button>)}
          <select value="" aria-label={"第 " + (i+1) + " 章加题"} onChange={e => changeRow(i,{ids:[...row.ids,Number(e.target.value)]})}>
            <option value="" disabled>添加题目</option>
            {[...catalog.values()].filter(p => !ids.includes(p.id)).map(p =>
              <option value={p.id} key={p.id}>{p.id} · {p.title}</option>)}
          </select>
        </div>
      </div>)}
      <div className="builder-line">
        <button type="button" onClick={() => { setDraft(undefined); setMessage(""); }}>返回输入</button>
        <button type="button" disabled={draft.chapters.length >= 60}
          onClick={() => setDraft({...draft,chapters:[...draft.chapters,{name:"新章节",weeks:[0,0],hours:0,goal:"",mode:"",ids:[]}]})}>新增章节</button>
        <button className="course-primary" type="button" onClick={() => attempt(() => onApply(validatePlan(draft,catalog)))}>保存并使用</button>
      </div>
    </>}
    {message && <p role="alert">{message}</p>}
  </section>;
}

function DirectInput({input,prompt,catalog,onReady}: Pick<Props,"catalog"> & {
  input:string; prompt:string; onReady:(plan:Syllabus) => void;
}) {
  const secret = useRef<HTMLInputElement>(null);
  const pending = useRef<AbortController | null>(null);
  const [address,setAddress] = useState("");
  const [model,setModel] = useState("");
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);

  useEffect(() => {
    setBusy(false);
    return () => {
      pending.current?.abort();
      pending.current = null;
    };
  },[input]);

  async function send() {
    if (pending.current) return;
    const key = secret.current?.value.trim() ?? "";
    if (secret.current) secret.current.value = "";
    const controller = new AbortController();
    let timer: number | undefined;
    try {
      if (!input.trim() || input.length > maxText) throw Error("请先输入 1–32000 字的教学大纲。");
      const url = endpointFor(address);
      if (!model.trim() || !key) throw Error("请填写模型和 API Key。");
      if (!window.confirm("请确认信任以下服务商：" + url.origin + "\n模型：" + model +
        "\n将直接向该地址发送 API Key、大纲和站内题目目录。费用由你的账户承担，是否继续？")) return;
      setError("");
      setBusy(true);
      pending.current = controller;
      timer = window.setTimeout(() => controller.abort(),90000);
      const plan = await requestPlan(url.href, model, key, prompt, controller.signal, text => parsePlan(text,catalog));
      if (pending.current === controller && !controller.signal.aborted) onReady(plan);
    } catch (err) {
      if (timer !== undefined && pending.current !== controller) return;
      setError(controller.signal.aborted ? "请求已取消或超时。服务商可能已开始计费。" :
        err instanceof Error && (!key || !err.message.includes(key)) ? err.message : "生成失败，请检查设置。");
    } finally {
      window.clearTimeout(timer);
      if (pending.current === controller) {
        pending.current = null;
        setBusy(false);
      }
    }
  }

  return <section className="direct-input">
    <h3>浏览器直连 · 费用由你的账户承担</h3>
    <p>仅使用你信任且允许浏览器跨域请求的 Chat Completions 接口。密钥随请求发往所填服务商，不存入本站或题单。建议使用限额临时密钥，并先移除大纲中的敏感信息。</p>
    <label>完整接口地址
      <input type="url" placeholder="https://api.example.com/v1/chat/completions"
        disabled={busy} value={address} autoComplete="off" onChange={e => {
          setAddress(e.target.value);
          if (secret.current) secret.current.value = "";
        }}/>
    </label>
    <label>模型名称<input value={model} disabled={busy} onChange={e => setModel(e.target.value)} /></label>
    <label>API Key · 仅本次使用
      <input ref={secret} type="password" autoComplete="off" spellCheck={false} disabled={busy} />
    </label>
    <div className="builder-line">
      <button type="button" className="course-primary" disabled={busy} onClick={send}>{busy ? "正在请求…" : "确认接口并生成"}</button>
      {busy && <button type="button" onClick={() => pending.current?.abort()}>停止请求</button>}
    </div>
    {error && <p role="alert">{error}</p>}
  </section>;
}
