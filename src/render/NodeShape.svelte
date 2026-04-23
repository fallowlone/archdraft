<script lang="ts">
  import type { NodeKind, NodeStatus } from '$domain/types';
  import { catalog } from '$domain/catalog';
  import NodeIcon from './NodeIcon.svelte';

  type Props = {
    kind: NodeKind;
    label: string;
    status?: NodeStatus;
    selected?: boolean;
    hovered?: boolean;
  };
  let { kind, label, status = 'ok', selected = false, hovered = false }: Props = $props();
  let entry = $derived(catalog[kind]);
</script>

<div class="shape" class:selected class:hovered data-status={status} style="--node-color: {entry.color}">
  <div class="pulse"></div>
  <div class="tower">
    <div class="face front"></div>
    <div class="face side"></div>
    <div class="face top">
      <NodeIcon {kind} size={26} />
    </div>
  </div>
  <div class="base"></div>
  <div class="label">{label}</div>
</div>

<style>
  .shape {
    position: relative; width: 110px; height: 110px;
    display: grid; place-items: center;
    transition: transform 200ms var(--spring);
    will-change: transform;
  }
  .shape.hovered { transform: translateY(-6px); }
  .shape.selected { filter: drop-shadow(0 0 0 2px var(--primary)); }
  .base {
    position: absolute; left: 50%; top: 60%;
    width: 110px; height: 55px;
    background: linear-gradient(180deg, color-mix(in srgb, var(--node-color) 22%, white) 0%, color-mix(in srgb, var(--node-color) 10%, white) 100%);
    transform: translate(-50%, -50%) rotate(45deg) scaleY(0.6);
    border: 1px solid color-mix(in srgb, var(--node-color) 40%, white);
    border-radius: 10px;
    box-shadow: 0 12px 24px -10px color-mix(in srgb, var(--node-color) 50%, transparent);
  }
  .tower {
    position: absolute; left: 50%; top: 50%;
    width: 60px; height: 60px;
    transform: translate(-50%, -60%);
    transform-style: preserve-3d;
  }
  .face { position: absolute; inset: 0; border-radius: 6px; border: 1px solid color-mix(in srgb, var(--node-color) 35%, white); }
  .front { background: color-mix(in srgb, var(--node-color) 14%, white); }
  .side  { background: color-mix(in srgb, var(--node-color) 22%, white); transform: translate(8px, -8px); }
  .top   { background: white; display: grid; place-items: center; color: var(--node-color); transform: translate(4px, -16px); }
  .label { position: absolute; left: 50%; bottom: -4px; transform: translateX(-50%); font-family: var(--font-ui); font-size: 11px; color: var(--text-1); white-space: nowrap; }
  .pulse {
    position: absolute; left: 50%; top: 55%;
    width: 110px; height: 55px;
    transform: translate(-50%, -50%);
    border: 2px solid var(--node-color);
    border-radius: 10px;
    opacity: 0;
  }
  .shape[data-status="warn"] .pulse,
  .shape[data-status="over"] .pulse,
  .shape[data-status="fail"] .pulse {
    animation: pulse 1.4s infinite var(--ease);
  }
  @keyframes pulse {
    0%   { transform: translate(-50%, -50%) rotate(45deg) scaleY(0.6) scale(0.9); opacity: 0.8; }
    100% { transform: translate(-50%, -50%) rotate(45deg) scaleY(0.6) scale(1.4); opacity: 0; }
  }
  .shape[data-status="fail"] { animation: shake 240ms infinite var(--ease); }
  @keyframes shake {
    0%, 100% { transform: translate(0, 0); }
    50% { transform: translate(-1px, 1px); }
  }
</style>
