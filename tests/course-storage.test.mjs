import test from "node:test";
import assert from "node:assert/strict";
import {
  progressKey, customKey, deleteCustomPlan, readProgress, watchProgress, withCompletion,
} from "../app/course-storage.ts";
import { problems } from "../app/problems.ts";

function storage() {
  const data = new Map();
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key,value) => data.set(key,value),
    removeItem: key => data.delete(key),
  };
}

test("cancel keeps the custom plan; confirm removes only that plan, keeping progress and the original course", () => {
  const localStorage = storage();
  localStorage.setItem("cses-course-roadmap-completed-v1", "[1629,-301]");
  localStorage.setItem("cses-syllabus-v1", "my plan");
  localStorage.setItem("cses-course-plan-v1", "original");
  assert.equal(deleteCustomPlan({localStorage,confirm: () => false}, "算法设计入门"),false);
  assert.equal(localStorage.getItem(customKey), "my plan");
  assert.equal(deleteCustomPlan({localStorage,confirm: message => message.includes("算法设计入门")}, "算法设计入门"),true);
  assert.equal(localStorage.getItem(customKey),null);
  assert.equal(localStorage.getItem("cses-course-plan-v1"),"original");
  assert.deepEqual([...readProgress(localStorage)], [1629,-301]);
});

test("a failed deletion is not reported as success", () => {
  const denied = { removeItem() { throw Error("denied"); } };
  assert.throws(() => deleteCustomPlan({localStorage:denied,confirm: () => true},"课程"),/denied/);
});

test("course and classic tabs share checked and unchecked IDs without counting original exercises as classic", () => {
  const localStorage = storage();
  localStorage.setItem(progressKey, "[-301]");
  const classic = Object.assign(new EventTarget(),{localStorage});
  const course = Object.assign(new EventTarget(),{localStorage});
  const listen = tab => watchProgress(tab, value => {tab.checked = value;}, assert.fail);
  const stop = listen(classic);
  const stopCourse = listen(course);
  const change = (from,to,id,done) => {
    from.checked = withCompletion(readProgress(localStorage),id,done);
    localStorage.setItem(progressKey, JSON.stringify([...from.checked]));
    to.dispatchEvent(Object.assign(new Event("storage"),{key:progressKey}));
  };
  change(course, classic, 1629, true);
  assert.deepEqual(problems.filter(p => classic.checked.has(p.id)).map(p => p.id),[1629]);
  change(classic, course, 1090, true);
  assert.deepEqual([...course.checked],[-301,1629,1090]);
  change(classic, course, 1629, false);
  assert.equal(course.checked.has(1629),false);
  change(course, classic, 1090, false);
  assert.deepEqual([...classic.checked],[-301]);
  assert.deepEqual([...readProgress(localStorage)],[-301]);
  localStorage.removeItem(progressKey);
  classic.dispatchEvent(new Event("pageshow"));
  assert.equal(classic.checked.size,0);
  stop();
  stopCourse();
  change(course, classic, 1090, true);
  assert.equal(classic.checked.size,0);
});
