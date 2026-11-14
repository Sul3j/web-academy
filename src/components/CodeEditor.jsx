import { useMemo } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { vscodeDark } from '@uiw/codemirror-theme-vscode';
import { javascript } from '@codemirror/lang-javascript';
import { php } from '@codemirror/lang-php';
import { html } from '@codemirror/lang-html';
import { sql } from '@codemirror/lang-sql';
import { keymap, EditorView } from '@codemirror/view';
import { Prec } from '@codemirror/state';

const LANGS = {
  js: () => javascript(),
  javascript: () => javascript(),
  php: () => php(),
  html: () => html(),
  css: () => html(),
  sql: () => sql(),
};

export default function CodeEditor({ value, onChange, lang = 'js', readOnly = false, onRun, minHeight, maxHeight, height, className = '' }) {
  const extensions = useMemo(() => {
    const ext = [EditorView.lineWrapping];
    const l = LANGS[lang];
    if (l) ext.push(l());
    if (onRun) ext.push(Prec.highest(keymap.of([{ key: 'Mod-Enter', run: () => { onRun(); return true; } }])));
    return ext;
  }, [lang, onRun]);
  return (
    <CodeMirror
      className={className}
      value={value}
      onChange={onChange}
      theme={vscodeDark}
      extensions={extensions}
      editable={!readOnly}
      readOnly={readOnly}
      minHeight={height ? undefined : minHeight}
      maxHeight={maxHeight}
      height={height}
      basicSetup={{ lineNumbers: !readOnly || value.split('\n').length > 3, foldGutter: false, highlightActiveLine: !readOnly, highlightActiveLineGutter: !readOnly, autocompletion: !readOnly, tabSize: 4 }}
    />
  );
}
