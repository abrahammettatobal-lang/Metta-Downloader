import { Globe, Lock, Smartphone } from "lucide-react";

const items = [
  { icon: Smartphone, label: "Funciona en móvil y PC" },
  { icon: Lock, label: "Sin cookies ni extensiones" },
  { icon: Globe, label: "Desde cualquier navegador" },
];

export function TrustBanner() {
  return (
    <div
      className="flex flex-wrap justify-center gap-x-5 gap-y-2 rounded-xl px-4 py-3"
      style={{
        background: "rgba(61,52,37,0.04)",
        border: "1px solid var(--meet-border)",
      }}
    >
      {items.map(({ icon: Icon, label }) => (
        <span
          key={label}
          className="inline-flex items-center gap-1.5 text-[11px]"
          style={{ color: "var(--meet-muted)" }}
        >
          <Icon className="h-3.5 w-3.5 text-[#8b7355]" />
          {label}
        </span>
      ))}
    </div>
  );
}
