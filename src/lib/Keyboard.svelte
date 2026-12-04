<script lang="ts">
  import { wrapperView, type Target } from './inner';
  import { describeKey } from './labels';
  import type { KeyGeom, KeySlot } from './api';

  interface Props {
    geometry: KeyGeom[];
    keys: KeySlot[];
    selected: number | null;
    /** Edit target of the selected key: its outer part or the inner box of a wrapper key. */
    target?: Target;
    /** `inner` is true when the inner box was clicked. */
    onselect: (index: number, inner?: boolean) => void;
    unit?: number;
  }
  let { geometry, keys, selected, target = 'outer', onselect, unit: maxUnit = 120 }: Props = $props();

  let avail = $state(0);

  const gap = 4;
  const cols = $derived(Math.max(...geometry.map((g) => g.x + g.w)));
  // Shrink the keys so the whole board fits the available width (and grow up to maxUnit).
  const unit = $derived(avail > 0 ? Math.max(28, Math.min(maxUnit, (avail - 16) / cols)) : maxUnit);
  const width = $derived(cols * unit);
  const height = $derived(Math.max(...geometry.map((g) => g.y + g.h)) * unit);
</script>

<div class="fit" bind:clientWidth={avail}>
<div class="board" style="width:{width + 16}px;height:{height + 16}px;--s:{unit / 60}">
  {#each geometry as g, i (i)}
    {@const text = keys[i]?.text ?? 'KC_NO'}
    {@const v = describeKey(text)}
    {@const w = wrapperView(text)}
    <div
      class="cap {v.kind}"
      class:selected={selected === i}
      style="left:{g.x * unit + 8}px;top:{g.y * unit + 8}px;width:{g.w * unit - gap}px;height:{g.h * unit - gap}px"
    >
      <button class="hit" title={keys[i]?.text} aria-label={keys[i]?.text} onclick={() => onselect(i)}></button>
      {#if w}
        <span class="sub">{w.top}</span>
        <button
          class="inner"
          class:target={selected === i && target === 'inner'}
          title="Edit the inner {w.kind === 'layer' ? 'layer' : 'key'} of {keys[i]?.text}"
          aria-label="Inner {w.kind === 'layer' ? 'layer' : 'key'}: {w.inner}"
          onclick={() => onselect(i, true)}
        >{w.inner}</button>
      {:else}
        {#if v.sub}<span class="sub">{v.sub}</span>{/if}
        <span class="main" class:long={v.main.length > 4} class:glyph={v.main.length === 1 && !/[A-Za-z0-9]/.test(v.main)}>{v.main}</span>
      {/if}
    </div>
  {/each}
</div>
</div>

<style>
  .fit { width: 100%; min-width: 0; }
  .board { position: relative; background: #3a3a34; border-radius: 6px; }
  .cap {
    position: absolute; box-sizing: border-box; display: flex; flex-direction: column;
    align-items: center; justify-content: center; border-radius: 5px; cursor: pointer;
    border: 1px solid #1a2a55; background: #001244; color: #f2c600; font: inherit; padding: 2px;
  }
  .cap:hover { filter: brightness(1.4); }
  /* The whole key is the click area; labels sit above it and let clicks through. */
  .hit { position: absolute; inset: 0; border: 0; padding: 0; background: none; border-radius: inherit; cursor: pointer; }
  .cap > span { position: relative; pointer-events: none; }
  .inner {
    position: relative; box-sizing: border-box; max-width: 100%; min-width: 55%;
    font: inherit; font-size: calc(12px * var(--s)); line-height: 1; padding: calc(2px * var(--s)) calc(4px * var(--s));
    background: rgba(0, 0, 0, 0.35); color: inherit; border: 1px solid currentColor; border-radius: 3px; cursor: pointer;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .inner.target { outline: 2px solid #43a047; outline-offset: 1px; }
  .cap.selected { outline: 2px solid #4fc3f7; outline-offset: 1px; filter: brightness(1.3); }
  .main { font-size: calc(18px * var(--s)); line-height: 1; }
  .main.long { font-size: calc(12px * var(--s)); }
  .main.glyph { font-size: calc(26px * var(--s)); }
  .sub { font-size: calc(10px * var(--s)); line-height: 1; color: #9cc; margin-bottom: 2px; }
  .trans { background: #20242c; border-color: #2a2f3a; color: #667; }
  .none { background: #14161b; border-color: #1c1f27; }
  .layer { background: #0d3a2b; border-color: #17624a; color: #7de0b0; }
  .layertap { background: #2b1052; border-color: #4a2a80; }
  .modtap { background: #3a2a05; border-color: #6b4f10; }
  .chord { background: #052a44; border-color: #0f5a8c; color: #8fd6ff; }
  .tapdance { background: #4a1020; border-color: #86243d; color: #ff9db3; }
  .other { background: #333; color: #ddd; }
</style>
