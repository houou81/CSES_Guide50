export const progressKey = "cses-course-roadmap-completed-v1";
export const customKey = "cses-syllabus-v1";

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

export function deleteCustomPlan(target: Pick<Window, "confirm" | "localStorage">, title: string) {
  if (!target.confirm("确定删除整个题单「" + title + "」吗？\n删除后无法撤销。原课程和所有已刷记录都会保留。")) return false;
  target.localStorage.removeItem(customKey);
  return true;
}
