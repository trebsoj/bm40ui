<script lang="ts">
  import { describeKey } from './labels';
  import type { KeyGeom, KeySlot } from './api';

  interface Props {
    geometry: KeyGeom[];
    keys: KeySlot[];
    selected: number | null;
    onselect: (index: number) => void;
    unit?: number;
  }
  let { geometry, keys, selected, onselect, unit: maxUnit = 120 }: Props = $props();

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
    {@const v = describeKey(keys[i]?.text ?? 'KC_NO')}
    <button
      class="cap {v.kind}"
      class:selected={selected === i}
      style="left:{g.x * unit + 8}px;top:{g.y * unit + 8}px;width:{g.w * unit - gap}px;height:{g.h * unit - gap}px"
      title={keys[i]?.text}
      onclick={() => onselect(i)}
    >
      {#if v.sub}<span class="sub">{v.sub}</span>{/if}
      <span class="main" class:long={v.main.length > 4} class:glyph={v.main.length === 1 && !/[A-Za-z0-9]/.test(v.main)}>{v.main}</span>
    </button>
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
