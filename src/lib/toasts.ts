import { create } from 'zustand';

export type ToastKind = 'ok' | 'warn' | 'err';

interface Toast {
  id: string;
  msg: string;
  kind: ToastKind;
}

interface ToastState {
  toasts: Toast[];
  push: (msg: string, kind?: ToastKind) => void;
  dismiss: (id: string) => void;
}

let seq = 0;

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  push(msg, kind = 'ok') {
    const id = String(++seq);
    set({ toasts: [...get().toasts, { id, msg, kind }] });
    setTimeout(() => get().dismiss(id), 3200);
  },
  dismiss(id) {
    set({ toasts: get().toasts.filter((t) => t.id !== id) });
  },
}));
