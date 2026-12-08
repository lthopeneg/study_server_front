import { Fragment } from 'react';

type HighlightCodeProps = {
  code: string;
  language?: string;
  label?: string;
  highlight?: string[];
  tone?: 'vuln' | 'safe' | 'neutral';
};

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const renderHighlightedLine = (line: string, terms: string[]) => {
  const validTerms = terms.filter((term) => term.length > 0);
  if (validTerms.length === 0) return line;
  const pattern = new RegExp(`(${validTerms.map(escapeRegex).join('|')})`, 'g');
  const parts = line.split(pattern);
  return parts.map((part, index) => {
    const isMatch = validTerms.includes(part);
    return isMatch ? (
      <mark className="studio-code__mark" key={index}>
        {part}
      </mark>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    );
  });
};

const HighlightCode = ({
  code,
  language = 'text',
  label,
  highlight = [],
  tone = 'neutral',
}: HighlightCodeProps) => {
  const lines = code.replace(/\r\n/g, '\n').split('\n');

  return (
    <div className={`studio-code studio-code--${tone}`}>
      <div className="studio-code__bar">
        <span className="studio-code__label">{label || language.toUpperCase()}</span>
        <span className="studio-code__lang">{language.toUpperCase()}</span>
      </div>
      <pre className="studio-code__pre">
        <code>
          {lines.map((line, index) => (
            <span className="studio-code__line" key={index}>
              <span className="studio-code__ln" aria-hidden="true">
                {index + 1}
              </span>
              <span className="studio-code__text">{renderHighlightedLine(line, highlight)}</span>
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
};

export default HighlightCode;
