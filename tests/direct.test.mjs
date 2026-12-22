import test from "node:test";
import assert from "node:assert/strict";
import { endpointFor, requestPlan } from "../app/direct.ts";
import { parsePlan } from "../app/syllabus.ts";
import { problems } from "../app/problems.ts";

const catalog = new Map(problems.map(p=>[p.id,p]));
const address = "https://my-provider.invalid/v1/chat/completions";
const token = "dummy-" + Math.random();
const plan = {version:1,title:"贪心",chapters:[{name:"区间",ids:[1629]}]};
const call = (signal = new AbortController().signal) =>
  requestPlan(address,"test-model",token,"outline",signal,text => parsePlan(text,catalog));
const reply = data => Response.json({choices:[{message:{content:JSON.stringify(data)}}]});

test("reject unsafe endpoints before making requests", () => {
  for (const url of [address.replace("https","http"),address+"?key=1",address+"#a",
    address.replace("//","//user@"),"https://example.invalid", "not a URL"]) assert.throws(()=>endpointFor(url));
});

test("direct mode sends the key only in the authorization header and validates replies", async t => {
  const fetch = t.mock.method(globalThis,"fetch",async () => reply(plan));
  const result = await call();
  const [url,options] = fetch.mock.calls[0].arguments;
  assert.equal(url,address);
  assert.equal(options.headers.Authorization,"Bearer "+token);
  assert.equal(options.redirect,"error");
  assert.equal(options.credentials,"omit");
  assert.equal(options.referrerPolicy,"no-referrer");
  assert.equal(JSON.parse(options.body).messages[0].content,"outline");
  assert.ok(!options.body.includes(token) && !JSON.stringify(result).includes(token));
  assert.deepEqual(result.chapters[0].ids,[1629]);
  fetch.mock.mockImplementation(async () => reply({...plan,chapters:[{name:"错误",ids:[999999]}]}));
  await assert.rejects(call(),/不在本站题库/);
  fetch.mock.mockImplementation(async () => reply({...plan,title:token}));
  await assert.rejects(call(),e => !e.message.includes(token));
  fetch.mock.mockImplementation(async () => new Response(token,{status:401}));
  await assert.rejects(call(),e => e.message.includes("401") && !e.message.includes(token));
  fetch.mock.mockImplementation(async () => {throw Error(token)});
  await assert.rejects(call(),/连接失败/);
  await assert.rejects(call(AbortSignal.abort()),/已停止/);
});
