"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  BadgeCheck,
  BadgeX,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  Mail,
  RefreshCw,
  Save,
  Send,
  Shield,
  User,
} from "lucide-react";

import AdminSidebar from "../_components/adminSidebar";

import ConfirmDialog from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { useAuth } from "@/context/AuthContext";

import {
  changePassword,
  confirmEmailChange,
  confirmEmailVerification,
  requestEmailChange,
  requestEmailVerification,
  updateMe,
} from "@/services/authService";

type FeedbackType =
  | "success"
  | "error"
  | "warning"
  | "info"
  | "danger";

type FeedbackState = {
  open: boolean;
  type: FeedbackType;
  title: string;
  description: string;
  closeText?: string;
};

const INITIAL_FEEDBACK: FeedbackState = {
  open: false,
  type: "info",
  title: "",
  description: "",
};

export default function SettingsPage() {
  const router = useRouter();

  const { user, signOut, refreshUser } = useAuth();

  /* =========================================================
     FEEDBACK / CONFIRMAÇÕES
  ========================================================= */

  const [feedback, setFeedback] =
    useState<FeedbackState>(INITIAL_FEEDBACK);

  const [logoutConfirmOpen, setLogoutConfirmOpen] =
    useState(false);

  function showFeedback(
    type: FeedbackType,
    title: string,
    description: string,
    closeText = "Entendi",
  ) {
    setFeedback({
      open: true,
      type,
      title,
      description,
      closeText,
    });
  }

  function showError(
    error: unknown,
    fallbackMessage: string,
  ) {
    const message =
      error instanceof Error
        ? error.message
        : fallbackMessage;

    showFeedback(
      "error",
      "Não foi possível concluir",
      message,
      "Tentar novamente",
    );
  }

  /* =========================================================
     NOME
  ========================================================= */

  const [name, setName] =
    useState<string | null>(null);

  const [accountLoading, setAccountLoading] =
    useState(false);

  const currentName =
    name ?? user?.name ?? "";

  const normalizedName =
    currentName.trim();

  const accountChanged =
    normalizedName !== (user?.name ?? "");

  /* =========================================================
     VERIFICAÇÃO DO E-MAIL ATUAL
  ========================================================= */

  const [
    emailVerificationCode,
    setEmailVerificationCode,
  ] = useState("");

  const [
    emailVerificationRequested,
    setEmailVerificationRequested,
  ] = useState(false);

  const [
    emailVerificationLoading,
    setEmailVerificationLoading,
  ] = useState(false);

  /* =========================================================
     TROCA DE E-MAIL
  ========================================================= */

  const [newEmail, setNewEmail] =
    useState("");

  const [
    emailChangePassword,
    setEmailChangePassword,
  ] = useState("");

  const [
    emailChangeCode,
    setEmailChangeCode,
  ] = useState("");

  const [
    emailChangeRequested,
    setEmailChangeRequested,
  ] = useState(false);

  const [
    emailChangeLoading,
    setEmailChangeLoading,
  ] = useState(false);

  const [
    showEmailChangePassword,
    setShowEmailChangePassword,
  ] = useState(false);

  /* =========================================================
     SENHA
  ========================================================= */

  const [currentPassword, setCurrentPassword] =
    useState("");

  const [newPassword, setNewPassword] =
    useState("");

  const [
    confirmNewPassword,
    setConfirmNewPassword,
  ] = useState("");

  const [passwordLoading, setPasswordLoading] =
    useState(false);

  const [
    showCurrentPassword,
    setShowCurrentPassword,
  ] = useState(false);

  const [
    showNewPassword,
    setShowNewPassword,
  ] = useState(false);

  const [
    showConfirmPassword,
    setShowConfirmPassword,
  ] = useState(false);

  /* =========================================================
     LOGOUT
  ========================================================= */

  const [logoutLoading, setLogoutLoading] =
    useState(false);

  /* =========================================================
     SALVAR NOME
  ========================================================= */

  async function handleSaveAccount() {
    try {
      const newName = currentName.trim();

      if (!newName) {
        showFeedback(
          "warning",
          "Nome obrigatório",
          "Informe seu nome antes de salvar.",
        );
        return;
      }

      if (newName.length < 3) {
        showFeedback(
          "warning",
          "Nome muito curto",
          "O nome deve ter pelo menos 3 caracteres.",
        );
        return;
      }

      setAccountLoading(true);

      await updateMe({
        name: newName,
      });

      await refreshUser();

      setName(null);

      showFeedback(
        "success",
        "Nome atualizado",
        "Os dados da sua conta foram salvos com sucesso.",
      );
    } catch (error) {
      console.error(error);

      showError(
        error,
        "Erro ao atualizar os dados da conta.",
      );
    } finally {
      setAccountLoading(false);
    }
  }

  /* =========================================================
     ENVIAR CÓDIGO PARA VERIFICAR E-MAIL ATUAL
  ========================================================= */

  async function handleRequestEmailVerification() {
    try {
      setEmailVerificationLoading(true);

      const result =
        await requestEmailVerification();

      setEmailVerificationRequested(true);

      showFeedback(
        "info",
        "Código enviado",
        result.message,
      );
    } catch (error) {
      console.error(error);

      showError(
        error,
        "Erro ao enviar código de verificação.",
      );
    } finally {
      setEmailVerificationLoading(false);
    }
  }

  /* =========================================================
     CONFIRMAR E-MAIL ATUAL
  ========================================================= */

  async function handleConfirmEmailVerification() {
    try {
      const code =
        emailVerificationCode.trim();

      if (!/^\d{6}$/.test(code)) {
        showFeedback(
          "warning",
          "Código incompleto",
          "Digite o código de 6 números enviado para o seu e-mail.",
        );
        return;
      }

      setEmailVerificationLoading(true);

      const result =
        await confirmEmailVerification(code);

      await refreshUser();

      setEmailVerificationCode("");
      setEmailVerificationRequested(false);

      showFeedback(
        "success",
        "E-mail verificado",
        result.message,
      );
    } catch (error) {
      console.error(error);

      showError(
        error,
        "Erro ao confirmar o e-mail.",
      );
    } finally {
      setEmailVerificationLoading(false);
    }
  }

  /* =========================================================
     SOLICITAR TROCA DE E-MAIL
  ========================================================= */

  async function handleRequestEmailChange() {
    try {
      const normalizedEmail =
        newEmail.trim().toLowerCase();

      if (!normalizedEmail) {
        showFeedback(
          "warning",
          "Novo e-mail obrigatório",
          "Informe o novo endereço de e-mail.",
        );
        return;
      }

      if (
        normalizedEmail ===
        user?.email?.toLowerCase()
      ) {
        showFeedback(
          "warning",
          "E-mail já utilizado",
          "O novo e-mail deve ser diferente do endereço atual.",
        );
        return;
      }

      if (!emailChangePassword) {
        showFeedback(
          "warning",
          "Confirme sua senha",
          "Informe sua senha atual para solicitar a alteração do e-mail.",
        );
        return;
      }

      setEmailChangeLoading(true);

      const result =
        await requestEmailChange({
          new_email: normalizedEmail,
          current_password:
            emailChangePassword,
        });

      setEmailChangeRequested(true);

      showFeedback(
        "info",
        "Confira o novo e-mail",
        result.message,
      );
    } catch (error) {
      console.error(error);

      showError(
        error,
        "Erro ao solicitar alteração de e-mail.",
      );
    } finally {
      setEmailChangeLoading(false);
    }
  }

  /* =========================================================
     CONFIRMAR TROCA DE E-MAIL
  ========================================================= */

  async function handleConfirmEmailChange() {
    try {
      const normalizedEmail =
        newEmail.trim().toLowerCase();

      const code =
        emailChangeCode.trim();

      if (!/^\d{6}$/.test(code)) {
        showFeedback(
          "warning",
          "Código incompleto",
          "Digite o código de 6 números enviado para o novo e-mail.",
        );
        return;
      }

      setEmailChangeLoading(true);

      const result =
        await confirmEmailChange({
          new_email:
            normalizedEmail,
          code,
        });

      await refreshUser();

      setNewEmail("");
      setEmailChangePassword("");
      setEmailChangeCode("");
      setEmailChangeRequested(false);

      showFeedback(
        "success",
        "E-mail atualizado",
        result.message,
      );
    } catch (error) {
      console.error(error);

      showError(
        error,
        "Erro ao confirmar alteração de e-mail.",
      );
    } finally {
      setEmailChangeLoading(false);
    }
  }

  /* =========================================================
     TROCAR SENHA
  ========================================================= */

  async function handleChangePassword() {
    try {
      if (!currentPassword) {
        showFeedback(
          "warning",
          "Senha atual obrigatória",
          "Informe sua senha atual.",
        );
        return;
      }

      if (newPassword.length < 6) {
        showFeedback(
          "warning",
          "Nova senha muito curta",
          "A nova senha deve ter pelo menos 6 caracteres.",
        );
        return;
      }

      if (
        newPassword !==
        confirmNewPassword
      ) {
        showFeedback(
          "warning",
          "As senhas não coincidem",
          "Digite a mesma nova senha nos dois campos.",
        );
        return;
      }

      if (
        currentPassword ===
        newPassword
      ) {
        showFeedback(
          "warning",
          "Escolha outra senha",
          "A nova senha deve ser diferente da senha atual.",
        );
        return;
      }

      setPasswordLoading(true);

      const result =
        await changePassword({
          current_password:
            currentPassword,
          new_password:
            newPassword,
          confirm_password:
            confirmNewPassword,
        });

      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");

      showFeedback(
        "success",
        "Senha atualizada",
        result.message,
      );
    } catch (error) {
      console.error(error);

      showError(
        error,
        "Erro ao alterar senha.",
      );
    } finally {
      setPasswordLoading(false);
    }
  }

  /* =========================================================
     LOGOUT
  ========================================================= */

  async function handleLogout() {
    try {
      setLogoutLoading(true);

      await signOut();

      setLogoutConfirmOpen(false);

      router.push(
        "/admin/login",
      );
    } catch (error) {
      console.error(error);

      setLogoutConfirmOpen(false);

      showError(
        error,
        "Erro ao encerrar sessão.",
      );
    } finally {
      setLogoutLoading(false);
    }
  }

  const roleLabel =
    user?.role === "RESTAURANT_OWNER"
      ? "Dono do restaurante"
      : user?.role === "MASTER"
        ? "Master"
        : user?.role === "RESTAURANT_STAFF"
          ? "Funcionário"
          : "";

  return (
    <main className="min-h-screen bg-slate-50/70">
      <AdminSidebar />

      <section className="min-w-0 min-h-screen px-4 pb-8 pt-20 sm:px-6 lg:ml-64 lg:px-8 lg:py-8">
        <div className="mx-auto max-w-6xl">
          {/* CABEÇALHO */}
          <div className="mb-6 sm:mb-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/5 px-3 py-1 text-xs font-semibold text-primary">
              <Shield className="h-3.5 w-3.5" />
              Conta e segurança
            </div>

            <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl xl:text-4xl">
              Configurações
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
              Gerencie seus dados pessoais, endereço de e-mail,
              senha e acesso ao painel.
            </p>
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
            {/* =================================================
                COLUNA ESQUERDA
            ================================================= */}
            <div className="min-w-0 space-y-6">
              {/* DADOS DA CONTA */}
              <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm sm:rounded-3xl">
                <div className="border-b border-slate-100 px-4 py-4 sm:px-6 sm:py-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <User className="h-5 w-5" />
                    </div>

                    <div>
                      <h2 className="font-semibold text-slate-950">
                        Dados da conta
                      </h2>
                      <p className="mt-0.5 text-sm text-slate-500">
                        Informações principais do seu usuário.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-6 p-4 sm:p-6">
                  {/* NOME */}
                  <div>
                    <Label
                      htmlFor="account-name"
                      className="text-sm font-medium text-slate-700"
                    >
                      Nome
                    </Label>

                    <Input
                      id="account-name"
                      value={currentName}
                      onChange={(event) =>
                        setName(event.target.value)
                      }
                      placeholder="Digite seu nome"
                      disabled={accountLoading}
                      className="mt-2 h-11 rounded-xl border-slate-200 bg-white"
                    />

                    <div className="mt-3 flex justify-stretch sm:justify-end">
                      <Button
                        onClick={handleSaveAccount}
                        disabled={
                          accountLoading ||
                          !accountChanged ||
                          normalizedName.length < 3
                        }
                        className="h-10 w-full rounded-xl px-5 sm:w-auto"
                      >
                        <Save className="h-4 w-4" />
                        {accountLoading
                          ? "Salvando..."
                          : "Salvar alterações"}
                      </Button>
                    </div>
                  </div>

                  {/* E-MAIL ATUAL */}
                  <div className="border-t border-slate-100 pt-6">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <Label
                          htmlFor="current-email"
                          className="text-sm font-medium text-slate-700"
                        >
                          E-mail atual
                        </Label>

                        <div className="relative mt-2">
                          <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                          <Input
                            id="current-email"
                            value={user?.email ?? ""}
                            disabled
                            className="h-11 rounded-xl border-slate-200 bg-slate-50 pl-10 text-slate-600 disabled:cursor-not-allowed disabled:opacity-100"
                          />
                        </div>
                      </div>

                      <div
                        className={`inline-flex h-9 shrink-0 items-center gap-2 self-start rounded-full px-3 text-sm font-medium sm:mb-1 ${
                          user?.email_verified
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {user?.email_verified ? (
                          <>
                            <BadgeCheck className="h-4 w-4" />
                            Verificado
                          </>
                        ) : (
                          <>
                            <BadgeX className="h-4 w-4" />
                            Não verificado
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* VERIFICAR E-MAIL */}
                  {!user?.email_verified && (
                    <div className="rounded-2xl border border-amber-200/70 bg-amber-50/60 p-4 sm:p-5">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-amber-600 shadow-sm">
                          <Mail className="h-4 w-4" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold text-slate-900">
                            Verifique seu e-mail
                          </h3>

                          <p className="mt-1 text-sm leading-6 text-slate-600">
                            Enviaremos um código de 6 números para o seu
                            endereço atual.
                          </p>

                          {!emailVerificationRequested ? (
                            <Button
                              type="button"
                              variant="outline"
                              onClick={
                                handleRequestEmailVerification
                              }
                              disabled={
                                emailVerificationLoading
                              }
                              className="mt-4 h-10 w-full rounded-xl border-amber-200 bg-white hover:bg-amber-50 sm:w-auto"
                            >
                              <Send className="h-4 w-4" />
                              {emailVerificationLoading
                                ? "Enviando..."
                                : "Enviar código"}
                            </Button>
                          ) : (
                            <div className="mt-4 space-y-3">
                              <div>
                                <Label
                                  htmlFor="verification-code"
                                  className="text-sm text-slate-700"
                                >
                                  Código de verificação
                                </Label>

                                <Input
                                  id="verification-code"
                                  value={
                                    emailVerificationCode
                                  }
                                  onChange={(event) =>
                                    setEmailVerificationCode(
                                      event.target.value
                                        .replace(/\D/g, "")
                                        .slice(0, 6),
                                    )
                                  }
                                  inputMode="numeric"
                                  maxLength={6}
                                  placeholder="000000"
                                  className="mt-2 h-11 w-full rounded-xl border-slate-200 bg-white text-center text-lg tracking-[0.35em] sm:max-w-[220px]"
                                />
                              </div>

                              <div className="flex flex-col gap-2 sm:flex-row">
                                <Button
                                  type="button"
                                  onClick={
                                    handleConfirmEmailVerification
                                  }
                                  disabled={
                                    emailVerificationLoading ||
                                    emailVerificationCode.length !== 6
                                  }
                                  className="h-10 w-full rounded-xl sm:w-auto"
                                >
                                  <Check className="h-4 w-4" />
                                  {emailVerificationLoading
                                    ? "Confirmando..."
                                    : "Confirmar código"}
                                </Button>

                                <Button
                                  type="button"
                                  variant="ghost"
                                  onClick={
                                    handleRequestEmailVerification
                                  }
                                  disabled={
                                    emailVerificationLoading
                                  }
                                  className="h-10 w-full rounded-xl sm:w-auto"
                                >
                                  <RefreshCw className="h-4 w-4" />
                                  Reenviar
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ALTERAR E-MAIL */}
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-primary shadow-sm">
                        <Mail className="h-4 w-4" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-slate-900">
                          Alterar e-mail
                        </h3>

                        <p className="mt-1 text-sm leading-6 text-slate-500">
                          O novo endereço só será salvo depois da confirmação
                          do código enviado para ele.
                        </p>

                        <div className="mt-5 space-y-4">
                          <div>
                            <Label
                              htmlFor="new-email"
                              className="text-sm text-slate-700"
                            >
                              Novo e-mail
                            </Label>

                            <Input
                              id="new-email"
                              type="email"
                              value={newEmail}
                              onChange={(event) =>
                                setNewEmail(
                                  event.target.value,
                                )
                              }
                              placeholder="novo@email.com"
                              disabled={
                                emailChangeLoading ||
                                emailChangeRequested
                              }
                              className="mt-2 h-11 rounded-xl border-slate-200 bg-white"
                            />
                          </div>

                          <div>
                            <Label
                              htmlFor="email-password"
                              className="text-sm text-slate-700"
                            >
                              Senha atual
                            </Label>

                            <div className="relative mt-2">
                              <Input
                                id="email-password"
                                type={
                                  showEmailChangePassword
                                    ? "text"
                                    : "password"
                                }
                                value={
                                  emailChangePassword
                                }
                                onChange={(event) =>
                                  setEmailChangePassword(
                                    event.target.value,
                                  )
                                }
                                placeholder="Confirme sua senha"
                                disabled={
                                  emailChangeLoading ||
                                  emailChangeRequested
                                }
                                className="h-11 rounded-xl border-slate-200 bg-white pr-11"
                              />

                              <button
                                type="button"
                                onClick={() =>
                                  setShowEmailChangePassword(
                                    (current) =>
                                      !current,
                                  )
                                }
                                className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                                aria-label={
                                  showEmailChangePassword
                                    ? "Ocultar senha"
                                    : "Mostrar senha"
                                }
                              >
                                {showEmailChangePassword ? (
                                  <EyeOff className="h-4 w-4" />
                                ) : (
                                  <Eye className="h-4 w-4" />
                                )}
                              </button>
                            </div>
                          </div>

                          {!emailChangeRequested ? (
                            <Button
                              type="button"
                              variant="outline"
                              onClick={
                                handleRequestEmailChange
                              }
                              disabled={
                                emailChangeLoading ||
                                !newEmail.trim() ||
                                !emailChangePassword
                              }
                              className="h-10 w-full rounded-xl border-primary/20 bg-white text-primary hover:bg-primary/5 hover:text-primary sm:w-auto"
                            >
                              <Send className="h-4 w-4" />
                              {emailChangeLoading
                                ? "Enviando..."
                                : "Enviar código"}
                            </Button>
                          ) : (
                            <div className="space-y-3 rounded-2xl border border-primary/15 bg-primary/[0.03] p-4">
                              <div>
                                <Label
                                  htmlFor="email-change-code"
                                  className="text-sm text-slate-700"
                                >
                                  Código enviado para o novo e-mail
                                </Label>

                                <Input
                                  id="email-change-code"
                                  value={
                                    emailChangeCode
                                  }
                                  onChange={(event) =>
                                    setEmailChangeCode(
                                      event.target.value
                                        .replace(/\D/g, "")
                                        .slice(0, 6),
                                    )
                                  }
                                  inputMode="numeric"
                                  maxLength={6}
                                  placeholder="000000"
                                  className="mt-2 h-11 w-full rounded-xl border-slate-200 bg-white text-center text-lg tracking-[0.35em] sm:max-w-[220px]"
                                />
                              </div>

                              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                                <Button
                                  type="button"
                                  onClick={
                                    handleConfirmEmailChange
                                  }
                                  disabled={
                                    emailChangeLoading ||
                                    emailChangeCode.length !== 6
                                  }
                                  className="h-10 w-full rounded-xl sm:w-auto"
                                >
                                  <Check className="h-4 w-4" />
                                  {emailChangeLoading
                                    ? "Confirmando..."
                                    : "Confirmar novo e-mail"}
                                </Button>

                                <Button
                                  type="button"
                                  variant="ghost"
                                  onClick={
                                    handleRequestEmailChange
                                  }
                                  disabled={
                                    emailChangeLoading
                                  }
                                  className="h-10 w-full rounded-xl sm:w-auto"
                                >
                                  <RefreshCw className="h-4 w-4" />
                                  Reenviar
                                </Button>

                                <Button
                                  type="button"
                                  variant="ghost"
                                  onClick={() => {
                                    setEmailChangeRequested(
                                      false,
                                    );
                                    setEmailChangeCode("");
                                  }}
                                  disabled={
                                    emailChangeLoading
                                  }
                                  className="h-10 w-full rounded-xl text-slate-500 sm:w-auto"
                                >
                                  Cancelar alteração
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* RESUMO DA CONTA */}
                  <div className="grid gap-3 border-t border-slate-100 pt-6 sm:grid-cols-2">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        Tipo de usuário
                      </p>
                      <p className="mt-1.5 font-medium text-slate-800">
                        {roleLabel}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-4">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        Status da conta
                      </p>

                      <div className="mt-1.5 flex items-center gap-2">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            user?.is_active
                              ? "bg-emerald-500"
                              : "bg-red-500"
                          }`}
                        />
                        <p className="font-medium text-slate-800">
                          {user?.is_active
                            ? "Ativa"
                            : "Inativa"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* =================================================
                COLUNA DIREITA
            ================================================= */}
            <div className="min-w-0 space-y-6">
              {/* SEGURANÇA */}
              <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm sm:rounded-3xl">
                <div className="border-b border-slate-100 px-4 py-4 sm:px-6 sm:py-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Shield className="h-5 w-5" />
                    </div>

                    <div>
                      <h2 className="font-semibold text-slate-950">
                        Segurança
                      </h2>
                      <p className="mt-0.5 text-sm text-slate-500">
                        Atualize sua senha de acesso.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-5 p-4 sm:p-6">
                  {/* SENHA ATUAL */}
                  <div>
                    <Label
                      htmlFor="current-password"
                      className="text-sm font-medium text-slate-700"
                    >
                      Senha atual
                    </Label>

                    <div className="relative mt-2">
                      <Input
                        id="current-password"
                        type={
                          showCurrentPassword
                            ? "text"
                            : "password"
                        }
                        value={
                          currentPassword
                        }
                        onChange={(event) =>
                          setCurrentPassword(
                            event.target.value,
                          )
                        }
                        placeholder="Digite sua senha atual"
                        disabled={
                          passwordLoading
                        }
                        className="h-11 rounded-xl border-slate-200 pr-11"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setShowCurrentPassword(
                            (current) =>
                              !current,
                          )
                        }
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                        aria-label={
                          showCurrentPassword
                            ? "Ocultar senha"
                            : "Mostrar senha"
                        }
                      >
                        {showCurrentPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* NOVA SENHA */}
                  <div>
                    <Label
                      htmlFor="new-password"
                      className="text-sm font-medium text-slate-700"
                    >
                      Nova senha
                    </Label>

                    <div className="relative mt-2">
                      <Input
                        id="new-password"
                        type={
                          showNewPassword
                            ? "text"
                            : "password"
                        }
                        value={
                          newPassword
                        }
                        onChange={(event) =>
                          setNewPassword(
                            event.target.value,
                          )
                        }
                        placeholder="Mínimo de 6 caracteres"
                        disabled={
                          passwordLoading
                        }
                        className="h-11 rounded-xl border-slate-200 pr-11"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setShowNewPassword(
                            (current) =>
                              !current,
                          )
                        }
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                        aria-label={
                          showNewPassword
                            ? "Ocultar senha"
                            : "Mostrar senha"
                        }
                      >
                        {showNewPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* CONFIRMAR SENHA */}
                  <div>
                    <Label
                      htmlFor="confirm-password"
                      className="text-sm font-medium text-slate-700"
                    >
                      Confirmar nova senha
                    </Label>

                    <div className="relative mt-2">
                      <Input
                        id="confirm-password"
                        type={
                          showConfirmPassword
                            ? "text"
                            : "password"
                        }
                        value={
                          confirmNewPassword
                        }
                        onChange={(event) =>
                          setConfirmNewPassword(
                            event.target.value,
                          )
                        }
                        placeholder="Digite a nova senha novamente"
                        disabled={
                          passwordLoading
                        }
                        className="h-11 rounded-xl border-slate-200 pr-11"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setShowConfirmPassword(
                            (current) =>
                              !current,
                          )
                        }
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                        aria-label={
                          showConfirmPassword
                            ? "Ocultar senha"
                            : "Mostrar senha"
                        }
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <Button
                    type="button"
                    onClick={
                      handleChangePassword
                    }
                    disabled={
                      passwordLoading ||
                      !currentPassword ||
                      newPassword.length < 6 ||
                      !confirmNewPassword
                    }
                    className="h-11 w-full rounded-xl"
                  >
                    <KeyRound className="h-4 w-4" />

                    {passwordLoading
                      ? "Atualizando..."
                      : "Atualizar senha"}
                  </Button>

                  {/* ESQUECI A SENHA */}
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-primary shadow-sm">
                        <KeyRound className="h-4 w-4" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-slate-800">
                          Esqueceu sua senha?
                        </p>

                        <p className="mt-1 text-sm leading-6 text-slate-500">
                          Você também pode redefinir sua senha recebendo
                          um código no e-mail.
                        </p>

                        <Button
                          type="button"
                          variant="link"
                          onClick={() =>
                            router.push(
                              "/admin/esqueci-senha",
                            )
                          }
                          className="mt-2 h-auto max-w-full whitespace-normal p-0 text-left text-primary"
                        >
                          Redefinir senha por e-mail
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* SESSÃO */}
              <div className="min-w-0 overflow-hidden rounded-2xl border border-red-200/70 bg-white shadow-sm sm:rounded-3xl">
                <div className="p-4 sm:p-6">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                      <LogOut className="h-5 w-5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h2 className="font-semibold text-slate-950">
                        Encerrar sessão
                      </h2>

                      <p className="mt-1 text-sm leading-6 text-slate-500">
                        Você precisará entrar novamente para acessar o painel.
                      </p>

                      <Button
                        type="button"
                        variant="destructive"
                        onClick={() =>
                          setLogoutConfirmOpen(true)
                        }
                        disabled={
                          logoutLoading
                        }
                        className="mt-4 h-10 w-full rounded-xl sm:w-auto"
                      >
                        <LogOut className="h-4 w-4" />
                        Encerrar sessão
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEEDBACK GERAL */}
      <ConfirmDialog
        open={feedback.open}
        onOpenChange={(open) =>
          setFeedback((current) => ({
            ...current,
            open,
          }))
        }
        type={feedback.type}
        title={feedback.title}
        description={feedback.description}
        closeText={feedback.closeText}
      />

      {/* CONFIRMAÇÃO DE LOGOUT */}
      <ConfirmDialog
        open={logoutConfirmOpen}
        onOpenChange={setLogoutConfirmOpen}
        type="danger"
        title="Encerrar sessão?"
        description="Você precisará fazer login novamente para acessar o painel administrativo."
        confirmText="Sair da conta"
        loading={logoutLoading}
        onConfirm={handleLogout}
      />
    </main>
  );
}