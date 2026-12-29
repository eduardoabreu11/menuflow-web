"use client";

import type { ComponentProps } from "react";
import ConfirmDialog from "@/components/ConfirmDialog";

const actions = {
  blockRestaurant: {
    title: "Bloquear restaurante", confirmText: "Bloquear", type: "danger",
    effect: "O dono não poderá gerenciar este restaurante enquanto ele estiver bloqueado.",
  },
  activateRestaurant: {
    title: "Ativar restaurante", confirmText: "Ativar", type: "success",
    effect: "O bloqueio administrativo será removido. As regras de acesso do plano continuam valendo.",
  },
  deleteRestaurant: {
    title: "Excluir restaurante", confirmText: "Excluir", type: "danger",
    effect: "Esta ação não pode ser desfeita.",
  },
  activateUser: {
    title: "Ativar usuário", confirmText: "Ativar", type: "success",
    effect: "A conta voltará a ficar ativa. A assinatura não será alterada.",
  },
  disableUser: {
    title: "Desativar usuário", confirmText: "Desativar", type: "danger",
    effect: "A pessoa não poderá entrar no sistema com esta conta.",
  },
  deleteUser: {
    title: "Excluir usuário", confirmText: "Excluir", type: "danger",
    effect: "Esta ação não pode ser desfeita.",
  },
} as const;

type Props = Pick<ComponentProps<typeof ConfirmDialog>, "open" | "onOpenChange" | "onConfirm" | "loading"> & {
  action: keyof typeof actions;
  target?: string;
};

export function MasterConfirmation({ action, target, ...props }: Props) {
  const { title, confirmText, type, effect } = actions[action];
  const subject = target?.trim() ? `“${target.trim()}”` : title.replace(confirmText, "este").toLowerCase();

  return (
    <ConfirmDialog {...props} title={title} type={type} confirmText={confirmText}
      description={`${confirmText} ${subject}? ${effect}`} />
  );
}
