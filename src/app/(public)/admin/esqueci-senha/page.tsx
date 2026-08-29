"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  RefreshCw,
  Send,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  forgotPassword,
  resetPassword,
} from "@/services/authService";

type Step = "EMAIL" | "CODE";

export default function ForgotPasswordPage() {
  const router = useRouter();

  const [step, setStep] =
    useState<Step>("EMAIL");

  const [email, setEmail] =
    useState("");

  const [code, setCode] =
    useState("");

  const [newPassword, setNewPassword] =
    useState("");

  const [
    confirmPassword,
    setConfirmPassword,
  ] = useState("");

  const [
    requestLoading,
    setRequestLoading,
  ] = useState(false);

  const [
    resetLoading,
    setResetLoading,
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
     SOLICITAR CÓDIGO
  ========================================================= */

  async function handleRequestCode() {
    try {
      const normalizedEmail =
        email.trim().toLowerCase();

      if (!normalizedEmail) {
        alert("Informe seu e-mail");
        return;
      }

      setRequestLoading(true);

      const result =
        await forgotPassword(
          normalizedEmail,
        );

      /*
        Mesmo que o e-mail não exista,
        o backend retorna uma mensagem
        genérica por segurança.
      */
      setStep("CODE");

      alert(result.message);
    } catch (error) {
      console.error(error);

      if (error instanceof Error) {
        alert(error.message);
        return;
      }

      alert(
        "Erro ao solicitar recuperação de senha",
      );
    } finally {
      setRequestLoading(false);
    }
  }


  /* =========================================================
     REENVIAR CÓDIGO
  ========================================================= */

  async function handleResendCode() {
    try {
      const normalizedEmail =
        email.trim().toLowerCase();

      setRequestLoading(true);

      const result =
        await forgotPassword(
          normalizedEmail,
        );

      alert(result.message);
    } catch (error) {
      console.error(error);

      if (error instanceof Error) {
        alert(error.message);
        return;
      }

      alert(
        "Erro ao reenviar código",
      );
    } finally {
      setRequestLoading(false);
    }
  }


  /* =========================================================
     REDEFINIR SENHA
  ========================================================= */

  async function handleResetPassword() {
    try {
      const normalizedEmail =
        email.trim().toLowerCase();

      const normalizedCode =
        code.trim();

      if (
        !/^\d{6}$/.test(
          normalizedCode,
        )
      ) {
        alert(
          "Digite o código de 6 números",
        );
        return;
      }

      if (newPassword.length < 6) {
        alert(
          "A nova senha deve ter pelo menos 6 caracteres",
        );
        return;
      }

      if (
        newPassword !==
        confirmPassword
      ) {
        alert(
          "As senhas não coincidem",
        );
        return;
      }

      setResetLoading(true);

      const result =
        await resetPassword({
          email:
            normalizedEmail,

          code:
            normalizedCode,

          new_password:
            newPassword,

          confirm_password:
            confirmPassword,
        });

      alert(result.message);

      /*
        Redireciona para o login
        após a senha ser redefinida.
      */
      router.replace(
        "/admin/login",
      );
    } catch (error) {
      console.error(error);

      if (error instanceof Error) {
        alert(error.message);
        return;
      }

      alert(
        "Erro ao redefinir senha",
      );
    } finally {
      setResetLoading(false);
    }
  }


  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md">

        {/* VOLTAR */}

        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            if (step === "CODE") {
              setStep("EMAIL");
              setCode("");
              setNewPassword("");
              setConfirmPassword("");
              return;
            }

            router.push(
              "/admin/login",
            );
          }}
          className="mb-4"
        >
          <ArrowLeft size={17} />

          {step === "CODE"
            ? "Voltar"
            : "Voltar para o login"}
        </Button>


        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">

          {/* CABEÇALHO */}

          <div className="mb-6 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
              <KeyRound className="h-6 w-6 text-primary" />
            </div>

            <h1 className="text-2xl font-bold text-card-foreground">
              Redefinir senha
            </h1>

            <p className="mt-2 text-sm text-muted-foreground">
              {step === "EMAIL"
                ? "Informe o e-mail da sua conta para receber um código de recuperação."
                : "Digite o código recebido e escolha sua nova senha."}
            </p>
          </div>


          {/* =================================================
              ETAPA 1 - E-MAIL
          ================================================= */}

          {step === "EMAIL" && (
            <div className="space-y-5">

              <div>
                <Label>
                  E-mail
                </Label>

                <div className="relative mt-2">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                  <Input
                    type="email"
                    value={email}
                    onChange={(event) =>
                      setEmail(
                        event.target.value,
                      )
                    }
                    placeholder="seu@email.com"
                    autoComplete="email"
                    disabled={
                      requestLoading
                    }
                    className="pl-10"
                    onKeyDown={(event) => {
                      if (
                        event.key === "Enter"
                      ) {
                        handleRequestCode();
                      }
                    }}
                  />
                </div>
              </div>


              <Button
                type="button"
                onClick={
                  handleRequestCode
                }
                disabled={
                  requestLoading ||
                  !email.trim()
                }
                className="w-full"
              >
                <Send size={17} />

                {requestLoading
                  ? "Enviando..."
                  : "Enviar código"}
              </Button>


              <p className="text-center text-xs text-muted-foreground">
                Se existir uma conta
                vinculada ao e-mail
                informado, enviaremos um
                código de recuperação.
              </p>
            </div>
          )}


          {/* =================================================
              ETAPA 2 - CÓDIGO + NOVA SENHA
          ================================================= */}

          {step === "CODE" && (
            <div className="space-y-5">

              {/* E-MAIL */}

              <div>
                <Label>
                  E-mail
                </Label>

                <div className="relative mt-2">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                  <Input
                    value={email}
                    disabled
                    className="pl-10 disabled:opacity-70"
                  />
                </div>
              </div>


              {/* CÓDIGO */}

              <div>
                <Label>
                  Código de recuperação
                </Label>

                <Input
                  value={code}
                  onChange={(event) =>
                    setCode(
                      event.target.value
                        .replace(
                          /\D/g,
                          "",
                        )
                        .slice(0, 6),
                    )
                  }
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="000000"
                  disabled={
                    resetLoading
                  }
                  className="mt-2 text-center text-xl tracking-[0.4em]"
                />

                <p className="mt-2 text-xs text-muted-foreground">
                  O código possui 6
                  números e expira em
                  poucos minutos.
                </p>
              </div>


              {/* NOVA SENHA */}

              <div>
                <Label>
                  Nova senha
                </Label>

                <div className="relative mt-2">
                  <Input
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
                    autoComplete="new-password"
                    placeholder="Mínimo de 6 caracteres"
                    disabled={
                      resetLoading
                    }
                    className="pr-10"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowNewPassword(
                        (current) =>
                          !current,
                      )
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showNewPassword ? (
                      <EyeOff
                        size={18}
                      />
                    ) : (
                      <Eye
                        size={18}
                      />
                    )}
                  </button>
                </div>
              </div>


              {/* CONFIRMAR SENHA */}

              <div>
                <Label>
                  Confirmar nova senha
                </Label>

                <div className="relative mt-2">
                  <Input
                    type={
                      showConfirmPassword
                        ? "text"
                        : "password"
                    }
                    value={
                      confirmPassword
                    }
                    onChange={(event) =>
                      setConfirmPassword(
                        event.target.value,
                      )
                    }
                    autoComplete="new-password"
                    placeholder="Digite a nova senha novamente"
                    disabled={
                      resetLoading
                    }
                    className="pr-10"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword(
                        (current) =>
                          !current,
                      )
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showConfirmPassword ? (
                      <EyeOff
                        size={18}
                      />
                    ) : (
                      <Eye
                        size={18}
                      />
                    )}
                  </button>
                </div>
              </div>


              {/* REDEFINIR */}

              <Button
                type="button"
                onClick={
                  handleResetPassword
                }
                disabled={
                  resetLoading ||
                  code.length !== 6 ||
                  newPassword.length < 6 ||
                  !confirmPassword
                }
                className="w-full"
              >
                <Check size={17} />

                {resetLoading
                  ? "Redefinindo..."
                  : "Redefinir senha"}
              </Button>


              {/* REENVIAR */}

              <Button
                type="button"
                variant="ghost"
                onClick={
                  handleResendCode
                }
                disabled={
                  requestLoading ||
                  resetLoading
                }
                className="w-full"
              >
                <RefreshCw size={16} />

                {requestLoading
                  ? "Enviando..."
                  : "Reenviar código"}
              </Button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}