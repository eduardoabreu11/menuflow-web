"use client";

import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  AlertCircle,
  CheckCircle2,
  Info,
  Loader2,
  Trash2,
  TriangleAlert,
} from "lucide-react";

type ConfirmDialogType =
  | "success"
  | "error"
  | "warning"
  | "info"
  | "danger";

type ConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  type?: ConfirmDialogType;
  confirmText?: string;
  closeText?: string;
  cancelText?: string;
  loading?: boolean;
  onConfirm?: () => void | Promise<void>;
};

const icons = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: TriangleAlert,
  info: Info,
  danger: Trash2,
};

export default function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  type = "success",
  confirmText = "Confirmar",
  closeText = "Entendi",
  cancelText = "Cancelar",
  loading = false,
  onConfirm,
}: ConfirmDialogProps) {
  const hasConfirmAction = Boolean(onConfirm);
  const isDanger = type === "danger";
  const Icon = icons[type];

  async function handleConfirm() {
    if (!onConfirm) {
      onOpenChange(false);
      return;
    }

    await onConfirm();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (loading) return;
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent
        width="compact"
        data-feedback={type}
        overlayClassName="z-[200]"
        className="z-[201]"
        showCloseButton={!loading}
        onOpenAutoFocus={(event) => {
          const container = event.currentTarget ?? event.target;
          const first = container instanceof HTMLElement
            ? container.querySelector<HTMLButtonElement>('[data-slot="dialog-footer"] button:not(:disabled)')
            : null;
          if (first) { event.preventDefault(); first.focus(); }
        }}
        onEscapeKeyDown={(event) => { if (loading) event.preventDefault(); }}
        onPointerDownOutside={(event) => { if (loading) event.preventDefault(); }}
      >
        <DialogBody className="text-center">
          <DialogHeader>
            <span className="sv-feedback-icon mx-auto mb-2 grid size-12 place-items-center rounded-2xl" aria-hidden="true">
              <Icon size={24} />
            </span>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription className="whitespace-pre-line leading-6">
              {description}
            </DialogDescription>
          </DialogHeader>
        </DialogBody>
        <DialogFooter className="sm:justify-center">
          {hasConfirmAction ? (
            <>
              <Button
                type="button"
                variant="outline"
                disabled={loading}
                onClick={() => onOpenChange(false)}
                className="sm:flex-1"
              >
                {cancelText}
              </Button>

              <Button
                type="button"
                variant={isDanger ? "destructive" : "default"}
                disabled={loading}
                onClick={handleConfirm}
                className="sm:flex-1"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Aguarde...
                  </>
                ) : (
                  confirmText
                )}
              </Button>
            </>
          ) : (
            <Button
              type="button"
              disabled={loading}
              onClick={() => onOpenChange(false)}
              className="w-full"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Aguarde...
                </>
              ) : (
                closeText
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}