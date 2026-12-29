"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { useFeedback } from "@/context/FeedbackContext";
import { LoginError } from "@/services/authService";
import { ApiConnectionError } from "@/services/api";
import { useRouter } from "next/navigation";

import { useAuth } from "@/context/AuthContext";

import {
  getMyRestaurants,
  saveSelectedRestaurant,
} from "@/services/restaurantService";

export default function LoginPage() {
  const router = useRouter();
  const { signIn } = useAuth();
  const feedback = useFeedback();
  const [visible, setVisible] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(event: FormEvent) {
    event.preventDefault();

    let signedIn = false;
    try {
      setVisible(false);
      setLoading(true);

      const user = await signIn({
        email,
        password,
      });

      signedIn = true;
      if (user.role === "MASTER") {
        router.push("/master");
        return;
      }

      const restaurants =
        await getMyRestaurants();

      if (restaurants.length === 0) {
        router.push(
          "/admin/restaurantes/novo",
        );
        return;
      }

      if (restaurants.length === 1) {
        saveSelectedRestaurant(
          restaurants[0],
        );

        router.push("/admin");
        return;
      }

      router.push(
        "/admin/restaurantes/selecionar",
      );
    } catch (error) {
      if (error instanceof LoginError) {
        if (error.kind === "credentials") feedback.warning("Confira seus dados", error.message);
        else if (error.kind === "limit") feedback.warning("Muitas tentativas", error.message);
        else feedback.error("Não foi possível entrar", error.message);
      } else if (error instanceof ApiConnectionError) {
        feedback.error("Falha de conexão", error.message);
      } else if (signedIn) {
        feedback.error("Não foi possível carregar seus restaurantes", "Atualize a página para tentar novamente.");
      } else {
        feedback.error("Não foi possível entrar", "Tente novamente em instantes.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="sv-panel sv-auth">
      <section className="sv-surface sv-card w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-2xl">
            🔐
          </div>

          <h1 className="sv-page-title">
            Acesse sua conta
          </h1>

          <p className="sv-page-description">
            Entre para gerenciar o cardápio
            do seu restaurante.
          </p>
        </div>

        <form
          onSubmit={handleLogin}
          className="space-y-4"
        >
          <div>
            <label htmlFor="login-email" className="mb-2 block text-sm font-medium text-foreground">
              E-mail
            </label>

            <input
              id="login-email"
              type="email"
              placeholder="Digite seu e-mail"
              value={email}
              onChange={(event) =>
                setEmail(event.target.value)
              }
              autoComplete="email"
              required
              disabled={loading}
              className="sv-field"
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label htmlFor="login-password" className="block text-sm font-medium text-foreground">
                Senha
              </label>

              <Link
                href="/admin/esqueci-senha"
                className="text-xs font-medium text-primary hover:underline"
              >
                Esqueceu sua senha?
              </Link>
            </div>

            <div className="relative">
              <input
                id="login-password"
                type={visible ? "text" : "password"}
                placeholder="Digite sua senha"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
                disabled={loading}
                className="sv-field pr-12"
              />
              <button
                type="button"
                aria-controls="login-password"
                aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
                title={visible ? "Ocultar senha" : "Mostrar senha"}
                onClick={() => setVisible((current) => !current)}
                disabled={loading}
                className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-xl text-muted-foreground hover:text-primary focus-visible:outline-2 focus-visible:outline-ring"
              >
                {visible ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={
              loading ||
              !email.trim() ||
              !password
            }
            className="sv-action w-full"
          >
            {loading
              ? "Entrando..."
              : "Entrar"}
          </button>
        </form>
      </section>
    </main>
  );
}