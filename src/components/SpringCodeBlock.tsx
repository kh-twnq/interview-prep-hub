import React, { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';

export interface SpringCodeBlockProps {
  code: string;
  lang?: string;
  label?: string;
  variant?: 'default' | 'good' | 'bad';
  compact?: boolean;
}

type TokenKind =
  | 'plain'
  | 'comment'
  | 'string'
  | 'annotation'
  | 'keyword'
  | 'type'
  | 'number'
  | 'property';

interface CodeToken {
  kind: TokenKind;
  text: string;
}

const JAVA_TS_KEYWORDS = new Set([
  'abstract', 'assert', 'async', 'await', 'boolean', 'break', 'byte', 'case', 'catch',
  'char', 'class', 'const', 'continue', 'default', 'do', 'double', 'else', 'enum',
  'export', 'extends', 'false', 'final', 'finally', 'float', 'for', 'from', 'function',
  'if', 'implements', 'import', 'in', 'instanceof', 'int', 'interface', 'let', 'long',
  'native', 'new', 'null', 'package', 'private', 'protected', 'public', 'record',
  'return', 'sealed', 'short', 'static', 'strictfp', 'super', 'switch', 'synchronized',
  'this', 'throw', 'throws', 'transient', 'true', 'try', 'type', 'typeof', 'undefined',
  'var', 'void', 'volatile', 'while', 'yield', 'permits', 'non-sealed',
]);

const SQL_KEYWORDS = new Set([
  'SELECT', 'FROM', 'WHERE', 'JOIN', 'LEFT', 'RIGHT', 'INNER', 'OUTER', 'ON', 'AS',
  'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE', 'CREATE', 'ALTER', 'DROP',
  'TABLE', 'INDEX', 'UNIQUE', 'CONCURRENTLY', 'USING', 'GIN', 'BTREE', 'AND', 'OR',
  'NOT', 'NULL', 'IS', 'IN', 'EXISTS', 'ORDER', 'BY', 'GROUP', 'HAVING', 'LIMIT',
  'OFFSET', 'FOR', 'KEY', 'PRIMARY', 'FOREIGN', 'REFERENCES', 'BEGIN', 'COMMIT',
  'ROLLBACK', 'EXPLAIN', 'ANALYZE', 'UNION', 'ALL', 'CASE', 'WHEN', 'THEN', 'ELSE',
  'END', 'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'DESC', 'ASC', 'CHECK', 'CONSTRAINT',
  'WITH', 'RETURNING', 'ON CONFLICT', 'DO', 'NOTHING',
]);

const BASH_KEYWORDS = new Set([
  'java', 'javac', 'mvn', 'gradle', 'git', 'docker', 'curl', 'kubectl', 'npm', 'npx',
  'psql', 'redis-cli', 'export', 'echo', 'cd', 'ls', 'grep', 'gcc', 'sudo', 'if',
  'then', 'fi', 'for', 'do', 'done',
]);

const HTTP_KEYWORDS = new Set([
  'GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS', 'HTTP/1.1', 'HTTP/2',
]);

function normalizeLang(lang?: string): string {
  const raw = (lang || 'java').trim().toLowerCase();
  if (raw === 'yml') return 'yaml';
  if (raw === 'sh' || raw === 'shell') return 'bash';
  if (raw === 'tsx' || raw === 'typescript') return 'ts';
  if (raw === 'jsx' || raw === 'javascript') return 'js';
  return raw;
}

function tokenizeCode(code: string, rawLang?: string): CodeToken[] {
  const lang = normalizeLang(rawLang);
  const tokens: CodeToken[] = [];

  const isSql = lang === 'sql';
  const isBash = lang === 'bash';
  const isYaml = lang === 'yaml' || lang === 'properties';
  const isHttp = lang === 'http';
  const isXml = lang === 'xml' || lang === 'html';

  const pattern = isXml
    ? /<!--[\s\S]*?-->|<\/?[A-Za-z_][\w:.-]*|\/?>|"[^"\n]*"|'[^'\n]*'|\b[A-Za-z_][\w:.-]*(?==)/g
    : isYaml
      ? /#[^\n]*|"[^"\n]*"|'[^'\n]*'|^[ \t]*[\w.-]+(?=\s*[:=])|\b(?:true|false|null)\b|\b\d+(?:\.\d+)?\b/gm
      : /\/\*[\s\S]*?\*\/|\/\/[^\n]*|--[^\n]*|#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|@[A-Za-z_][\w.]*|\b0x[0-9a-fA-F]+\b|\b\d+(?:_\d+)*(?:\.\d+)?[LlFfDd]?\b|\b[A-Za-z_][\w/-]*\b/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(code)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ kind: 'plain', text: code.slice(lastIndex, match.index) });
    }

    const text = match[0];
    let kind: TokenKind = 'plain';

    if (isXml) {
      if (text.startsWith('<!--')) kind = 'comment';
      else if (text.startsWith('"') || text.startsWith("'")) kind = 'string';
      else if (text.startsWith('<') || text === '>' || text === '/>') kind = 'keyword';
      else kind = 'property';
    } else if (isYaml) {
      if (text.startsWith('#')) kind = 'comment';
      else if (text.startsWith('"') || text.startsWith("'")) kind = 'string';
      else if (text === 'true' || text === 'false' || text === 'null') kind = 'keyword';
      else if (/^\d/.test(text)) kind = 'number';
      else kind = 'property';
    } else if (
      text.startsWith('//') ||
      text.startsWith('/*') ||
      (isSql && text.startsWith('--')) ||
      ((isBash || lang === 'text') && text.startsWith('#'))
    ) {
      kind = 'comment';
    } else if (text.startsWith('"') || text.startsWith("'") || text.startsWith('`')) {
      kind = 'string';
    } else if (text.startsWith('@')) {
      kind = 'annotation';
    } else if (/^\d/.test(text) || /^0x/i.test(text)) {
      kind = 'number';
    } else if (isSql && SQL_KEYWORDS.has(text.toUpperCase())) {
      kind = 'keyword';
    } else if (isBash && BASH_KEYWORDS.has(text)) {
      kind = 'keyword';
    } else if (isHttp && HTTP_KEYWORDS.has(text)) {
      kind = 'keyword';
    } else if (!isSql && !isBash && JAVA_TS_KEYWORDS.has(text)) {
      kind = 'keyword';
    } else if (!isSql && !isBash && /^[A-Z][A-Za-z0-9_]*$/.test(text)) {
      kind = 'type';
    }

    tokens.push({ kind, text });
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < code.length) {
    tokens.push({ kind: 'plain', text: code.slice(lastIndex) });
  }

  return tokens;
}

