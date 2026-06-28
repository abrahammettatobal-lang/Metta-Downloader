const steps = [
  { n: "01", text: "Pega una URL (video, Shorts o youtu.be) o busca por nombre." },
  { n: "02", text: "Selecciona MP3 (audio) o MP4 (video)." },
  { n: "03", text: "Previsualiza y pulsa Descargar en la página de conversión." },
  { n: "04", text: "Guarda el archivo en tu dispositivo cuando esté listo." },
];

export function HowItWorks() {
  return (
    <section className="meet-card space-y-4 p-5">
      <div>
        <p className="font-mono-label mb-1" style={{ color: "var(--meet-muted)" }}>
          Cómo funciona
        </p>
        <p className="text-sm" style={{ color: "var(--meet-muted)" }}>
          Cuatro pasos, sin configuración extra.
        </p>
      </div>
      <ol className="space-y-3">
        {steps.map(({ n, text }) => (
          <li key={n} className="flex gap-3">
            <span
              className="font-mono-label shrink-0 flex h-7 w-7 items-center justify-center rounded-lg text-[9px]"
              style={{
                background: "rgba(139,115,85,0.12)",
                color: "#8b7355",
                border: "1px solid rgba(139,115,85,0.25)",
              }}
            >
              {n}
            </span>
            <p className="text-sm leading-relaxed pt-0.5">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
