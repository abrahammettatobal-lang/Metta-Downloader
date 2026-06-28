import Link from "next/link";

const YEAR = new Date().getFullYear();

export function SiteFooter() {
  return (
    <footer className="mt-10 space-y-6 border-t pt-8" style={{ borderColor: "var(--meet-border)" }}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <p className="font-mono-label" style={{ color: "var(--meet-muted)" }}>
            Metta Downloader
          </p>
          <p className="text-xs leading-relaxed" style={{ color: "var(--meet-muted)" }}>
            Descarga audio y video de YouTube para uso personal y legítimo. Sin instalaciones,
            sin cookies y sin ventanas emergentes.
          </p>
        </div>
        <div className="space-y-2">
          <p className="font-mono-label" style={{ color: "var(--meet-muted)" }}>
            Enlaces
          </p>
          <nav className="flex flex-col gap-1.5 text-xs">
            <Link
              href="/"
              className="hover:opacity-80 transition-opacity"
              style={{ color: "var(--meet-text)" }}
            >
              Inicio
            </Link>
            <a
              href="https://www.youtube.com/static?template=terms"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:opacity-80 transition-opacity"
              style={{ color: "var(--meet-muted)" }}
            >
              Términos de YouTube
            </a>
          </nav>
        </div>
      </div>

      <div
        className="rounded-xl px-4 py-3 text-[11px] leading-relaxed"
        style={{
          background: "rgba(139,115,85,0.08)",
          border: "1px solid rgba(139,115,85,0.2)",
          color: "var(--meet-muted)",
        }}
      >
        <strong style={{ color: "var(--meet-text)" }}>Aviso legal:</strong> esta herramienta no
        está diseñada para eludir DRM, paywalls ni restricciones de acceso. Solo debes usarla con
        contenido para el que tengas derecho de descarga. El usuario es responsable de cumplir
        con los términos de servicio de YouTube y las leyes de copyright aplicables.
      </div>

      <div
        className="flex flex-col gap-1 text-center text-[11px] pb-2"
        style={{ color: "var(--meet-muted)" }}
      >
        <p>
          © {YEAR} Metta Downloader. Todos los derechos reservados.
        </p>
        <p>Hecho con ♥ para descargas simples y seguras.</p>
      </div>
    </footer>
  );
}
