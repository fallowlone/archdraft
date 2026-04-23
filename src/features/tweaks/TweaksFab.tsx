import { useTweaksStore } from '$stores/tweaks';

export function TweaksFab() {
  const open = useTweaksStore((s) => s.open);
  const toggle = useTweaksStore((s) => s.toggleOpen);
  if (open) return null;
  return (
    <button
      onClick={toggle}
      title="Tweaks"
      style={{
        position: 'fixed',
        bottom: 20,
        right: 20,
        width: 44,
        height: 44,
        borderRadius: '50%',
        background: 'rgba(255,255,255,0.9)',
        border: '1px solid var(--line-2)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 6px 20px rgba(59,130,246,0.18)',
        zIndex: 90,
        color: 'var(--neon)',
        cursor: 'pointer',
      }}
    >
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
        <circle cx="5" cy="5" r="2" stroke="currentColor" strokeWidth="1.3" />
        <circle cx="13" cy="13" r="2" stroke="currentColor" strokeWidth="1.3" />
        <path d="M7 5h7M4 13h7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    </button>
  );
}
