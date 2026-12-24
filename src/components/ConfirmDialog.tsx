"use client";

import {
  Dialog,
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

const TYPE_CONFIG: Record<
  ConfirmDialogType,
  {
    icon: typeof CheckCircle2;
    iconClassName: string;
    iconWrapperClassName: string;
  }
> = {
  success: {
    icon: CheckCircle2,
    iconClassName: "text-emerald-600",
    iconWrapperClassName:
      "bg-emerald-50 ring-1 ring-emerald-100 dark:bg-emerald-500/10 dark:ring-emerald-500/20",
  },
  error: {
    icon: AlertCircle,
    iconClassName: "text-red-600",
    iconWrapperClassName:
      "bg-red-50 ring-1 ring-red-100 dark:bg-red-500/10 dark:ring-red-500/20",
  },
  warning: {
    icon: TriangleAlert,
    iconClassName: "text-amber-600",
    iconWrapperClassName:
      "bg-amber-50 ring-1 ring-amber-100 dark:bg-amber-500/10 dark:ring-amber-500/20",
  },
  info: {
    icon: Info,
    iconClassName: "text-primary",
    iconWrapperClassName:
      "bg-primary/10 ring-1 ring-primary/15",
  },
  danger: {
    icon: Trash2,
    iconClassName: "text-red-600",
    iconWrapperClassName:
      "bg-red-50 ring-1 ring-red-100 dark:bg-red-500/10 dark:ring-red-500/20",
  },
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
  const config = TYPE_CONFIG[type];
  const Icon = config.icon;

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
      <DialogContent overlayClassName="z-[200] bg-black/40" showCloseButton={!loading} className="z-[201] w-[calc(100%-2rem)] max-w-[430px] rounded-3xl border-border/70 bg-background p-0 shadow-2xl sm:w-full">
        <div className="px-6 pb-6 pt-7 sm:px-7 sm:pb-7 sm:pt-8">
          <DialogHeader className="space-y-0 text-center">
            <div
              className={`mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl ${config.iconWrapperClassName}`}
            >
              <Icon
                className={`h-8 w-8 ${config.iconClassName}`}
                strokeWidth={2}
              />
            </div>

            <DialogTitle className="text-center text-xl font-semibold tracking-tight text-foreground">
              {title}
            </DialogTitle>
          </DialogHeader>

          <DialogDescription className="mx-auto mt-3 max-w-[340px] whitespace-pre-line text-center text-sm leading-6 text-muted-foreground">
            {description}
          </DialogDescription>

          <DialogFooter className="mt-7 gap-2 sm:flex-row sm:justify-center">
            {hasConfirmAction ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  disabled={loading}
                  onClick={() => onOpenChange(false)}
                  className="h-11 min-w-[130px] rounded-xl"
                >
                  {cancelText}
                </Button>

                <Button
                  type="button"
                  variant={isDanger ? "destructive" : "default"}
                  disabled={loading}
                  onClick={handleConfirm}
                  className={`h-11 min-w-[130px] rounded-xl ${isDanger ? "bg-red-600 text-white hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-700" : ""}`}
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
                className="h-11 w-full rounded-xl"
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
        </div>
      </DialogContent>
    </Dialog>
  );
}