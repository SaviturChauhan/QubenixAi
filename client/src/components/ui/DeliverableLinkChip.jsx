import { useState } from "react";
import {
  Github,
  FileText,
  Figma,
  BookOpen,
  ExternalLink,
  Copy,
  Check,
} from "lucide-react";
import toast from "react-hot-toast";

const parseDeliverableMeta = (rawUrl) => {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    const parts = parsed.pathname.split("/").filter(Boolean);

    if (host === "github.com") {
      const repoLabel = parts.length >= 2 ? `${parts[1]}` : parts[0] || "Repository";
      return {
        icon: Github,
        label: `GitHub • ${repoLabel}`,
        toneClass: "bg-zinc-900 text-white border-zinc-900 hover:bg-zinc-800",
        copyClass: "border-zinc-700 text-zinc-300 hover:text-white",
      };
    }

    if (host.includes("docs.google.com")) {
      return {
        icon: FileText,
        label: "Google Docs",
        toneClass: "bg-white text-[#09090B] border-[#E4E4E7] hover:bg-zinc-50",
        copyClass: "border-zinc-200 text-[#71717A] hover:text-[#09090B]",
      };
    }

    if (host.includes("notion.so") || host.includes("notion.site")) {
      return {
        icon: BookOpen,
        label: "Notion",
        toneClass: "bg-white text-[#09090B] border-[#E4E4E7] hover:bg-zinc-50",
        copyClass: "border-zinc-200 text-[#71717A] hover:text-[#09090B]",
      };
    }

    if (host.includes("figma.com")) {
      return {
        icon: Figma,
        label: "Figma",
        toneClass: "bg-white text-[#09090B] border-[#E4E4E7] hover:bg-zinc-50",
        copyClass: "border-zinc-200 text-[#71717A] hover:text-[#09090B]",
      };
    }

    const shortPath = parts.length > 0 ? parts[parts.length - 1] : "";
    const label = shortPath ? `${host} • ${shortPath}` : host;

    return {
      icon: FileText,
      label: label.length > 34 ? `${label.slice(0, 31)}...` : label,
      toneClass: "bg-white text-[#09090B] border-[#E4E4E7] hover:bg-zinc-50",
      copyClass: "border-zinc-200 text-[#71717A] hover:text-[#09090B]",
    };
  } catch {
    return {
      icon: FileText,
      label: "External Link",
      toneClass: "bg-white text-[#09090B] border-[#E4E4E7] hover:bg-zinc-50",
      copyClass: "border-zinc-200 text-[#71717A] hover:text-[#09090B]",
    };
  }
};

export default function DeliverableLinkChip({ url, compact = false }) {
  const [copied, setCopied] = useState(false);

  if (!url) return null;

  const meta = parseDeliverableMeta(url);
  const Icon = meta.icon;

  const handleCopy = (e) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success("Link copied to clipboard");
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className={`inline-flex items-center rounded-lg border transition-colors ${meta.toneClass}`}
    >
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        onClick={(e) => e.stopPropagation()}
        className={`inline-flex items-center gap-1.5 font-medium ${
          compact ? "px-2.5 py-1 text-[11px]" : "px-3 py-1.5 text-xs"
        }`}
      >
        <Icon className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate max-w-[200px]">{meta.label}</span>
        <ExternalLink className="h-3 w-3 opacity-60 shrink-0" />
      </a>
      <button
        type="button"
        onClick={handleCopy}
        title="Copy URL"
        className={`border-l px-2 py-1.5 transition-colors cursor-pointer ${meta.copyClass}`}
      >
        {copied ? (
          <Check className="h-3 w-3 text-emerald-500" />
        ) : (
          <Copy className="h-3 w-3" />
        )}
      </button>
    </div>
  );
}
