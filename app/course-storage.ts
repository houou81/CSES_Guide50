import type { Syllabus } from "./syllabus";

export const progressKey = "cses-course-roadmap-completed-v1";
export const libraryKey = "cses-syllabi-v2";
const legacyKey = "cses-syllabus-v1";

export function readProgress(storage: Pick<Storage, "getItem">): Set<number> {
  const saved = JSON.parse(storage.getItem(progressKey) ?? "[]");
  if (!Array.isArray(saved)) throw Error("无效的完成记录");
  return new Set(saved.filter(Number.isInteger));
}

// Apply the checkbox's intended state to the newest data, not a stale tab snapshot.
export function withCompletion(ids: Set<number>, id: number, done: boolean) {
  const next = new Set(ids);
  if (done) next.add(id);
  else next.delete(id);
  return next;
}

export function watchProgress(
  target: Window, update: (value: Set<number>) => void, onError: () => void,
) {
  function refresh() {
    try {
      update(readProgress(target.localStorage));
    } catch {
      onError();
    }
  }
  function onStorage(event: StorageEvent) {
    if (event.key === progressKey || event.key === null) refresh();
  }
  target.addEventListener("storage", onStorage);
  target.addEventListener("pageshow", refresh);
  refresh();
  return () => {
    target.removeEventListener("storage", onStorage);
    target.removeEventListener("pageshow", refresh);
  };
}

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type Validate = (value: unknown) => Syllabus;
export type Library = {
  plans: { id: string; plan: Syllabus }[];
  active: string; // Empty string selects the built-in course.
};

export function readLibrary(store: Store, validate: Validate): Library {
  const raw = store.getItem(libraryKey);
  if (raw === null) {
    const legacy = store.getItem(legacyKey);
    if (legacy === null) return { plans: [], active: "" };
    const saved = JSON.parse(legacy);
    const migrated = {
      plans: [{ id: "original-import", plan: validate(saved.plan) }],
      active: saved.active === true ? "original-import" : "",
    };
    // Never remove the old copy before the new one is safely stored.
    store.setItem(libraryKey, JSON.stringify(migrated));
    store.removeItem(legacyKey);
    return migrated;
  }
  const data = JSON.parse(raw);
  if (!Array.isArray(data?.plans)) throw Error("无法读取题单列表");
  const seen = new Set<string>();
  const plans = data.plans.map(({id,plan}: {id: unknown; plan: unknown}) => {
    if (typeof id !== "string" || !id || seen.has(id)) throw Error("无效的题单编号");
    seen.add(id);
    return {id,plan:validate(plan)};
  });
  return {plans,active:seen.has(data.active) ? data.active : ""};
}

export type PlanAction =
  | {type: "add"; plan: Syllabus}
  | {type: "select" | "delete"; id: string}
  | {type: "rename"; id: string; title: string}
  | {type: "edit"; id: string; rows: number[][]};

export function updateLibrary(store: Store, validate: Validate, action: PlanAction): Library {
  // Read again so another tab's newly added plans survive this change.
  const library = readLibrary(store, validate);
  const {plans} = library;
  if (action.type === "add") {
    const plan = validate(action.plan);
    const titles = new Set(plans.map(row => row.plan.title));
    const base = plan.title;
    let title = base;
    for (let n = 2; titles.has(title); n++) {
      const suffix = "（" + n + "）";
      title = base.slice(0,80 - suffix.length).trimEnd() + suffix;
    }
    const id = crypto.randomUUID();
    plans.push({id,plan:{...plan,title}});
    library.active = id;
  } else if (action.type === "select" && !action.id) {
    library.active = "";
  } else {
    const row = plans.find(item => item.id === action.id);
    if (!row) throw Error("题单不存在");
    library.active = row.id;
    if (action.type === "delete") {
      library.plans = plans.filter(item => item.id !== row.id);
      library.active = "";
    } else if (action.type === "rename") {
      const title = action.title.trim();
      if (plans.some(item => item.id !== row.id && item.plan.title === title))
        throw Error("已存在同名题单，请换一个名称。");
      row.plan = validate({...row.plan,title});
    } else if (action.type === "edit") {
      row.plan = validate({...row.plan, chapters:row.plan.chapters.map((unit,i) => ({
        ...unit, ids:action.rows[i],
      }))});
    }
  }
  store.setItem(libraryKey, JSON.stringify(library));
  return library;
}
