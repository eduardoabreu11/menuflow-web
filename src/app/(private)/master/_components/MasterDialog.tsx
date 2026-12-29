"use client";

import type { ReactNode } from "react";
import { DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type Props = {
  title: string;
  description: string;
  busy?: boolean;
  children: ReactNode;
};

// O portal fica fora do painel. O tema vem de sv-dialog, inclusive no celular.
export function MasterDialog({ title, description, busy = false, children }: Props) {
  return (
    <DialogContent width="form" className="sv-master-dialog" showCloseButton={!busy}
      onEscapeKeyDown={(event) => { if (busy) event.preventDefault(); }}
      onPointerDownOutside={(event) => { if (busy) event.preventDefault(); }}>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      {children}
    </DialogContent>
  );
}
