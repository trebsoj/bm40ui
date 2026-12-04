<script lang="ts">
  import { onMount } from 'svelte';
  import Keyboard from '$lib/Keyboard.svelte';
  import KeyEditor from '$lib/KeyEditor.svelte';
  import CodeEditor from '$lib/CodeEditor.svelte';
  import OutputPanel from '$lib/OutputPanel.svelte';
  import { resolveTarget, type Target } from '$lib/inner';
  import { FILES, project } from '$lib/project.svelte';
  import { qmk } from '$lib/qmk.svelte';

  let layer = $state(0);
  let selected = $state<number | null>(null);
  // What the picker edits on the selected key: the whole keycode or the inner part of a wrapper key.
  let target = $state<Target>('outer');
  let tab = $state<string>('keymap.c');
  let mode = $state<'visual' | 'code'>('visual');
  let status = $state('');
  let confirmFlash = $state(false);

  onMount(() => {
    project.load();
    qmk.init();
  });

  function flash() {
    confirmFlash = false;
    qmk.run('flash');
  }

  const layers = $derived(project.keymap?.layers ?? []);
  const used = $derived(layers.map((l) => l.keys.some((k) => k.text !== 'KC_TRNS' && k.text !== 'KC_NO')));
  const layerNums = Array.from({ length: 16 }, (_, i) => i);
  const current = $derived(layers[Math.min(layer, layers.length - 1)]);
  const selectedText = $derived(selected !== null ? current?.keys[selected]?.text : undefined);
  const activeTarget = $derived(resolveTarget(target, selectedText ?? ''));

  // The inner target ends when the key stops being a wrapper (or nothing is selected).
  $effect(() => {
    if (activeTarget === 'outer') target = 'outer';
  });

  function select(i: number, inner = false) {
    selected = i;
    target = inner ? 'inner' : 'outer';
  }

  async function save() {
    status = await project.save(tab);
    if (!status) status = `Saved ${tab}`;
  }

  function onkeydown(e: KeyboardEvent) {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      save();
    } else if (e.key === 'Escape' && confirmFlash) {
      confirmFlash = false;
    }
  }
</script>

<svelte:window {onkeydown} />

