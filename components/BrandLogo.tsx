import Link from "next/link";
import { Download } from "lucide-react";

interface BrandLogoProps {
  href?: string;
}

export function BrandLogo({ href = "/" }: BrandLogoProps) {
  const content = (
    <span className="inline-flex items-center gap-2 font-display text-[22px] font-bold tracking-tight">
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#8b7355] to-[#b09a7a] text-white">
        <Download className="h-4 w-4" strokeWidth={2.5} />
      </span>
      Metta<em className="not-italic text-[#8b7355]">_DL_</em>
    </span>
  );

  if (href) {
    return (
      <Link href={href} className="no-underline text-inherit hover:opacity-90 transition-opacity">
        {content}
      </Link>
    );
  }

  return content;
}