export const SpringCodeBlock: React.FC<SpringCodeBlockProps> = ({
  code,
  lang = 'java',
  label,
  variant = 'default',
  compact = false,
}) => {
  const [copied, setCopied] = useState(false);

  const tokens = useMemo(() => tokenizeCode(code, lang), [code, lang]);
  const langLabel = normalizeLang(lang).toUpperCase();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = code;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className={`spring-code ${variant !== 'default' ? `spring-code-${variant}` : ''} ${compact ? 'spring-code-compact' : ''}`}>
      <div className="spring-code-header">
        <div className="spring-code-title">
          <span className={`spring-code-dot ${variant}`} aria-hidden="true" />
          <span>{label || `Ví dụ ${langLabel}`}</span>
        </div>
        <div className="spring-code-toolbox">
          <span className="spring-code-lang">{langLabel}</span>
          <button
            type="button"
            className={`spring-copy-btn ${copied ? 'copied' : ''}`}
            onClick={handleCopy}
            aria-label={copied ? 'Đã sao chép mã nguồn' : 'Sao chép mã nguồn'}
          >
            {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
            <span>{copied ? 'Đã chép' : 'Copy'}</span>
          </button>
        </div>
      </div>
      <pre className="spring-code-pre">
        <code>
          {tokens.map((tok, i) =>
            tok.kind === 'plain' ? (
              <React.Fragment key={i}>{tok.text}</React.Fragment>
            ) : (
              <span key={i} className={`sc-tok-${tok.kind}`}>
                {tok.text}
              </span>
            ),
          )}
        </code>
      </pre>
    </div>
  );
};