<div class="app">
<header>
  <nav>
    {#each FILES as t}
      <button class:active={tab === t} onclick={() => (tab = t)}>
        {t}{#if project.dirty(t)}<span class="dot" title="unsaved changes">●</span>{/if}
      </button>
    {/each}
  </nav>
  <div class="actions">
    {#if tab === 'keymap.c'}
      <div class="seg" role="group" aria-label="keymap.c view">
        <button class:on={mode === 'visual'} onclick={() => (mode = 'visual')}>Visual</button>
        <button class:on={mode === 'code'} onclick={() => (mode = 'code')}>Code</button>
      </div>
    {/if}
    <span class="status">{status}</span>
    <button disabled={!project.dirty(tab)} onclick={save}>Save</button>
    <span class="sep"></span>
    <button data-action="compile" disabled={!project.loaded || qmk.running || confirmFlash} onclick={() => qmk.run('compile')}>Compile</button>
    <button data-action="flash" disabled={!project.loaded || qmk.running || confirmFlash} onclick={() => (confirmFlash = true)}>Flash</button>
    {#if qmk.running}
      <button class="danger" data-action="cancel-job" onclick={() => qmk.cancel()}>Cancel</button>
    {/if}
  </div>
</header>
{#if confirmFlash && !qmk.running}
  <div class="confirm" role="alertdialog" aria-label="Confirm flash">
    <span class="warn">Flash keyboard? It must be in DFU/bootloader mode.</span>
    <button class="danger" data-action="flash-yes" onclick={flash}>Yes</button>
    <button data-action="flash-no" onclick={() => (confirmFlash = false)}>Cancel</button>
  </div>
{/if}

<main class:full={project.loaded && (tab !== 'keymap.c' || mode === 'code')}>
  {#if project.needsSetup}
    <section class="setup">
      <p>No keymap folder is configured. Choose the QMK keymap directory to edit
        (<code>&lt;qmk root&gt;/keyboards/&lt;keyboard&gt;/keymaps/&lt;name&gt;</code>).</p>
      <button data-action="choose-dir" onclick={() => project.chooseDir()}>Choose folder…</button>
      <p class="hint">It is remembered for next time. Setting BM40UI_KEYMAP_DIR overrides it.</p>
    </section>
  {:else if project.error}
    <p class="err">{project.error}</p>
  {:else if !project.loaded}
    <p>Loading…</p>
  {:else if tab === 'keymap.c' && mode === 'code'}
    {#if project.parseError}
      <p class="err parse">keymap.c does not parse; the visual view keeps the last valid keymap.<br />{project.parseError}</p>
    {/if}
    <div class="fill"><CodeEditor name="keymap.c" /></div>
  {:else if tab === 'keymap.c' && current}
    {#if project.parseError}
      <p class="err parse">keymap.c has a syntax error, showing the last valid keymap. Fix it in the Code view.<br />{project.parseError}</p>
    {/if}
    <section class="view">
      <div class="lyr" role="group" aria-label="Layer">
        <span class="lyr-title">LAYER:</span>
        {#each layerNums as n}
          <button
            class="lbtn"
            class:on={layer === n}
            class:used={used[n]}
            disabled={n >= layers.length}
            onclick={() => { layer = n; selected = null; target = 'outer'; }}>{n}</button>
        {/each}
      </div>
      <div>
        <Keyboard geometry={project.geometry} keys={current.keys} {selected} target={activeTarget} onselect={select} />
        <p class="count">{current.keys.length} Keys</p>
        {#if selected !== null && current.keys[selected]}
          <KeyEditor
            current={current.keys[selected].text}
            target={activeTarget}
            ontarget={(t) => (target = t)}
            onapply={(text) => project.applyKey(layer, selected!, text)}
          />
        {:else}
          <p class="hint">Select a key to edit it: type a keycode, press the key, or pick it from the palette.</p>
        {/if}
      </div>
    </section>
  {:else if tab !== 'keymap.c'}
    <div class="fill"><CodeEditor name={tab} /></div>
  {/if}
</main>
<OutputPanel />
</div>

<style>
  :global(html) { color-scheme: dark; }
  :global(body) { margin: 0; background: #2b2b2b; color: #ddd; font-family: system-ui, sans-serif; }
  header { display: flex; justify-content: space-between; align-items: center; background: #1d1d1d; padding: 0 8px; }
  nav button {
    background: none; border: 0; color: #aaa; padding: 10px 16px; cursor: pointer; font: inherit;
    border-bottom: 2px solid transparent;
  }
  nav button.active { color: #fff; border-bottom-color: #4fc3f7; }
  .dot { color: #f2c600; margin-left: 6px; font-size: 10px; }
  .actions { display: flex; align-items: center; gap: 10px; }
  .actions button {
    font: inherit; background: #1565c0; color: #fff; border: 0; border-radius: 4px; padding: 5px 14px; cursor: pointer;
  }
  .actions button:disabled { background: #333; color: #777; cursor: default; }
  .status { color: #9ccc65; font-size: 13px; }
  .sep { width: 1px; height: 22px; background: #444; }
  .warn { color: #ffb300; font-size: 13px; }
  .actions button.danger { background: #c62828; }
  .confirm { flex: none; display: flex; align-items: center; justify-content: flex-end; gap: 10px; background: #2a2412; border-bottom: 1px solid #5a4a10; padding: 6px 12px; }
  .confirm button { font: inherit; background: #1565c0; color: #fff; border: 0; border-radius: 4px; padding: 5px 14px; cursor: pointer; }
  .confirm button.danger { background: #c62828; }
  header { flex-wrap: wrap; }
  .app { display: flex; flex-direction: column; height: 100vh; }
  header { flex: none; }
  main { padding: 16px; flex: 1; min-height: 0; overflow: auto; }
  main.full { display: flex; flex-direction: column; overflow: hidden; }
  .fill { flex: 1; min-height: 0; }
  .parse { margin: 0 0 12px; }
  .seg { display: flex; }
  .actions .seg button { background: #333; color: #aaa; border-radius: 0; }
  .actions .seg button:first-child { border-radius: 4px 0 0 4px; }
  .actions .seg button:last-child { border-radius: 0 4px 4px 0; }
  .actions .seg button.on { background: #4fc3f7; color: #111; }
  .view { display: flex; flex-direction: column; gap: 16px; }
  .view > div { min-width: 0; }
  .lyr { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .lyr-title { font-size: 14px; font-weight: 700; margin-right: 4px; }
  .lbtn {
    display: block; width: 34px; height: 34px; border-radius: 50%;
    border: 0; background: #444; color: #999; cursor: pointer; font: inherit;
  }
  .lbtn.used { color: #fff; font-weight: 700; }
  .lbtn.on { background: #2e7d32; color: #fff; }
  .lbtn:disabled { opacity: 0.35; cursor: default; }
  .count { text-align: right; color: #aaa; margin: 6px 0 0; }
  .hint { color: #999; margin-top: 20px; }
  .err { color: #ff8a80; white-space: pre-wrap; }
  .setup { max-width: 36rem; margin: 3rem auto; display: grid; gap: 1rem; justify-items: start; }
  .setup .hint { opacity: 0.7; font-size: 0.9em; }
</style>
