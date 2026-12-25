import { useState } from 'react';
import { Highlight, type PrismTheme } from 'prism-react-renderer';
import Prism from 'prismjs';
import 'prismjs/components/prism-java';
import { Icon } from './Icon';
import { InlineText } from './InlineText';

export const questCodeTheme: PrismTheme = {
  plain: {
    color: '#e8ebf5',
    backgroundColor: 'transparent',
  },
  styles: [
    { types: ['comment', 'prolog', 'doctype', 'cdata'], style: { color: '#7d8ba9', fontStyle: 'italic' } },
    { types: ['punctuation'], style: { color: '#aeb8d2' } },
    { types: ['keyword', 'atrule', 'rule', 'important'], style: { color: '#c2a6ff' } },
    { types: ['class-name', 'maybe-class-name', 'builtin'], style: { color: '#ffd17a' } },
    { types: ['function', 'method'], style: { color: '#7ad9ff' } },
    { types: ['string', 'char', 'attr-value', 'regex'], style: { color: '#9be7b8' } },
    { types: ['number', 'boolean', 'constant', 'symbol'], style: { color: '#ff9dc0' } },
    { types: ['operator', 'entity', 'url', 'variable', 'annotation', 'namespace'], style: { color: '#e8ebf5' } },
  ],
};

function copyToClipboard(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text);
  return new Promise((resolve, reject) => {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      if (document.execCommand('copy')) resolve();
      else reject(new Error('copy failed'));
    } catch (error) {
      reject(error);
    } finally {
      textarea.remove();
    }
  });
}

export interface CodeBlockProps {
  code: string | string[];
  language?: string;
  filename?: string;
  caption?: string;
  showLineNumbers?: boolean;
  showCopy?: boolean;
  compact?: boolean;
  className?: string;
}

export function CodeBlock({
  code,
  language = 'java',
  filename,
  caption,
  showLineNumbers = true,
  showCopy = true,
  compact = false,
  className = '',
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const codeText = Array.isArray(code) ? code.join('\n') : code;
  const languageLabel = language === 'java' ? 'JAVA 8' : language.toUpperCase();

  const handleCopy = async () => {
    try {
      await copyToClipboard(codeText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className={`code-window ${compact ? 'code-window--compact' : ''} ${className}`.trim()}>
      <div className="code-head">
        <span className="code-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="code-file">
          <Icon name="file-code" size={14} />
          {filename ?? '代码片段'}
        </span>
        <span className="code-head-right">
          <span className="code-lang">{languageLabel}</span>
          {showCopy && (
            <button type="button" className="code-copy" onClick={handleCopy} aria-label="复制代码">
              <Icon name={copied ? 'check' : 'copy'} size={14} />
              <span>{copied ? '已复制' : '复制'}</span>
            </button>
          )}
        </span>
      </div>
      <Highlight prism={Prism} theme={questCodeTheme} code={codeText} language={language}>
        {({ className: preClass, style, tokens, getLineProps, getTokenProps }) => (
          <pre
            className={`code-pre ${preClass}`}
            style={{ ...style, backgroundColor: 'transparent' }}
            tabIndex={0}
            aria-label={filename ? `${filename} 代码` : '代码片段'}
          >
            {tokens.map((line, lineIndex) => {
              const lineProps = getLineProps({ line });
              return (
                <div {...lineProps} key={lineIndex} className={`code-line ${lineProps.className ?? ''}`}>
                  {showLineNumbers && (
                    <span className="code-ln" aria-hidden="true">
                      {String(lineIndex + 1).padStart(2, '0')}
                    </span>
                  )}
                  <span className="code-content">
                    {line.length === 0
                      ? '\u200b'
                      : line.map((token, tokenIndex) => (
                          <span {...getTokenProps({ token })} key={tokenIndex} />
                        ))}
                  </span>
                </div>
              );
            })}
          </pre>
        )}
      </Highlight>
      {caption && (
        <div className="code-caption">
          <InlineText text={caption} />
        </div>
      )}
    </div>
  );
}
