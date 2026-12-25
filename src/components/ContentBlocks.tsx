import type { CSSProperties } from 'react';
import type { Block } from '../lib/types';
import { CodeBlock } from './CodeBlock';
import { Icon } from './Icon';
import { InlineText } from './InlineText';

const calloutIcons: Record<string, string> = {
  info: 'info',
  tip: 'lightbulb',
  warn: 'alert-triangle',
  success: 'check-circle',
};

function Flow({ block }: { block: Extract<Block, { type: 'flow' }> }) {
  return (
    <div className="flow-block">
      {block.title && <div className="block-label">{block.title}</div>}
      <div className="flow-track" style={{ '--flow-count': block.steps.length } as CSSProperties}>
        {block.steps.map((step, index) => (
          <div className="flow-step" key={`${step.title}-${index}`}>
            <div className="flow-step-top">
              <span className="flow-icon">
                <Icon name={step.icon} size={20} />
              </span>
              {index < block.steps.length - 1 && <span className="flow-connector" aria-hidden="true" />}
            </div>
            <strong>{step.title}</strong>
            <span>{step.subtitle}</span>
          </div>
        ))}
      </div>
      {block.caption && (
        <p className="flow-caption">
          <InlineText text={block.caption} />
        </p>
      )}
    </div>
  );
}

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case 'paragraph':
      return (
        <p className={`prose-p ${block.lead ? 'prose-lead' : ''}`}>
          <InlineText text={block.text} />
        </p>
      );
    case 'heading':
      return (
        <h3 id={block.anchor} className="prose-heading">
          {block.text}
        </h3>
      );
    case 'list': {
      const Tag = block.ordered ? 'ol' : 'ul';
      return (
        <Tag className={`prose-list ${block.ordered ? 'prose-list--ordered' : ''}`}>
          {block.items.map((item, index) => (
            <li key={index}>
              {block.ordered && <span className="list-index">{index + 1}</span>}
              <span>
                <InlineText text={item} />
              </span>
            </li>
          ))}
        </Tag>
      );
    }
    case 'code':
      return (
        <CodeBlock
          code={block.code}
          filename={block.filename}
          language={block.language}
          caption={block.caption}
        />
      );
    case 'terminal':
      return (
        <div className="code-window terminal-window">
          <div className="code-head">
            <span className="code-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="code-file">
              <Icon name="terminal" size={14} />
              {block.title ?? '终端'}
            </span>
            <span className="code-lang">SHELL</span>
          </div>
          <div className="terminal-body">
            {block.transcript.map((entry, index) => {
              if (entry.kind === 'command') {
                return (
                  <div className="terminal-line" key={index}>
                    <span className="terminal-prompt">$</span>
                    <span>{entry.text}</span>
                  </div>
                );
              }
              if (entry.kind === 'comment') {
                return (
                  <div className="terminal-line terminal-comment" key={index}>
                    # {entry.text}
                  </div>
                );
              }
              return (
                <div className="terminal-output" key={index}>
                  {entry.lines.map((line, lineIndex) => (
                    <div className="terminal-line" key={lineIndex}>
                      {line}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      );
    case 'callout':
      return (
        <aside className={`callout callout--${block.tone}`}>
          <span className="callout-icon">
            <Icon name={calloutIcons[block.tone] ?? 'info'} size={20} />
          </span>
          <div className="callout-body">
            <div className="callout-head">
              {block.badge && <span className="supplement-tag">{block.badge}</span>}
              {block.title && <strong>{block.title}</strong>}
            </div>
            <p>
              <InlineText text={block.text} />
            </p>
          </div>
        </aside>
      );
    case 'flow':
      return <Flow block={block} />;
    case 'anatomy':
      return (
        <div className="anatomy-block">
          {block.title && <div className="block-label">{block.title}</div>}
          <div className="anatomy-list">
            {block.items.map((item, index) => (
              <div className="anatomy-item" key={item.token}>
                <span className="anatomy-number">{String(index + 1).padStart(2, '0')}</span>
                <div className="anatomy-token">
                  <code>{item.token}</code>
                  <span>{item.label}</span>
                </div>
                <p>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      );
    case 'table':
      return (
        <figure className="table-block">
          <div className="table-scroll">
            <table className="prose-table">
              <thead>
                <tr>
                  {block.headers.map((header) => (
                    <th key={header} scope="col">
                      <InlineText text={header} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, rowIndex) => (
                  <tr key={rowIndex}>
                    {row.map((cell, cellIndex) => (
                      <td key={cellIndex}>
                        <InlineText text={cell} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {block.caption && (
            <figcaption>
              <InlineText text={block.caption} />
            </figcaption>
          )}
        </figure>
      );
    case 'pitfalls':
      return (
        <div className="pitfall-block">
          {block.title && <div className="block-label">{block.title}</div>}
          <div className="pitfall-grid">
            {block.items.map((item) => (
              <article className="pitfall-card" key={item.title}>
                <div className="pitfall-head">
                  <span className="pitfall-icon">
                    <Icon name={item.icon} size={19} />
                  </span>
                  <h4>{item.title}</h4>
                </div>
                <p>
                  <InlineText text={item.text} />
                </p>
                <div className="pitfall-fix">
                  <Icon name="wrench" size={15} />
                  <span>
                    <InlineText text={item.fix} />
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      );
    case 'takeaways':
      return (
        <div className="takeaway-block">
          {block.title && <div className="block-label">{block.title}</div>}
          <div className="takeaway-list">
            {block.items.map((item, index) => (
              <div className="takeaway-item" key={index}>
                <span className="takeaway-check">
                  <Icon name="check" size={15} strokeWidth={2.6} />
                </span>
                <p>
                  <InlineText text={item} />
                </p>
              </div>
            ))}
          </div>
        </div>
      );
    case 'quote':
      return (
        <blockquote className="prose-quote">
          <span className="prose-quote-mark" aria-hidden="true">
            “
          </span>
          <p>{block.text}</p>
          {block.source && <footer>{block.source}</footer>}
        </blockquote>
      );
    default:
      return null;
  }
}

export function BlockList({ blocks }: { blocks: Block[] }) {
  return (
    <div className="prose">
      {blocks.map((block, index) => (
        <BlockView block={block} key={index} />
      ))}
    </div>
  );
}
