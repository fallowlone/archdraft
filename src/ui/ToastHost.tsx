import { useToastStore } from '$lib/toasts';

export function ToastHost() {
  const toasts = useToastStore((s) => s.toasts);
  return (
    <div className="toast-host">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.kind}`}>
          <span>▸</span>
          <span>{t.msg}</span>
        </div>
      ))}
    </div>
  );
}
