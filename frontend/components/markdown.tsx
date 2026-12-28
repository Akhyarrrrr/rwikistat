'use client';

import type { Element } from 'hast';
import { useMemo } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { RCell } from './r-cell';

function codeOf(pre: Element | undefined): { language: string | undefined; text: string } | null {
  const code = pre?.children[0];
  if (code?.type !== 'element' || code.tagName !== 'code') return null;
  const className = code.properties.className;
  const language = Array.isArray(className) ? String(className[0]).replace('language-', '').toLowerCase() : undefined;
  const text = code.children.map((child) => (child.type === 'text' ? child.value : '')).join('');
  return { language, text: text.replace(/\n$/, '') };
}

function componentsFor(blockLabel: string): Components {
  return {
    // ```r blocks become runnable cells; other blocks are data or output, shown as plain text.
    pre({ node, children }) {
      const block = codeOf(node);
      if (block?.language === 'r') return <RCell code={block.text} />;
      if (block) {
        return (
          <figure className="not-prose my-4 overflow-hidden rounded-xl border border-line">
            <figcaption className="border-b border-line bg-paper px-3 py-1.5 text-xs font-semibold text-muted">{blockLabel}</figcaption>
            <pre className="overflow-x-auto bg-white px-4 py-3 font-mono text-[13px] leading-relaxed text-ink">{block.text}</pre>
          </figure>
        );
      }
      return <pre>{children}</pre>;
    },
    img({ src, alt }) {
      return <img src={typeof src === 'string' ? src : undefined} alt={alt && alt !== 'image' ? alt : ''} loading="lazy" />;
    },
    a({ href, children }) {
      const external = href?.startsWith('http');
      return <a href={href} target={external ? '_blank' : undefined} rel={external ? 'noreferrer' : undefined}>{children}</a>;
    },
  };
}

/** `blockLabel` names non-R code blocks: data or output in the book, or plain text in a tutor answer. */
export function Markdown({ text, blockLabel = 'Dari buku' }: { text: string; blockLabel?: string }) {
  const components = useMemo(() => componentsFor(blockLabel), [blockLabel]);
  return (
    <div className="book">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>{text}</ReactMarkdown>
    </div>
  );
}
