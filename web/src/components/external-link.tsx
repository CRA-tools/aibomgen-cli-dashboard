import { ExternalLink } from "lucide-react";

/** A link that leaves the dashboard, opened in a new tab. */
export function ExternalLinkText({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      className="inline-flex items-center gap-1 text-sm font-medium text-primary underline underline-offset-4"
      href={href}
      target="_blank"
      rel="noreferrer"
    >
      {children} <ExternalLink className="h-4 w-4" aria-hidden />
    </a>
  );
}
