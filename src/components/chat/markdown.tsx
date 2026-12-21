import { memo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { Button } from "@/components/ui/button";

interface MarkdownProps {
  children: string;
  /** Adds a save button under each table; receives the table as markdown. */
  onSaveTable?: (table: string) => void;
}

const PLUGINS = [remarkGfm];

export const Markdown = memo(function Markdown({ children: text, onSaveTable }: MarkdownProps) {
  return (
    <div dir="auto" className="markdown text-sm">
      <ReactMarkdown
        remarkPlugins={PLUGINS}
        components={{
          table({ node, children }) {
            const source = text.slice(node?.position?.start.offset, node?.position?.end.offset);
            return (
              <div className="my-4 overflow-hidden rounded-xl border border-border">
                <div className="overflow-x-auto">
                  <table>{children}</table>
                </div>
                {onSaveTable && (
                  <div className="flex justify-end border-t border-border p-2">
                    <Button variant="secondary" size="sm" onClick={() => onSaveTable(source)}>
                      Save workout
                    </Button>
                  </div>
                )}
              </div>
            );
          },
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ),
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
});
