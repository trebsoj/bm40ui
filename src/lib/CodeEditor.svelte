<script lang="ts">
  import { onMount } from 'svelte';
  import { basicSetup } from 'codemirror';
  import { EditorView } from '@codemirror/view';
  import { StreamLanguage } from '@codemirror/language';
  import { cpp } from '@codemirror/lang-cpp';
  import { shell } from '@codemirror/legacy-modes/mode/shell';
  import { oneDark } from '@codemirror/theme-one-dark';
  import type { Extension } from '@codemirror/state';
  import { langKind } from './editorLang';
  import { project } from './project.svelte';

  let { name }: { name: string } = $props();

  let host: HTMLDivElement;
  let view: EditorView | undefined;
  let syncing = false;

  function language(file: string): Extension {
    const kind = langKind(file);
    if (kind === 'cpp') return cpp();
    if (kind === 'shell') return StreamLanguage.define(shell);
    return [];
  }

  onMount(() => {
    view = new EditorView({
      parent: host,
      doc: project.text[name] ?? '',
      extensions: [
        basicSetup,
        oneDark,
        language(name),
        EditorView.theme({ '&': { height: '100%' }, '.cm-scroller': { overflow: 'auto' } }),
        EditorView.updateListener.of((u) => {
          if (u.docChanged && !syncing) project.setText(name, u.state.doc.toString());
        }),
      ],
    });
    return () => view?.destroy();
  });

  // Keep the editor in sync when the store text changes from outside (e.g. a key edited in the visual view).
  $effect(() => {
    const next = project.text[name] ?? '';
    if (view && view.state.doc.toString() !== next) {
      syncing = true;
      try {
        view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: next } });
      } finally {
        syncing = false;
      }
    }
  });
</script>

<div class="code" bind:this={host} data-file={name}></div>

<style>
  .code { height: 100%; min-height: 0; border-radius: 4px; overflow: hidden; }
</style>
