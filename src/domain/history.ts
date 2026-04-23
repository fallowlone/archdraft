export interface History<T> {
  push(state: T): void;
  undo(): T | undefined;
  redo(): T | undefined;
  canUndo(): boolean;
  canRedo(): boolean;
  clear(): void;
}

export function createHistory<T>(opts: { capacity?: number } = {}): History<T> {
  const capacity = opts.capacity ?? 50;
  let past: T[] = [];
  let future: T[] = [];

  return {
    push(state: T) {
      past.push(clone(state));
      if (past.length > capacity) past.shift();
      future = [];
    },
    undo() {
      if (past.length < 2) return undefined;
      const current = past.pop()!;
      future.push(current);
      return clone(past[past.length - 1]!);
    },
    redo() {
      const next = future.pop();
      if (!next) return undefined;
      past.push(next);
      return clone(next);
    },
    canUndo: () => past.length > 1,
    canRedo: () => future.length > 0,
    clear() {
      past = [];
      future = [];
    },
  };
}

function clone<T>(v: T): T {
  return structuredClone(v);
}
