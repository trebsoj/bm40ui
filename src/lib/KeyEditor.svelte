<script lang="ts">
  import { allKeycodes, composeWithMods, isModifierCode, keycodeFromEvent } from './keycodes';
  import { applyKeycode, applyWrapper, isHighlighted, layerNumbers, parseWrapper, resolveTarget, withInner, type Target } from './inner';
  import { build, defaultParam, search, tabs, type Button } from './palette';

  interface Props {
    current: string;
    /** What the picker edits: the whole keycode or the inner argument of a wrapper key. */
    target: Target;
    ontarget: (t: Target) => void;
    /** Applies a keycode; resolves to an error message or ''. */
    onapply: (text: string) => Promise<string>;
  }
  let { current, target: wantedTarget, ontarget, onapply }: Props = $props();

  // Neutral start values: the effect below loads the real ones before first paint of any edit.
  let textValue = $state('');
  let capturing = $state(false);
  let error = $state('');
  let tabId = $state(tabs[0].id);
  let query = $state('');
  // Text typed under the TD / Any buttons; anything missing falls back to defaultParam().
  let params = $state<Record<string, string>>({});
  let held: string[] = [];
  let sawKey = false;

  // A different key (or a value changed from outside) resets the editor.
  $effect(() => {
    textValue = current;
    params = {};
    capturing = false;
    error = '';
  });

  const allCodes = allKeycodes.map((k) => k.code);
  const tab = $derived(tabs.find((t) => t.id === tabId) ?? tabs[0]);
  const hits = $derived(search(query));
  const searching = $derived(query.trim() !== '');

  const paramOf = (b: Button) => params[b.id] ?? defaultParam(b, current);

  const target = $derived(resolveTarget(wantedTarget, current));
  const wrapper = $derived(parseWrapper(current));
  // Inner layer number: the picker shows a row of layers instead of the tabs.
  const layerRow = $derived(target === 'inner' && wrapper?.kind === 'layer' && !searching);

  async function apply(text: string) {
    error = await onapply(text);
  }

  /** Applies text typed, captured or picked as a keycode: inner key when the target says so. */
  function applyChosen(text: string) {
    const r = applyKeycode(current, target, text);
    if (!r.inner) ontarget('outer');
    textValue = r.text;
    return apply(r.text);
  }

  /** Quick reset: replaces the whole keycode (also when the inner box was the target). */
  function reset(code: string) {
    ontarget('outer');
    textValue = code;
    return apply(code);
  }

  function setLayer(n: number) {
    const text = withInner(current, String(n));
    if (text) {
      textValue = text;
      apply(text);
    }
  }

  function press(b: Button) {
    if (b.kind === 'plain') {
      applyChosen(b.code);
    } else if (b.kind === 'wrap') {
      const text = applyWrapper(b, current);
      ontarget('outer');
      textValue = text;
      apply(text);
    } else {
      const r = build(b, paramOf(b));
      if (!r.ok) {
        error = r.error;
        return;
      }
      ontarget('outer');
      textValue = r.text;
      apply(r.text);
    }
  }

  function pickTab(id: string) {
    tabId = id;
    query = '';
    if (target === 'inner' && wrapper?.kind === 'layer') ontarget('outer');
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
    applyChosen(text);
  }

  function onkeyup(e: KeyboardEvent) {
    if (!capturing) return;
    e.preventDefault();
    // A lone modifier press-and-release means the modifier key itself.
    if (isModifierCode(e.code) && !sawKey && held.length === 1 && held[0] === e.code) {
      const kc = keycodeFromEvent(e.code);
      capturing = false;
      held = [];
      if (kc) applyChosen(kc);
    } else {
      held = held.filter((c) => c !== e.code);
    }
  }
</script>

<svelte:window {onkeydown} {onkeyup} />

