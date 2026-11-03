"use client";

import { Check, ChevronDown, Copy, FileText } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { uiCopy } from "@/lib/content";

type CopyPageButtonProps = {
  /** The page as plain Markdown, copied by the main button. */
  markdown: string;
  /** Where the same Markdown is served; opened in a new tab from the menu. */
  markdownHref: string;
  className?: string;
};

/** Split button: "Copy page" copies the page as Markdown; the menu links to the `.md` URL. */
function CopyPageButton({ markdown, markdownHref, className }: CopyPageButtonProps) {
  const { copied, copy } = useCopyToClipboard();
  const copyText = uiCopy.copyPage;

  return (
    <ButtonGroup className={className}>
      <Button type="button" variant="outline" size="sm" onClick={() => copy(markdown)}>
        {copied ? <Check data-icon="inline-start" /> : <Copy data-icon="inline-start" />}
        <span aria-live="polite">{copied ? copyText.copied : copyText.copy}</span>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="outline" size="icon-sm" aria-label={copyText.moreLabel}>
            <ChevronDown />
          </Button>
        </DropdownMenuTrigger>
        {/* The menu defaults to the trigger's width, which is just the chevron. */}
        <DropdownMenuContent align="end" className="w-auto">
          <DropdownMenuItem asChild>
            <a href={markdownHref} target="_blank" rel="noopener">
              <FileText />
              {copyText.viewMarkdown}
            </a>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </ButtonGroup>
  );
}

export { CopyPageButton };
