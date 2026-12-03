<script lang="ts">
  import { categories, composeWithMods, isModifierCode, keycodeFromEvent, type Keycode } from './keycodes';
  import { compose, draftFrom, emptyDraft, layerFns, mods, type Draft, type Kind } from './compose';

  interface Props {
    current: string;
    layerCount: number;
    /** Applies a keycode; resolves to an error message or ''. */
    onapply: (text: string) => Promise<string>;
  }
  let { current, layerCount, onapply }: Props = $props();

  // Neutral start values: the effect below loads the real ones before first paint of any edit.
  let draft = $state<Draft>(emptyDraft());
  let textValue = $state('');
  let capturing = $state(false);
  let error = $state('');
  let cat = $state(0);
  let query = $state('');
  let held: string[] = [];
  let sawKey = false;

  // A different key (or a value changed from outside) resets the composer.
  $effect(() => {
    draft = draftFrom(current);
    textValue = current;
    capturing = false;
    error = '';
  });

  const kinds: { value: Kind; label: string }[] = [
    { value: 'basic', label: 'Basic key' },
    { value: 'lt', label: 'Layer-tap  LT(layer, key)' },
    { value: 'modtap', label: 'Mod-tap  MOD_T(key)' },
    { value: 'chord', label: 'Modifier + key' },
    { value: 'layerfn', label: 'Layer  MO / TG / TO…' },
    { value: 'td', label: 'Tap dance  TD(name)' },
    { value: 'raw', label: 'Raw text' },
  ];
  const needsKey = (k: Kind) => k === 'basic' || k === 'lt' || k === 'modtap' || k === 'chord';
  const layers = $derived(Array.from({ length: Math.max(layerCount, 16) }, (_, i) => i));

  const shown = $derived.by((): Keycode[] => {
    const q = query.trim().toLowerCase();
    if (!q) return categories[cat].keys;
    return categories
      .flatMap((c) => c.keys)
      .filter((k) => `${k.code} ${k.label} ${k.title ?? ''}`.toLowerCase().includes(q));
  });

  const allCodes = categories.flatMap((c) => c.keys.map((k) => k.code));

  function preview() {
    textValue = compose(draft);
  }

  async function apply(text: string) {
    error = await onapply(text);
  }

  function pick(k: Keycode) {
    if (!needsKey(draft.kind)) draft.kind = 'basic';
    draft.base = k.code;
    preview();
    apply(textValue);
  }

  function toggleMod(m: string) {
    draft.mods = draft.mods.includes(m) ? draft.mods.filter((x) => x !== m) : [...draft.mods, m];
    preview();
  }

  function startCapture() {
    held = [];
    sawKey = false;
    capturing = !capturing;
  }

  function onkeydown(e: KeyboardEvent) {
    if (!capturing) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;
    if (isModifierCode(e.code)) {
      if (!held.includes(e.code)) held.push(e.code);
      return;
    }
    const kc = keycodeFromEvent(e.code);
    if (!kc) {
      error = `Unsupported key: ${e.code}`;
      return;
    }
    sawKey = true;
    capturing = false;
    const text = composeWithMods(held, kc);
    held = [];
    textValue = text;
    apply(text);
  }

  function onkeyup(e: KeyboardEvent) {
    if (!capturing) return;
    e.preventDefault();
    // A lone modifier press-and-release means the modifier key itself.
    if (isModifierCode(e.code) && !sawKey && held.length === 1 && held[0] === e.code) {
      const kc = keycodeFromEvent(e.code);
      capturing = false;
      held = [];
      if (kc) {
        textValue = kc;
        apply(kc);
      }
    } else {
      held = held.filter((c) => c !== e.code);
    }
  }
</script>

<svelte:window {onkeydown} {onkeyup} />

