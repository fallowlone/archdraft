<script lang="ts">
  import { graphStore } from '$stores/graph.svelte';
  import { uiStore } from '$stores/ui.svelte';
  import Panel from '$ui/Panel.svelte';
  import Slider from '$ui/Slider.svelte';
  import Button from '$ui/Button.svelte';

  let node = $derived(uiStore.selectedNodeId ? graphStore.graph.nodes[uiStore.selectedNodeId] : null);
  let edge = $derived(uiStore.selectedEdgeId ? graphStore.graph.edges[uiStore.selectedEdgeId] : null);
</script>

{#if node}
  <Panel title={`Node · ${node.kind}`}>
    <label>Label
      <input type="text" value={node.label} oninput={(e) => graphStore.updateNode(node!.id, { label: (e.target as HTMLInputElement).value })} />
    </label>
    <Slider label="Instances" value={node.instances} min={1} max={20} step={1} onchange={(v) => graphStore.updateNode(node!.id, { instances: v })} />
    <Slider label="Capacity (req/s/inst)" value={node.capacity} min={100} max={100000} step={100} onchange={(v) => graphStore.updateNode(node!.id, { capacity: v })} />
    <label>Notes
      <textarea rows="3" value={node.notes ?? ''} oninput={(e) => graphStore.updateNode(node!.id, { notes: (e.target as HTMLTextAreaElement).value })}></textarea>
    </label>
    <Button variant="danger" onclick={() => { const id = node!.id; uiStore.clearSelection(); graphStore.removeNode(id); }}>Delete node</Button>
  </Panel>
{:else if edge}
  <Panel title="Edge">
    <label>Protocol
      <select value={edge.protocol} onchange={(e) => graphStore.updateEdge(edge!.id, { protocol: (e.target as HTMLSelectElement).value as any })}>
        <option value="http">HTTP</option>
        <option value="grpc">gRPC</option>
        <option value="ws">WebSocket</option>
        <option value="tcp">TCP</option>
        <option value="amqp">AMQP</option>
      </select>
    </label>
    <Slider label="Latency (ms)" value={edge.latencyMs} min={1} max={500} step={1} onchange={(v) => graphStore.updateEdge(edge!.id, { latencyMs: v })} />
    <Slider label="RPS" value={edge.rps} min={0} max={50000} step={10} onchange={(v) => graphStore.updateEdge(edge!.id, { rps: v })} />
    <Button variant="danger" onclick={() => { const id = edge!.id; uiStore.clearSelection(); graphStore.removeEdge(id); }}>Delete edge</Button>
  </Panel>
{:else}
  <Panel title="Inspector">
    <p class="hint">Select a node or edge.</p>
  </Panel>
{/if}

<style>
  label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--text-2); }
  input, textarea, select {
    padding: 8px; border: 1px solid var(--border); border-radius: var(--radius-md);
    font-family: var(--font-ui); font-size: 12px; background: var(--bg-1); color: var(--text-1);
  }
  .hint { color: var(--text-muted); font-size: 12px; }
</style>
