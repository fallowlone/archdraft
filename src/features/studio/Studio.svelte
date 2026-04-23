<script lang="ts">
  import { onMount } from 'svelte';
  import { createIndexedDbRepo } from '$persist/indexeddb';
  import { createGraph } from '$domain/graph';
  import { graphStore } from '$stores/graph.svelte';
  import { uiStore } from '$stores/ui.svelte';
  import ProjectCard from './ProjectCard.svelte';
  import Button from '$ui/Button.svelte';
  import type { GraphMeta, Repo } from '$persist/repo';

  let repo: Repo | null = $state(null);
  let projects = $state<GraphMeta[]>([]);
  let loading = $state(true);

  onMount(async () => {
    repo = await createIndexedDbRepo();
    await refresh();
  });

  async function refresh() {
    if (!repo) return;
    loading = true;
    projects = await repo.list();
    loading = false;
  }

  async function create() {
    if (!repo) return;
    const name = prompt('Project name?', 'New system')?.trim();
    if (!name) return;
    const g = createGraph({ name });
    await repo.save(g);
    graphStore.load(g);
    uiStore.goto('canvas');
  }

  async function open(id: string) {
    if (!repo) return;
    const g = await repo.load(id);
    graphStore.load(g);
    uiStore.goto('canvas');
  }

  async function remove(id: string) {
    if (!repo) return;
    if (!confirm('Delete this project?')) return;
    await repo.delete(id);
    await refresh();
  }
</script>

<section class="studio">
  <header>
    <h1>Archdraft <span>· System Design Studio</span></h1>
    <Button variant="primary" onclick={create}>+ New project</Button>
  </header>

  {#if loading}
    <p class="loading">Loading…</p>
  {:else if projects.length === 0}
    <div class="empty panel">
      <p>No projects yet.</p>
      <Button onclick={create}>Create your first</Button>
    </div>
  {:else}
    <div class="grid">
      {#each projects as p (p.id)}
        <ProjectCard meta={p} onopen={() => open(p.id)} ondelete={() => remove(p.id)} />
      {/each}
    </div>
  {/if}
</section>

<style>
  .studio { max-width: 1200px; margin: 0 auto; padding: 40px 24px; display: flex; flex-direction: column; gap: 24px; }
  header { display: flex; justify-content: space-between; align-items: center; }
  h1 { margin: 0; font-family: var(--font-display); font-weight: 600; font-size: 24px; }
  h1 span { color: var(--text-muted); font-weight: 400; font-size: 16px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; }
  .empty { padding: 40px; text-align: center; color: var(--text-2); display: flex; flex-direction: column; gap: 12px; align-items: center; }
  .loading { color: var(--text-muted); }
</style>
