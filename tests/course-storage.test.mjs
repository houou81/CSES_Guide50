import test from "node:test";
import assert from "node:assert/strict";
import {
  progressKey, libraryKey, readLibrary, updateLibrary, readProgress, watchProgress, withCompletion,
} from "../app/course-storage.ts";
import { problems } from "../app/problems.ts";
import { validatePlan } from "../app/syllabus.ts";

const catalog = new Map(problems.map(p => [p.id,p]));
const validate = value => validatePlan(value,catalog);
const plan = validate({version:1,title:"算法设计入门",chapters:[{name:"贪心",ids:[1629,1090]}]});

function storage() {
  const data = new Map();
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key,value) => data.set(key,value),
    removeItem: key => data.delete(key),
  };
}

test("migrate a single plan, keep its selection and never revive it after deletion", () => {
  const localStorage = storage();
  localStorage.setItem("cses-course-roadmap-completed-v1", "[1629,-301]");
  localStorage.setItem("cses-syllabus-v1", JSON.stringify({plan,active:true}));
  localStorage.setItem("cses-course-plan-v1", "original");
  const saved = readLibrary(localStorage,validate);
  assert.deepEqual(saved.plans[0].plan,plan);
  assert.equal(saved.active,saved.plans[0].id);
  assert.equal(localStorage.getItem("cses-syllabus-v1"),null);
  updateLibrary(localStorage,validate,{type:"delete",id:saved.active});
  assert.deepEqual(readLibrary(localStorage,validate),{plans:[],active:""});
  assert.equal(localStorage.getItem("cses-course-plan-v1"),"original");
  assert.deepEqual([...readProgress(localStorage)], [1629,-301]);
});

test("failed migration and failed saves leave previously stored plans intact", () => {
  const store = storage();
  const legacy = JSON.stringify({plan,active:false});
  store.setItem("cses-syllabus-v1",legacy);
  const denied = {...store,setItem() { throw Error("denied"); }};
  assert.throws(() => readLibrary(denied,validate),/denied/);
  assert.equal(store.getItem("cses-syllabus-v1"),legacy);
  const saved = readLibrary(store,validate);
  assert.equal(saved.active,"");
  assert.throws(() => updateLibrary(denied,validate,{type:"delete",id:saved.plans[0].id}),/denied/);
  assert.deepEqual(readLibrary(store,validate),saved);
});

test("adding the same plan three times, switching, renaming and editing affect only the chosen ID", () => {
  const store = storage();
  const act = action => updateLibrary(store,validate,action);
  const add = () => act({type:"add",plan}).active;
  const a = add(), b = add(), c = add();
  assert.equal(new Set([a,b,c]).size,3);
  assert.deepEqual(readLibrary(store,validate).plans.map(row=>row.plan.title),
    ["算法设计入门","算法设计入门（2）","算法设计入门（3）"]);
  act({type:"select",id:a});
  assert.equal(readLibrary(store,validate).active,a);
  act({type:"rename",id:a,title:" 期中 "});
  act({type:"edit",id:a,rows:[[1629]]});
  const before = store.getItem(libraryKey);
  assert.throws(() => act({type:"rename",id:b,title:"期中"}),/同名/);
  assert.throws(() => act({type:"rename",id:b,title:" "}));
  assert.equal(store.getItem(libraryKey),before);
  act({type:"delete",id:b});
  assert.throws(() => act({type:"edit",id:b,rows:[[1090]]}));
  const after = readLibrary(store,validate);
  assert.equal(after.active,"");
  assert.deepEqual(after.plans.map(row=>row.id),[a,c]);
  assert.deepEqual(after.plans.map(row=>row.plan.title),["期中","算法设计入门（3）"]);
  assert.deepEqual(after.plans.map(row=>row.plan.chapters[0].ids),[[1629],[1629,1090]]);
  store.setItem(progressKey,"[1629]");
  for (const id of [a,c]) {
    const selected = act({type:"select",id}).plans.find(row => row.id === id);
    assert.deepEqual(selected.plan.chapters[0].ids.filter(n => readProgress(store).has(n)),[1629]);
  }
  store.setItem(progressKey,"[]");
  assert.ok(after.plans.every(row => !row.plan.chapters[0].ids.some(n => readProgress(store).has(n))));
});

test("duplicate long titles remain importable and invalid data is not overwritten", () => {
  const store = storage();
  const entry = {type:"add",plan:{...plan,title:"课".repeat(80)}};
  updateLibrary(store,validate,entry);
  updateLibrary(store,validate,entry);
  assert.equal(readLibrary(store,validate).plans[1].plan.title.length,80);
  store.setItem(libraryKey,"invalid");
  assert.throws(() => updateLibrary(store,validate,entry));
  assert.equal(store.getItem(libraryKey),"invalid");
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
