import test from "node:test";
import assert from "node:assert/strict";
import { units, hours, recommended, inWeek, restorePlan } from "../app/course.ts";
import { exercises } from "../app/exercises.ts";
import { problems } from "../app/problems.ts";

const catalog = new Map([...problems, ...exercises].map(p => [p.id, p]));

test("12 chapters match the schedule including weeks shared by multiple units", () => {
  assert.equal(hours, 48);
  assert.deepEqual(units.map(u => u.hours), [2,4,4,4,4,6,2,2,2,10,6,2]);
  const weeks = Array.from({length: 12}, (_, w) =>
    units.flatMap((u, i) => inWeek(u, w + 1) ? [i + 1] : []));
  assert.deepEqual(weeks, [[1,2],[2,3],[3,4],[4,5],[5,6],[6],[7,8],[9,10],[10],[10],[11],[11,12]]);
  assert.deepEqual(units.flatMap((u,i) => u.mode.includes("实验") ? [i+1] : []), [7,10,11,12]);
});

test("all assignments resolve uniquely and labs include worked answers", () => {
  const ids = recommended.flat();
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids.filter(id => id > 0).length, 18);
  assert.equal(ids.filter(id => id < 0).length, exercises.length);
  assert.equal(catalog.size, 50 + exercises.length);
  for (const id of ids) {
    const task = catalog.get(id);
    assert.ok(task?.summary && task.scale && task.recommendation);
    assert.ok(task.solution.steps.length && task.solution.proof && task.solution.complexity);
  }
  for (const u of units.filter(u => u.mode.includes("实验"))) {
    assert.ok(u.ids.some(id => catalog.get(id).category === "实验题"));
  }
});

test("round-trip edited plans; reject unknown, duplicate or misplaced tasks", () => {
  const custom = structuredClone(recommended);
  custom[0] = [1084];
  const read = value => restorePlan(JSON.parse(JSON.stringify(value)), catalog);
  assert.deepEqual(read(custom), custom);
  assert.deepEqual(recommended[0], [1094,1072]);
  for (const bad of [[1084,1084], [1629], [999999], [-701], null]) {
    custom[0] = bad;
    assert.deepEqual(read(custom), recommended);
  }
});
