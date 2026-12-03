<script lang="ts">
  import { tick } from 'svelte';
  import { qmk } from './qmk.svelte';

  let body = $state<HTMLElement>();

  $effect(() => {
    qmk.lines.length;
    qmk.open;
    tick().then(() => {
      if (body) body.scrollTop = body.scrollHeight;
    });
  });

  const status = $derived(qmk.status);
</script>

{#if qmk.visible}
  <section class="panel" aria-label="Build output">
    <div class="bar">
      <button class="toggle" onclick={() => (qmk.open = !qmk.open)} aria-expanded={qmk.open}>
        {qmk.open ? '▼' : '▲'} Output
      </button>
      <code class="cmd" title={qmk.command}>{qmk.command}</code>
      {#if qmk.running}
        <span class="st running">Running…</span>
      {:else if qmk.cancelled && status?.kind === 'failed'}
        <span class="st failed">Cancelled</span>
      {:else if status}
        <span class="st {status.kind}">{status.text}</span>
      {/if}
    </div>
    {#if qmk.error}<p class="err">{qmk.error}</p>{/if}
    {#if qmk.open}
      <pre class="body" bind:this={body}>{#each qmk.lines as l}<span class:stderr={l.stream === 'stderr'}>{l.text}
</span>{/each}</pre>
    {/if}
  </section>
{/if}

<style>
  .panel { flex: none; background: #161616; border-top: 1px solid #444; display: flex; flex-direction: column; max-height: 40vh; }
  .bar { display: flex; align-items: center; gap: 12px; padding: 4px 10px; background: #1d1d1d; flex: none; }
  .toggle { background: none; border: 0; color: #ccc; cursor: pointer; font: inherit; padding: 2px 4px; }
  .cmd { color: #888; font-size: 12px; flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .st { font-weight: 600; font-size: 13px; white-space: nowrap; }
  .st.ok { color: #66bb6a; }
  .st.failed { color: #ef5350; }
  .st.quirk { color: #ffb300; }
  .st.running { color: #4fc3f7; }
  .err { margin: 0; padding: 4px 10px; color: #ff8a80; white-space: pre-wrap; flex: none; }
  .body {
    margin: 0; padding: 6px 10px; overflow: auto; flex: 1; min-height: 60px;
    font: 12px/1.4 ui-monospace, 'DejaVu Sans Mono', monospace; color: #cfcfcf; white-space: pre-wrap; word-break: break-all;
  }
  .stderr { color: #e0b080; }
</style>
