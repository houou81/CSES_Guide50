import test from "node:test";
import assert from "node:assert/strict";
import { localPlan, parsePlan, validatePlan, makePrompt } from "../app/syllabus.ts";
import { problems } from "../app/problems.ts";
import { exercises } from "../app/exercises.ts";
import { units } from "../app/course.ts";

const catalog = new Map([...problems,...exercises].map(p => [p.id,p]));
const generate = input => localPlan(input, catalog);
const json = value => parsePlan(JSON.stringify(value), catalog);

test("parse the original English table, including hours, weeks and labs", () => {
  const names = ["Analysis of complexity","Greedy algorithms","Divide and conquer","Dynamic programming",
    "Network flow","P, NP, PSPACE","Lower bounds","Algorithms for NP problems","Midterm exam",
    "Randomized algorithms","Approximation algorithms","Amortized analysis"];
  const plan = generate("| Chapter | Teaching Contents | Week | Hours | Teaching Modes |\n|---|---|---|---|---|\n" +
    units.map((u,i) => [i+1,names[i],u.weeks.join("-"),u.hours,u.mode].join(" | ")).join("\n"));
  assert.deepEqual(plan.chapters.map(c => c.name), names);
  assert.deepEqual(plan.chapters.map(c => c.weeks), units.map(c => c.weeks));
  assert.equal(plan.chapters.reduce((sum,c) => sum + c.hours,0),48);
  for (const [i,c] of plan.chapters.entries()) assert.ok(c.ids.includes(units[i].ids[0]),c.name);
  assert.deepEqual(json(plan),plan);
});

test("match Chinese lines, keep unmatched topics and avoid repeats", () => {
  const plan = generate("课程名称：示例\n# 第 2–3 周 贪心\n第4章 背包\n* 贪心\n未知专题");
  assert.equal(plan.title,"示例");
  assert.deepEqual(plan.chapters[0].weeks,[2,3]);
  assert.equal(plan.chapters[1].ids[0],1158);
  assert.deepEqual(plan.chapters.at(-1).ids,[]);
  const all = plan.chapters.flatMap(c => c.ids);
  assert.equal(all.length,new Set(all).size);
  assert.deepEqual(json(plan),plan);
});

test("import fenced JSON, retain original exercise IDs, reject invalid inputs", () => {
  const base = {version:1,title:"算法",chapters:[{name:"归并",ids:[-301]}]};
  const fence = String.fromCharCode(96).repeat(3);
  assert.deepEqual(parsePlan(fence+"json\n"+JSON.stringify(base)+"\n"+fence,catalog),json(base));
  for (const row of [{ids:[123456]},{ids:[-301,-301]},{ids:["1094"]},{weeks:[4,2]},{weeks:[0,1]},
    {name:" "},{hours:-1},{ids:null},{url:"https://example.invalid"}]) {
    assert.throws(() => json({...base,chapters:[{...base.chapters[0],...row}]}));
  }
  assert.throws(() => json({...base,chapters:[...base.chapters,...base.chapters]}),/重复/);
  assert.throws(() => json({...base,key:"unused"}));
  assert.throws(() => parsePlan("not JSON",catalog));
  assert.throws(() => generate("  "));
  assert.deepEqual(validatePlan({version:1,title:"原课程",chapters:units},catalog).chapters,units);
  const prompt = makePrompt("贪心",catalog);
  for (const p of catalog.values()) assert.ok(prompt.includes(p.id+" "+p.title));
});
