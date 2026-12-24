"use client";

import { Loader2 } from "lucide-react";

export function LoadingState({ title, description }: { title: string; description?: string }) {
  return <div role="status" aria-live="polite" className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-muted/30 px-4 py-10 text-center">
    <Loader2 className="h-7 w-7 animate-spin text-primary" aria-hidden="true" />
    <p className="font-semibold text-foreground">{title}</p>
    {description && <p className="max-w-md text-sm text-muted-foreground">{description}</p>}
  </div>;
}

export function SkeletonLines({ label = "Carregando informações", lines = 3 }: { label?: string; lines?: number }) {
  return <div role="status" aria-label={label} className="space-y-3 py-2">
    <span className="sr-only">{label}</span>
    {Array.from({ length: lines }, (_, i) => <div key={i} aria-hidden="true" className={`h-4 motion-safe:animate-pulse rounded-md bg-muted ${i === 0 ? "w-3/5" : i === 1 ? "w-full" : "w-4/5"}`} />)}
  </div>;
}
