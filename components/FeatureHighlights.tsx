import { Headphones, MonitorPlay, Shield, Zap } from "lucide-react";

const features = [
  {
    icon: MonitorPlay,
    title: "Preview integrado",
    description: "Reproduce el video antes de descargarlo, directamente en la app.",
  },
  {
    icon: Headphones,
    title: "MP3 y MP4",
    description: "Elige audio puro o video completo según lo que necesites.",
  },
  {
    icon: Shield,
    title: "Sin pop-ups",
    description: "Descarga en el servidor y guarda el archivo con un solo clic.",
  },
  {
    icon: Zap,
    title: "Multi-proveedor",
    description: "Si un método falla, probamos automáticamente con otro backend.",
  },
];

export function FeatureHighlights() {
  return (
    <section className="space-y-3">
      <p className="font-mono-label" style={{ color: "var(--meet-muted)" }}>
        Características
      </p>
      <div className="grid grid-cols-2 gap-3">
        {features.map(({ icon: Icon, title, description }) => (
          <div
            key={title}
            className="meet-card flex flex-col gap-2 p-4"
          >
            <span
              className="flex h-9 w-9 items-center justify-center rounded-lg"
              style={{ background: "rgba(139,115,85,0.15)", color: "#8b7355" }}
            >
              <Icon className="h-4 w-4" />
            </span>
            <p className="font-display text-sm font-semibold leading-tight">{title}</p>
            <p className="text-[11px] leading-snug" style={{ color: "var(--meet-muted)" }}>
              {description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
