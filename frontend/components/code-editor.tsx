'use client';

import { StreamLanguage } from '@codemirror/language';
import { r } from '@codemirror/legacy-modes/mode/r';
import CodeMirror, { EditorView, keymap, Prec } from '@uiw/react-codemirror';
import { useMemo } from 'react';

const consoleTheme = EditorView.theme({
  '&': { backgroundColor: 'var(--color-console)', fontSize: '14px' },
  '.cm-gutters': { backgroundColor: 'var(--color-console)', border: 'none', color: '#5d7c78' },
  '.cm-content': { fontFamily: 'var(--font-mono)', padding: '12px 0' },
  '&.cm-focused': { outline: 'none' },
}, { dark: true });

type Props = { value: string; onChange: (value: string) => void; onRun: () => void; minHeight?: string; label: string };

/** R code editor. Ctrl/Cmd + Enter runs the code. */
export function CodeEditor({ value, onChange, onRun, minHeight, label }: Props) {
  const extensions = useMemo(() => [
    StreamLanguage.define(r),
    consoleTheme,
    EditorView.contentAttributes.of({ 'aria-label': label }),
    Prec.highest(keymap.of([{ key: 'Mod-Enter', run: () => { onRun(); return true; } }])),
  ], [onRun, label]);

  return (
    <CodeMirror
      value={value}
      onChange={onChange}
      theme="dark"
      extensions={extensions}
      minHeight={minHeight}
      basicSetup={{ foldGutter: false, highlightActiveLine: false, highlightActiveLineGutter: false }}
    />
  );
}
