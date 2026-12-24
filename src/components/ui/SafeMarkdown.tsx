import React from "react";
import { cn } from "../../lib/utils";

interface SafeMarkdownProps {
  content: string;
  className?: string;
}

/**
 * Pure-React Markdown renderer (no dangerouslySetInnerHTML) designed for
 * AI-generated cycling chronicles and race previews.
 */
function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  // Match **bold**, *italic*, or `code`
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`\n]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let tokenIdx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-t-${tokenIdx++}`;
    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={key} className="font-bold text-slate-950 dark:text-slate-50">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <em key={key} className="italic text-slate-800 dark:text-slate-200">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={key}
          className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#242934] border border-slate-200/80 dark:border-[#343b4a] font-mono text-[0.85em] text-amber-800 dark:text-amber-300"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export const SafeMarkdown: React.FC<SafeMarkdownProps> = ({ content, className }) => {
  const blocks = React.useMemo(() => {
    const cleaned = (content || "")
      .replace(/^```(?:markdown|md)?\s*\n?/i, "")
      .replace(/\n?```\s*$/i, "")
      .replace(/\r\n/g, "\n")
      .trim();

    if (!cleaned) return [];

    const lines = cleaned.split("\n");
    const result: Array<
      | { type: "h1" | "h2" | "h3" | "p" | "quote"; text: string }
      | { type: "hr" }
      | { type: "ul" | "ol"; items: string[] }
    > = [];

    let i = 0;
    while (i < lines.length) {
      const rawLine = lines[i];
      const trimmed = rawLine.trim();

      if (!trimmed) {
        i++;
        continue;
      }

      if (/^([-*_]){3,}$/.test(trimmed)) {
        result.push({ type: "hr" });
        i++;
        continue;
      }

      if (trimmed.startsWith("### ")) {
        result.push({ type: "h3", text: trimmed.slice(4).trim() });
        i++;
        continue;
      }
      if (trimmed.startsWith("## ")) {
        result.push({ type: "h2", text: trimmed.slice(3).trim() });
        i++;
        continue;
      }
      if (trimmed.startsWith("# ")) {
        result.push({ type: "h1", text: trimmed.slice(2).trim() });
        i++;
        continue;
      }

      if (trimmed.startsWith("> ")) {
        const quoteLines: string[] = [];
        while (i < lines.length && lines[i].trim().startsWith("> ")) {
          quoteLines.push(lines[i].trim().slice(2).trim());
          i++;
        }
        result.push({ type: "quote", text: quoteLines.join(" ") });
        continue;
      }

      if (/^[-*•]\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^[-*•]\s+/, ""));
          i++;
        }
        result.push({ type: "ul", items });
        continue;
      }

      if (/^\d+\.\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
          i++;
        }
        result.push({ type: "ol", items });
        continue;
      }

      // Paragraph: group consecutive plain text lines
      const paraLines: string[] = [];
      while (
        i < lines.length &&
        lines[i].trim() !== "" &&
        !/^(#{1,3}\s+|>\s+|[-*•]\s+|\d+\.\s+|([-*_]){3,}$)/.test(lines[i].trim())
      ) {
        paraLines.push(lines[i].trim());
        i++;
      }
      result.push({ type: "p", text: paraLines.join(" ") });
    }

    return result;
  }, [content]);

  return (
    <article className={cn("space-y-4 text-sm sm:text-[15px] leading-relaxed text-slate-700 dark:text-slate-300", className)}>
      {blocks.map((block, idx) => {
        const key = `md-${idx}`;
        switch (block.type) {
          case "h1":
            return (
              <h1
                key={key}
                className="text-xl sm:text-2xl font-black tracking-tight text-slate-950 dark:text-slate-50 pb-3 border-b-2 border-amber-400/70 dark:border-amber-400/40"
              >
                {renderInline(block.text, key)}
              </h1>
            );
          case "h2":
            return (
              <h2
                key={key}
                className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-amber-300 pt-2 flex items-center gap-2"
              >
                <span className="w-1.5 h-5 rounded-full bg-amber-500 dark:bg-amber-400 shrink-0" />
                <span>{renderInline(block.text, key)}</span>
              </h2>
            );
          case "h3":
            return (
              <h3
                key={key}
                className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 pt-1"
              >
                {renderInline(block.text, key)}
              </h3>
            );
          case "quote":
            return (
              <blockquote
                key={key}
                className="border-l-4 border-amber-400 dark:border-amber-500/70 bg-amber-50/60 dark:bg-amber-400/10 px-4 py-2.5 rounded-r-xl italic text-slate-700 dark:text-slate-200"
              >
                {renderInline(block.text, key)}
              </blockquote>
            );
          case "hr":
            return (
              <hr
                key={key}
                className="border-slate-200 dark:border-[#2f3644] my-4"
              />
            );
          case "ul":
            return (
              <ul key={key} className="space-y-1.5 pl-5 list-disc marker:text-amber-500">
                {block.items.map((item, li) => (
                  <li key={`${key}-li-${li}`}>{renderInline(item, `${key}-li-${li}`)}</li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol key={key} className="space-y-1.5 pl-5 list-decimal marker:font-bold marker:text-amber-600 dark:marker:text-amber-400">
                {block.items.map((item, li) => (
                  <li key={`${key}-ol-${li}`}>{renderInline(item, `${key}-ol-${li}`)}</li>
                ))}
              </ol>
            );
          case "p":
            return (
              <p key={key} className="text-slate-700 dark:text-slate-300 leading-7">
                {renderInline(block.text, key)}
              </p>
            );
        }
      })}
    </article>
  );
};
