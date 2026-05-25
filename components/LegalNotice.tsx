"use client";

import * as React from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Shield } from "lucide-react";

interface LegalNoticeProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}

export function LegalNotice({ checked, onCheckedChange, disabled }: LegalNoticeProps) {
  return (
    <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-4 space-y-3">
      <div className="flex items-start gap-3">
        <Shield className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
        <p className="text-sm text-muted-foreground leading-relaxed">
          Metta Downloader está pensado para uso legítimo: contenido propio, público, Creative
          Commons o con permiso explícito del titular. No descarga contenido con DRM, paywalls ni
          restricciones de acceso.
        </p>
      </div>

      <label className="flex items-start gap-3 cursor-pointer">
        <Checkbox
          checked={checked}
          onCheckedChange={(v) => onCheckedChange(v === true)}
          disabled={disabled}
          className="mt-0.5"
        />
        <span className="text-sm">
          Confirmo que tengo derecho a descargar este contenido.
        </span>
      </label>
    </div>
  );
}
