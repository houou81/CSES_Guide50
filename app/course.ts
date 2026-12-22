import type { Problem } from "./problems";

export type Unit = {
  name: string;
  weeks: [number, number];
  hours: number;
  mode: string;
  goal: string;
  ids: number[];
};

const hw = "讲授 · 作业";
const lab = "讲授 · 作业 · 实验";

// Positive IDs are shared with CSES. Stable negative IDs belong to the course.
export const units: Unit[] = [
  { name: "复杂度分析", weeks: [1, 1], hours: 2, mode: "", ids: [1094, 1072],
    goal: "先数循环次数，再比较计算量和输出量。" },
  { name: "贪心算法", weeks: [1, 2], hours: 4, mode: hw, ids: [1629, 1090, 1630],
    goal: "分别用替换首项、交换配对和相邻交换证明选择安全。" },
  { name: "分治", weeks: [2, 3], hours: 4, mode: hw, ids: [2165, -301, 1628],
    goal: "写出子问题规模、合并成本和递推式，比较三种拆法。" },
  { name: "动态规划", weeks: [3, 4], hours: 4, mode: hw, ids: [1633, 1158, 1639, 1140],
    goal: "从一维状态到双前缀，再用带权区间解释第 2 章的贪心为何失效。" },
  { name: "网络流", weeks: [4, 5], hours: 4, mode: hw, ids: [1694, 1695, 1696, 1711],
    goal: "先建残量网络，再从流中读出割、匹配和路径。" },
  { name: "P、NP 与 PSPACE", weeks: [5, 6], hours: 6, mode: hw, ids: [1684, -601, -602, -603],
    goal: "比较求解、验证、归约和深度优先搜索各自需要的资源。" },
  { name: "下界", weeks: [7, 7], hours: 2, mode: lab, ids: [-701, -702],
    goal: "先限定计算模型，再用全排列实验核对最坏比较次数。" },
  { name: "NP 问题的算法", weeks: [7, 7], hours: 2, mode: hw, ids: [1623, 1690],
    goal: "对比穷举与子集动态规划，解释小规模下指数算法为什么可行。" },
  { name: "期中考试", weeks: [8, 8], hours: 2, mode: "", ids: [-901],
    goal: "覆盖第 1–8 章。先独立限时作答，再按参考解逐项给分。" },
  { name: "随机算法", weeks: [8, 10], hours: 10, mode: lab, ids: [-1001, -1002, -1003, -1004, -1005],
    goal: "从等概率抽样出发，区分期望耗时、错误概率和期望解质量。" },
  { name: "近似算法", weeks: [11, 12], hours: 6, mode: lab, ids: [-1101, -1102, -1103],
    goal: "为最优值构造下界，再对比近似解和小规模精确解。" },
  { name: "摊还分析", weeks: [12, 12], hours: 2, mode: lab, ids: [-1201, -1202],
    goal: "把单次昂贵操作放回整段序列，分别用聚合分析和势能法计费。" },
];

export const recommended = units.map(unit => unit.ids);
export const hours = units.reduce((sum, unit) => sum + unit.hours, 0);

export function inWeek(unit: Unit, week: number) {
  return week === 0 || (unit.weeks[0] <= week && week <= unit.weeks[1]);
}

export function restorePlan(value: unknown, catalog: Map<number, Problem>): number[][] {
  if (!Array.isArray(value) || value.length !== units.length) return recommended;
  const seen = new Set<number>();
  for (const [index, ids] of value.entries()) {
    if (!Array.isArray(ids)) return recommended;
    for (const id of ids) {
      if (!catalog.has(id) || seen.has(id) || (id < 0 && !units[index].ids.includes(id))) return recommended;
      seen.add(id);
    }
  }
  return value;
}
