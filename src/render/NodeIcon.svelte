<script lang="ts">
  import type { NodeKind } from '$domain/types';
  type Props = { kind: NodeKind; size?: number };
  let { kind, size = 28 }: Props = $props();
</script>

<svg width={size} height={size} viewBox="0 0 32 32" fill="none" class="ni">
  {#if kind === 'client'}
    <rect x="4" y="6" width="24" height="16" rx="2" stroke="currentColor" stroke-width="1.6" />
    <path d="M8 22 L24 22 M12 26 L20 26" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
  {:else if kind === 'cdn'}
    <circle cx="16" cy="16" r="10" stroke="currentColor" stroke-width="1.6" />
    <ellipse cx="16" cy="16" rx="10" ry="4" stroke="currentColor" stroke-width="1.2" />
    <path d="M16 6 L16 26 M6 16 L26 16" stroke="currentColor" stroke-width="1.2" />
  {:else if kind === 'lb'}
    <circle cx="16" cy="16" r="11" stroke="currentColor" stroke-width="1.6" />
    <path d="M16 6 L16 26 M6 16 L26 16 M10 10 L22 22 M22 10 L10 22" stroke="currentColor" stroke-width="1" />
  {:else if kind === 'gateway'}
    <path d="M16 4 L28 16 L16 28 L4 16 Z" stroke="currentColor" stroke-width="1.6" />
    <path d="M10 16 L22 16 M13 13 L10 16 L13 19 M19 13 L22 16 L19 19" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
  {:else if kind === 'auth'}
    <path d="M16 4 L26 8 V16 C26 22 21 27 16 28 C11 27 6 22 6 16 V8 L16 4 Z" stroke="currentColor" stroke-width="1.6" />
    <path d="M11 16 L15 20 L22 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
  {:else if kind === 'server'}
    <rect x="5" y="6" width="22" height="6" rx="1.5" stroke="currentColor" stroke-width="1.6" />
    <rect x="5" y="14" width="22" height="6" rx="1.5" stroke="currentColor" stroke-width="1.6" />
    <rect x="5" y="22" width="22" height="6" rx="1.5" stroke="currentColor" stroke-width="1.6" />
    <circle cx="9" cy="9" r="0.8" fill="currentColor" />
    <circle cx="9" cy="17" r="0.8" fill="currentColor" />
    <circle cx="9" cy="25" r="0.8" fill="currentColor" />
  {:else if kind === 'microservice'}
    <rect x="7" y="7" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="1.4" />
    <rect x="17" y="7" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="1.4" />
    <rect x="7" y="17" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="1.4" />
    <rect x="17" y="17" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="1.4" />
  {:else if kind === 'cache'}
    <path d="M18 4 L8 18 H15 L13 28 L24 14 H17 Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" />
  {:else if kind === 'redis'}
    <ellipse cx="16" cy="9" rx="10" ry="3" stroke="currentColor" stroke-width="1.6" />
    <path d="M6 9 V15 C6 17 10 18 16 18 C22 18 26 17 26 15 V9" stroke="currentColor" stroke-width="1.6" />
    <path d="M6 17 V23 C6 25 10 26 16 26 C22 26 26 25 26 23 V17" stroke="currentColor" stroke-width="1.6" />
  {:else if kind === 'queue'}
    <path d="M4 10 L28 10 L24 22 L8 22 Z" stroke="currentColor" stroke-width="1.6" />
    <circle cx="12" cy="16" r="1.6" fill="currentColor" />
    <circle cx="17" cy="16" r="1.6" fill="currentColor" />
    <circle cx="22" cy="16" r="1.6" fill="currentColor" />
  {:else if kind === 'db_sql' || kind === 'db_nosql'}
    <ellipse cx="16" cy="8" rx="10" ry="3" stroke="currentColor" stroke-width="1.6" />
    <path d="M6 8 V24 C6 26 10 27 16 27 C22 27 26 26 26 24 V8" stroke="currentColor" stroke-width="1.6" />
    <path d="M6 14 C6 16 10 17 16 17 C22 17 26 16 26 14" stroke="currentColor" stroke-width="1.2" />
    <path d="M6 20 C6 22 10 23 16 23 C22 23 26 22 26 20" stroke="currentColor" stroke-width="1.2" />
  {:else if kind === 's3'}
    <path d="M4 11 L16 5 L28 11 L16 17 Z" stroke="currentColor" stroke-width="1.4" />
    <path d="M4 11 V20 L16 26 V17 M16 26 L28 20 V11" stroke="currentColor" stroke-width="1.4" />
  {:else if kind === 'monitor'}
    <rect x="4" y="6" width="24" height="16" rx="1.5" stroke="currentColor" stroke-width="1.6" />
    <path d="M7 18 L12 13 L16 16 L21 10 L25 15" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M12 26 H20" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
  {:else if kind === 'nextjs'}
    <circle cx="16" cy="16" r="12" stroke="currentColor" stroke-width="1.6" />
    <path d="M11 10 V22 M21 10 L11 22" stroke="currentColor" stroke-width="1.8" />
  {:else if kind === 'react'}
    <circle cx="16" cy="16" r="2" fill="currentColor" />
    <ellipse cx="16" cy="16" rx="11" ry="4" stroke="currentColor" stroke-width="1.2" />
    <ellipse cx="16" cy="16" rx="11" ry="4" stroke="currentColor" stroke-width="1.2" transform="rotate(60 16 16)" />
    <ellipse cx="16" cy="16" rx="11" ry="4" stroke="currentColor" stroke-width="1.2" transform="rotate(120 16 16)" />
  {:else if kind === 'vue'}
    <path d="M4 6 L16 26 L28 6" stroke="currentColor" stroke-width="1.8" />
    <path d="M10 6 L16 16 L22 6" stroke="currentColor" stroke-width="1.8" />
  {:else if kind === 'angular'}
    <path d="M16 4 L27 8 L25 24 L16 28 L7 24 L5 8 Z" stroke="currentColor" stroke-width="1.6" />
    <path d="M11 22 L16 10 L21 22 M13 18 H19" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
  {:else if kind === 'nodejs'}
    <path d="M16 4 L27 10 V22 L16 28 L5 22 V10 Z" stroke="currentColor" stroke-width="1.6" />
    <path d="M13 18 C13 20 14 21 16 21 C18 21 19 20 19 18 V11" stroke="currentColor" stroke-width="1.6" />
  {:else if kind === 'go'}
    <circle cx="11" cy="14" r="2.5" stroke="currentColor" stroke-width="1.4" />
    <circle cx="21" cy="14" r="2.5" stroke="currentColor" stroke-width="1.4" />
    <path d="M4 18 C4 23 9 27 16 27 C23 27 28 23 28 18" stroke="currentColor" stroke-width="1.6" />
    <path d="M6 12 H28 M4 8 H28" stroke="currentColor" stroke-width="1.2" />
  {:else if kind === 'python'}
    <path d="M10 6 H20 C22 6 23 7 23 9 V15 H13 C11 15 10 16 10 18 V22 H16" stroke="currentColor" stroke-width="1.6" />
    <path d="M22 26 H12 C10 26 9 25 9 23 V17 H19 C21 17 22 16 22 14 V10 H16" stroke="currentColor" stroke-width="1.6" />
  {:else}
    <rect x="6" y="6" width="20" height="20" rx="3" stroke="currentColor" stroke-width="1.6" />
  {/if}
</svg>

<style>
  .ni { display: block; }
</style>
