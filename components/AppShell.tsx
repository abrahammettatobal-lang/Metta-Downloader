import { BrandLogo } from "@/components/BrandLogo";
import { SiteFooter } from "@/components/SiteFooter";

interface AppShellProps {
  children: React.ReactNode;
  subtitle?: string;
  title?: string;
  showFooter?: boolean;
}

export function AppShell({
  children,
  subtitle,
  title,
  showFooter = true,
}: AppShellProps) {
  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--meet-bg)" }}>
      <div className="mx-auto flex w-full max-w-[480px] flex-1 flex-col px-5 pb-8 pt-5">
        <header className="flex items-center justify-between">
          <BrandLogo />
          <span
            className="font-mono-label rounded-full px-2.5 py-1"
            style={{
              background: "rgba(139,115,85,0.1)",
              color: "#8b7355",
              border: "1px solid rgba(139,115,85,0.2)",
            }}
          >
            v1.0
          </span>
        </header>

        {(title || subtitle) && (
          <div className="flex flex-col gap-2 pt-8">
            {title && (
              <h1 className="font-display text-[28px] font-bold leading-tight tracking-tight">
                {title}
              </h1>
            )}
            {subtitle && (
              <p className="text-sm leading-relaxed" style={{ color: "var(--meet-muted)" }}>
                {subtitle}
              </p>
            )}
          </div>
        )}

        <div className="flex-1 pt-6">{children}</div>

        {showFooter && <SiteFooter />}
      </div>
    </div>
  );
}