<section class="editor">
  <div class="row">
    <label for="kc">KEY:</label>
    <input
      id="kc"
      list="kc-list"
      bind:value={textValue}
      spellcheck="false"
      onkeydown={(e) => {
        if (e.key === 'Enter' && !capturing) apply(textValue);
      }}
    />
    <datalist id="kc-list">{#each allCodes as c}<option value={c}></option>{/each}</datalist>
    <button class="primary" onclick={() => apply(textValue)}>Apply</button>
    <button class:rec={capturing} onclick={startCapture}>
      {capturing ? '● Press a key… (click to cancel)' : '⌨ Press a key'}
    </button>
    {#if error}<span class="err">{error}</span>{/if}
  </div>

  <div class="row compose">
    <select bind:value={draft.kind} onchange={preview}>
      {#each kinds as k}<option value={k.value}>{k.label}</option>{/each}
    </select>
    {#if draft.kind === 'lt' || draft.kind === 'layerfn'}
      {#if draft.kind === 'layerfn'}
        <select bind:value={draft.layerFn} onchange={preview}>{#each layerFns as f}<option>{f}</option>{/each}</select>
      {/if}
      <label>layer
        <select bind:value={draft.layer} onchange={preview}>{#each layers as n}<option value={n}>{n}</option>{/each}</select>
      </label>
    {/if}
    {#if draft.kind === 'modtap'}
      <label>hold
        <select bind:value={draft.mod} onchange={preview}>{#each mods as m}<option>{m}</option>{/each}</select>
      </label>
    {/if}
    {#if draft.kind === 'chord'}
      {#each mods as m}
        <label class="chk"><input type="checkbox" checked={draft.mods.includes(m)} onchange={() => toggleMod(m)} />{m}</label>
      {/each}
    {/if}
    {#if draft.kind === 'td'}
      <input placeholder="TD_NAME" bind:value={draft.td} oninput={preview} />
    {/if}
    {#if draft.kind === 'raw'}
      <input class="wide" placeholder="any C expression" bind:value={draft.raw} oninput={preview} />
    {/if}
    {#if needsKey(draft.kind)}<span class="hint">key: <b>{draft.base}</b> (pick it below)</span>{/if}
  </div>

  <div class="tabs">
    {#each categories as c, i}
      <button class:active={cat === i && !query} onclick={() => { cat = i; query = ''; }}>{c.name}</button>
    {/each}
    <input class="search" placeholder="search" bind:value={query} />
  </div>
  <div class="palette">
    {#each shown as k (k.code)}
      <button class="pk" class:cur={k.code === draft.base} title="{k.code}{k.title ? ' — ' + k.title : ''}" onclick={() => pick(k)}>
        {k.label || '∅'}
      </button>
    {:else}
      <span class="hint">No keycodes match “{query}”. Type the code in the KEY box instead.</span>
    {/each}
  </div>
</section>

<style>
  .editor { margin-top: 16px; max-width: 900px; }
  .row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-bottom: 10px; }
  label { font-size: 13px; color: #bbb; display: inline-flex; gap: 6px; align-items: center; }
  input, select, button {
    font: inherit; background: #1d1d1d; color: #ddd; border: 1px solid #444; border-radius: 4px; padding: 5px 8px;
  }
  /* WebKitGTK paints native selects with the light GTK theme: draw them ourselves. */
  select {
    appearance: none; -webkit-appearance: none; padding-right: 26px; color-scheme: dark;
    background-image: linear-gradient(45deg, transparent 50%, #aaa 50%), linear-gradient(135deg, #aaa 50%, transparent 50%);
    background-position: calc(100% - 14px) 55%, calc(100% - 9px) 55%;
    background-size: 5px 5px, 5px 5px; background-repeat: no-repeat;
  }
  select option { background: #1d1d1d; color: #ddd; }
  #kc { width: 260px; font-family: ui-monospace, monospace; }
  .wide { width: 280px; }
  button { cursor: pointer; }
  button:hover { border-color: #4fc3f7; }
  .primary { background: #1565c0; border-color: #1565c0; color: #fff; }
  .rec { background: #8e1b1b; border-color: #c62828; color: #fff; }
  .err { color: #ff8a80; font-size: 13px; }
  .hint { color: #999; font-size: 13px; }
  .chk { gap: 3px; }
  .chk input { padding: 0; }
  .tabs { display: flex; gap: 2px; flex-wrap: wrap; align-items: end; border-bottom: 1px solid #444; }
  .tabs button { border: 1px solid #444; border-bottom: 0; border-radius: 4px 4px 0 0; background: #232323; color: #aaa; }
  .tabs button.active { background: #333; color: #fff; }
  .search { margin-left: auto; width: 140px; }
  .palette {
    display: flex; flex-wrap: wrap; gap: 4px; padding: 10px; background: #1b1d21; border: 1px solid #444;
    border-top: 0; min-height: 60px; max-height: 240px; overflow: auto;
  }
  .pk { min-width: 42px; height: 40px; background: #0f1115; color: #e7e7e7; }
  .pk.cur { outline: 2px solid #f2c600; }
</style>
