import React from 'react';

/**
 * Format teks inline: **bold**, *italic*, dan normal text
 */
function renderInline(text: string): React.ReactNode[] {
  // Regex untuk menangkap **bold** dan *italic*
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={match.index} className="font-bold text-gray-900">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={match.index} className="italic text-gray-800">
          {token.slice(1, -1)}
        </em>
      );
    } else {
      parts.push(token);
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts.length > 0 ? parts : [text];
}

interface FormattedTextProps {
  content?: string | null;
  className?: string;
  justify?: boolean;
}

/**
 * Komponen perender teks kaya ringan (Markdown sederhana: Paragraf, Bold, Italic, List Nomor & Poin, Heading)
 * Teks responsif: Mobile 14px (text-sm), Desktop 16px (md:text-base)
 */
export function FormattedText({ content, className = '', justify = true }: FormattedTextProps) {
  if (!content) return null;

  // Normalisasi line-ending
  const raw = content.replace(/\r\n/g, '\n');
  const blocks = raw.split(/\n{2,}/);

  return (
    <div className={`space-y-4 text-gray-700 leading-relaxed text-sm md:text-base ${justify ? 'text-justify' : ''} ${className}`}>
      {blocks.map((block, idx) => {
        const trimmed = block.trim();
        if (!trimmed) return null;

        const lines = trimmed.split('\n').map((l) => l.trim());

        // Header 2: ## ...
        if (lines[0].startsWith('## ')) {
          return (
            <h2 key={idx} className="text-xl sm:text-2xl font-bold text-gray-900 pt-4 pb-1 border-b border-gray-100">
              {renderInline(lines[0].slice(3))}
            </h2>
          );
        }

        // Header 3: ### ...
        if (lines[0].startsWith('### ')) {
          return (
            <h3 key={idx} className="text-base sm:text-lg font-bold text-[#0A2E1C] pt-2">
              {renderInline(lines[0].slice(4))}
            </h3>
          );
        }

        // Blockquote: > ...
        if (lines[0].startsWith('> ')) {
          return (
            <blockquote
              key={idx}
              className="border-l-4 border-[#169645] bg-[#EBF3EE]/60 p-4 rounded-r-xl italic text-gray-700 my-3 text-left text-sm md:text-base"
            >
              {lines.map((l, lIdx) => (
                <p key={lIdx} className="leading-relaxed">
                  {renderInline(l.replace(/^>\s*/, ''))}
                </p>
              ))}
            </blockquote>
          );
        }

        // Ordered List: 1. ... 2. ...
        const isOrderedList = lines.every((line) => /^\d+\.\s+/.test(line));
        if (isOrderedList) {
          return (
            <ol key={idx} className="list-decimal pl-6 space-y-2 my-2 text-sm md:text-base text-gray-700 text-left">
              {lines.map((line, lIdx) => {
                const textWithoutNum = line.replace(/^\d+\.\s+/, '');
                return <li key={lIdx} className="leading-relaxed">{renderInline(textWithoutNum)}</li>;
              })}
            </ol>
          );
        }

        // Unordered List: - ... or * ...
        const isUnorderedList = lines.every((line) => /^[-*]\s+/.test(line));
        if (isUnorderedList) {
          return (
            <ul key={idx} className="list-disc pl-6 space-y-2 my-2 text-sm md:text-base text-gray-700 text-left">
              {lines.map((line, lIdx) => {
                const textWithoutBullet = line.replace(/^[-*]\s+/, '');
                return <li key={lIdx} className="leading-relaxed">{renderInline(textWithoutBullet)}</li>;
              })}
            </ul>
          );
        }

        // Paragraf biasa (bisa multi-baris yang disambung atau ada sub-list)
        return (
          <p key={idx} className="leading-relaxed text-sm md:text-base">
            {lines.map((line, lIdx) => (
              <React.Fragment key={lIdx}>
                {renderInline(line)}
                {lIdx < lines.length - 1 && <br />}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
