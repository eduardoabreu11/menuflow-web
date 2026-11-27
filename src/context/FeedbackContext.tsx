"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import ConfirmDialog from "@/components/ConfirmDialog";

type FeedbackType =
  | "success"
  | "error"
  | "warning"
  | "info"
  | "danger";

type FeedbackOptions = {
  type?: FeedbackType;
  title?: string;
  description: string;
  closeText?: string;
  onClose?: () => void;
};

type FeedbackContextData = {
  show: (options: FeedbackOptions) => void;

  success: (
    title: string,
    description: string,
  ) => void;

  error: (
    title: string,
    description: string,
  ) => void;

  warning: (
    title: string,
    description: string,
  ) => void;

  info: (
    title: string,
    description: string,
  ) => void;
};

type FeedbackState = {
  open: boolean;
  type: FeedbackType;
  title: string;
  description: string;
  closeText: string;
  onClose?: () => void;
};

const FeedbackContext =
  createContext<FeedbackContextData | null>(
    null,
  );

function detectAlertType(
  message: string,
): FeedbackType {
  const normalized =
    message.toLowerCase();

  if (
    normalized.includes("erro") ||
    normalized.includes("falha") ||
    normalized.includes(
      "não foi possível",
    )
  ) {
    return "error";
  }

  if (
    normalized.includes("bloqueado") ||
    normalized.includes("selecione") ||
    normalized.includes("informe") ||
    normalized.includes("obrigatório") ||
    normalized.includes("inválido") ||
    normalized.includes("expirou") ||
    normalized.includes(
      "não autenticado",
    )
  ) {
    return "warning";
  }

  if (
    normalized.includes("sucesso") ||
    normalized.includes("salvo") ||
    normalized.includes("atualizado") ||
    normalized.includes("criado") ||
    normalized.includes("cadastrado") ||
    normalized.includes("ativado")
  ) {
    return "success";
  }

  return "info";
}

function getAutomaticTitle(
  type: FeedbackType,
) {
  switch (type) {
    case "success":
      return "Tudo certo";

    case "error":
      return "Não foi possível concluir";

    case "warning":
      return "Atenção";

    case "danger":
      return "Atenção";

    default:
      return "Informação";
  }
}

const INITIAL_STATE: FeedbackState = {
  open: false,
  type: "info",
  title: "",
  description: "",
  closeText: "Entendi",
};

export function FeedbackProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [feedback, setFeedback] =
    useState<FeedbackState>(
      INITIAL_STATE,
    );

  const show = useCallback(
    (options: FeedbackOptions) => {
      const type =
        options.type ?? "info";

      setFeedback({
        open: true,
        type,
        title:
          options.title ??
          getAutomaticTitle(type),
        description:
          options.description,
        closeText:
          options.closeText ??
          "Entendi",
        onClose: options.onClose,
      });
    },
    [],
  );

  const success = useCallback(
    (
      title: string,
      description: string,
    ) => {
      show({
        type: "success",
        title,
        description,
      });
    },
    [show],
  );

  const error = useCallback(
    (
      title: string,
      description: string,
    ) => {
      show({
        type: "error",
        title,
        description,
      });
    },
    [show],
  );

  const warning = useCallback(
    (
      title: string,
      description: string,
    ) => {
      show({
        type: "warning",
        title,
        description,
      });
    },
    [show],
  );

  const info = useCallback(
    (
      title: string,
      description: string,
    ) => {
      show({
        type: "info",
        title,
        description,
      });
    },
    [show],
  );

  /*
   * INTERCEPTA TODOS OS alert() ANTIGOS.
   *
   * Assim os 174 alert() existentes
   * deixam de abrir o alerta do navegador
   * imediatamente.
   */
  useEffect(() => {
    const originalAlert =
      window.alert;

    window.alert = (
      message?: unknown,
    ) => {
      const description =
        String(
          message ??
            "Ocorreu uma situação inesperada.",
        );

      const type =
        detectAlertType(description);

      const billingBlocked = /assinatura|contrat(e|ar) um plano|limite do plano|conclua o pagamento/i.test(description);
      show({
        type: billingBlocked ? "warning" : type,
        title: billingBlocked ? "Acesso limitado pelo plano" : getAutomaticTitle(type),
        description,
        closeText: billingBlocked ? "Ir para Assinatura" : "Entendi",
        onClose: billingBlocked ? () => { window.location.assign("/admin/assinatura"); } : undefined,
      });
    };

    return () => {
      window.alert =
        originalAlert;
    };
  }, [show]);

  function handleOpenChange(
    open: boolean,
  ) {
    if (open) {
      return;
    }

    const callback =
      feedback.onClose;

    setFeedback((current) => ({
      ...current,
      open: false,
    }));

    callback?.();
  }

  const value = useMemo(
    () => ({
      show,
      success,
      error,
      warning,
      info,
    }),
    [
      show,
      success,
      error,
      warning,
      info,
    ],
  );

  return (
    <FeedbackContext.Provider
      value={value}
    >
      {children}

      <ConfirmDialog
        open={feedback.open}
        onOpenChange={
          handleOpenChange
        }
        type={feedback.type}
        title={feedback.title}
        description={
          feedback.description
        }
        closeText={
          feedback.closeText
        }
      />
    </FeedbackContext.Provider>
  );
}

export function useFeedback() {
  const context =
    useContext(
      FeedbackContext,
    );

  if (!context) {
    throw new Error(
      "useFeedback deve ser usado dentro de FeedbackProvider",
    );
  }

  return context;
}