import type { ReactNode } from 'react';

/**
 * Tiny inline formatter for authored content: `code` and **strong**.
 * Everything else stays plain text, so content JSON is never treated as HTML.
 */
export function InlineText({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  const pattern = /`([^`]+)`|\*\*([^*]+)\*\*/g;
  let cursor = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > cursor) parts.push(text.slice(cursor, match.index));
    if (match[1] !== undefined) {
      parts.push(
        <code className="inline-code" key={`code-${key++}`}>
          {match[1]}
        </code>,
      );
    } else {
      parts.push(<strong key={`strong-${key++}`}>{match[2]}</strong>);
    }
    cursor = match.index + match[0].length;
  }
  if (cursor < text.length) parts.push(text.slice(cursor));
  return <>{parts}</>;
}