{#snippet keybtn(b: Button)}
  {#if b.kind === 'plain'}
    <button class="pk" class:cur={isHighlighted(b, current, target)} title={b.title} onclick={() => press(b)}>{b.label}</button>
  {:else if b.kind === 'wrap'}
    <button class="pk wrap" class:cur={isHighlighted(b, current, target)} title={b.title} onclick={() => press(b)}>
      <span class="wl">{b.label}</span>
      <span class="dots" aria-hidden="true">...</span>
    </button>
  {:else}
    <div class="pp" title={b.title}>
      <button class="pk" class:cur={isHighlighted(b, current, target)} onclick={() => press(b)}>{b.label}</button>
      <input
        class="pin"
        aria-label="{b.label} parameter"
        placeholder={b.hint}
        spellcheck="false"
        value={paramOf(b)}
        oninput={(e) => (params[b.id] = e.currentTarget.value)}
        onkeydown={(e) => {
          if (e.key === 'Enter' && !capturing) press(b);
        }}
      />
    </div>
  {/if}
{/snippet}

<section class="editor">
  <div class="row">
    <label for="kc">KEY:</label>
    <input
      id="kc"
      list="kc-list"
      bind:value={textValue}
      spellcheck="false"
      onkeydown={(e) => {
        if (e.key === 'Enter' && !capturing) applyChosen(textValue);
      }}
    />
    <datalist id="kc-list">{#each allCodes as c}<option value={c}></option>{/each}</datalist>
    <button class="primary" onclick={() => applyChosen(textValue)}>Apply</button>
    <button class:rec={capturing} onclick={startCapture}>
      {capturing ? '● Press a key… (click to cancel)' : '⌨ Press a key'}
    </button>
    <button class="reset" title="KC_NO: no key (ignore this key)" onclick={() => reset('KC_NO')}>N/A</button>
    <button class="reset" title="KC_TRNS: transparent (use the next lowest non-transparent key)" onclick={() => reset('KC_TRNS')}>▽</button>
    {#if error}<span class="err">{error}</span>{/if}
  </div>

  <div class="tabs">
    {#each tabs as t}
      <button class:active={tabId === t.id && !searching} onclick={() => pickTab(t.id)}>{t.name}</button>
    {/each}
    <input class="search" placeholder="search" aria-label="Search keycodes" bind:value={query} />
  </div>
  <div class="palette">
    {#if layerRow && wrapper}
      <div class="sec">
        <h4>Layer for {wrapper.fn} — pick one, or click the key (outer part) to change the function</h4>
        <div class="grid">
          {#each layerNumbers as n}
            <button class="pk lay" class:cur={wrapper.inner === String(n)} title="Layer {n}" onclick={() => setLayer(n)}>{n}</button>
          {/each}
        </div>
      </div>
    {:else if searching}
      {#each hits as h}
        <div class="sec">
          <h4>{h.tab}{h.section ? ` › ${h.section}` : ''}</h4>
          <div class="grid">{#each h.buttons as b (b.id)}{@render keybtn(b)}{/each}</div>
        </div>
      {:else}
        <span class="hint">No keycodes match “{query}”. Type the code in the KEY box or use Quantum › Any.</span>
      {/each}
    {:else}
      {#each tab.sections as s}
        <div class="sec">
          {#if s.name}
            <h4>
              {s.name}
              {#if s.warning}<span class="warn" role="img" title={s.warning} aria-label={s.warning}>⚠</span>{/if}
            </h4>
          {/if}
          <div class="grid">{#each s.buttons as b (b.id)}{@render keybtn(b)}{/each}</div>
        </div>
      {/each}
    {/if}
  </div>
</section>

<style>
  .editor { margin-top: 16px; max-width: 100%; }
  .row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-bottom: 10px; }
  label { font-size: 13px; color: #bbb; display: inline-flex; gap: 6px; align-items: center; }
  input, button {
    font: inherit; background: #1d1d1d; color: #ddd; border: 1px solid #444; border-radius: 4px; padding: 5px 8px;
  }
  #kc { width: 260px; max-width: 100%; font-family: ui-monospace, monospace; }
  button { cursor: pointer; }
  button:hover { border-color: #4fc3f7; }
  .primary { background: #1565c0; border-color: #1565c0; color: #fff; }
  .rec { background: #8e1b1b; border-color: #c62828; color: #fff; }
  .err { color: #ff8a80; font-size: 13px; }
  .hint { color: #999; font-size: 13px; }
  .tabs { display: flex; gap: 2px; flex-wrap: wrap; align-items: end; border-bottom: 1px solid #444; }
  .tabs button { border: 1px solid #444; border-bottom: 0; border-radius: 4px 4px 0 0; background: #232323; color: #aaa; }
  .tabs button.active { background: #333; color: #fff; }
  .search { margin-left: auto; width: 160px; max-width: 100%; box-sizing: border-box; }
  .palette {
    padding: 4px 10px 12px; background: #1b1d21; border: 1px solid #444; border-top: 0; min-height: 80px;
    max-height: min(50vh, 440px); overflow-x: hidden; overflow-y: auto;
  }
  .sec h4 { margin: 12px 0 6px; font-size: 12px; font-weight: 600; letter-spacing: 0.02em; color: #9aa4b2; }
  .warn { color: #ffb300; cursor: help; margin-left: 4px; }
  .grid { display: flex; flex-wrap: wrap; gap: 4px; align-items: flex-start; }
  .pk { min-width: 44px; height: 38px; padding: 0 8px; white-space: nowrap; background: #0f1115; color: #e7e7e7; }
  .pk.cur { outline: 2px solid #f2c600; }
  .pk.wrap { display: flex; flex-direction: column; align-items: center; justify-content: space-between; gap: 2px; height: 46px; padding: 4px 6px 4px; }
  .wl { font-size: 13px; line-height: 1; }
  .dots {
    min-width: 28px; line-height: 10px; font-size: 11px; text-align: center; padding: 0 4px 4px;
    border: 1px solid #555; border-radius: 3px; background: #1a1d23; color: #aaa;
  }
  .pk.lay { min-width: 38px; padding: 0; }
  .pp { display: flex; flex-direction: column; gap: 2px; width: 78px; }
  .pp .pk { height: 30px; width: 100%; min-width: 0; padding: 0 4px; }
  .pin { width: 100%; box-sizing: border-box; height: 22px; padding: 0 4px; font-size: 11px; font-family: ui-monospace, monospace; }
</style>
