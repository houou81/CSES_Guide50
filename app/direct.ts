export function endpointFor(address: string) {
  let url: URL;
  try {
    url = new URL(address.trim());
  } catch {
    throw Error("请输入完整的 HTTPS 接口地址。");
  }
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash ||
      !url.pathname.endsWith("/chat/completions")) {
    throw Error("仅支持以 /chat/completions 结尾的 HTTPS 地址，不可带账号、参数或片段。");
  }
  return url;
}

export async function requestPlan<T>(
  address: string, model: string, key: string, prompt: string, signal: AbortSignal,
  parse: (text: string) => T,
) {
  const url = endpointFor(address);
  if (!model.trim() || !key || /\s/.test(key) || key.length > 4096) throw Error("请检查模型名和 API Key。");
  if (prompt.includes(key) || model.includes(key) || url.href.includes(key))
    throw Error("请勿把密钥写入大纲、模型或地址。");

  let response: Response;
  try {
    response = await fetch(url.href, {
      method: "POST", signal, credentials: "omit", redirect: "error", referrerPolicy: "no-referrer",
      cache: "no-store", mode: "cors",
      headers: {"Content-Type":"application/json", Authorization:"Bearer " + key},
      body: JSON.stringify({model:model.trim(), messages:[{role:"user",content:prompt}], stream:false}),
    });
  } catch {
    throw Error(signal.aborted ? "请求已停止。" : "连接失败。请检查网络、接口地址和浏览器跨域权限，或改用外部 AI。");
  }
  if (!response.ok) {
    const hint = response.status === 401 || response.status === 403 ? "请核对密钥或模型权限。" :
      response.status === 429 ? "请检查额度或稍后重试。" : "请检查接口与模型。";
    throw Error("接口返回 HTTP " + response.status + "。" + hint);
  }
  const payload = await response.json().catch(() => null);
  const text = payload?.choices?.[0]?.message?.content;
  if (typeof text !== "string" || !text.trim() || text.includes(key)) {
    throw Error("接口没有返回可用的 JSON 题单，请检查模型输出或改用外部 AI。");
  }
  const result = parse(text);
  if (JSON.stringify(result).includes(key)) throw Error("返回内容包含密钥，已拒绝导入。");
  return result;
}
