"use client";

import { type FormEvent, useEffect, useState } from "react";

type EtapaCadastro = "formulario" | "verificacao" | "concluido";

type ApiResposta = {
  message?: string;
  email?: string;
};

// Em desenvolvimento, usa localhost. Em produção, defina NEXT_PUBLIC_API_URL.
const API_URL =
  process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "") ||
  (process.env.NODE_ENV === "development" ? "http://localhost:3333" : "");

async function enviarParaApi(
  caminho: string,
  dados: Record<string, string>,
): Promise<ApiResposta> {
  if (!API_URL) {
    throw new Error("A URL da API não foi configurada no frontend.");
  }

  let resposta: Response;

  try {
    resposta = await fetch(`${API_URL}${caminho}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dados),
      cache: "no-store",
      credentials: "omit", // As rotas de cadastro são públicas.
    });
  } catch {
    throw new Error(
      "Não foi possível conectar à API do Serviu. Verifique sua conexão e tente novamente.",
    );
  }

  const resultado: ApiResposta = await resposta.json().catch(() => ({}));

  if (!resposta.ok) {
    throw new Error(
      resultado.message ||
        `Não foi possível concluir a solicitação (HTTP ${resposta.status}).`,
    );
  }

  return resultado;
}

function mensagemDeErro(erro: unknown): string {
  return erro instanceof Error
    ? erro.message
    : "Ocorreu um erro inesperado. Tente novamente.";
}

export default function Home() {
  const [etapa, setEtapa] = useState<EtapaCadastro>("formulario");

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [emailCadastro, setEmailCadastro] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [cpf, setCpf] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [codigo, setCodigo] = useState("");

  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [carregandoCadastro, setCarregandoCadastro] = useState(false);
  const [carregandoVerificacao, setCarregandoVerificacao] = useState(false);
  const [carregandoReenvio, setCarregandoReenvio] = useState(false);
  const [segundosReenvio, setSegundosReenvio] = useState(0);

  useEffect(() => {
    if (segundosReenvio <= 0) return;

    const timeout = setTimeout(() => {
      setSegundosReenvio((segundos) => Math.max(0, segundos - 1));
    }, 1000);

    return () => clearTimeout(timeout);
  }, [segundosReenvio]);

  function validarCpf(valor: string) {
    const numeros = valor.replace(/\D/g, "");
    if (!/^\d{11}$/.test(numeros) || /^(\d)\1{10}$/.test(numeros)) return false;
    const digito = (tam: number) => {
      let soma = 0;
      for (let i = 0; i < tam; i++) soma += Number(numeros[i]) * (tam + 1 - i);
      const resto = (soma * 10) % 11;
      return resto === 10 ? 0 : resto;
    };
    return digito(9) === Number(numeros[9]) && digito(10) === Number(numeros[10]);
  }

  function formatarCpf(valor: string) {
    const n = valor.replace(/\D/g, "").slice(0, 11);
    return n.replace(/^(\d{3})(\d)/, "$1.$2")
      .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
      .replace(/(\d{3}\.\d{3}\.\d{3})(\d)/, "$1-$2");
  }

  function formatarWhatsapp(valor: string) {
    const numeros = valor.replace(/\D/g, "").slice(0, 11);

    if (numeros.length <= 2) {
      return numeros.length ? `(${numeros}` : "";
    }

    if (numeros.length <= 6) {
      return `(${numeros.slice(0, 2)}) ${numeros.slice(2)}`;
    }

    if (numeros.length <= 10) {
      return `(${numeros.slice(0, 2)}) ${numeros.slice(2, 6)}-${numeros.slice(6)}`;
    }

    return `(${numeros.slice(0, 2)}) ${numeros.slice(2, 7)}-${numeros.slice(7)}`;
  }

  function irParaVerificacao() {
    const emailNormalizado = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNormalizado)) {
      setErro("Digite um e-mail válido para continuar.");
      return;
    }

    setEmailCadastro(emailNormalizado);
    setCodigo("");
    setErro("");
    setMensagem("Se você já iniciou o cadastro, use o código recebido ou solicite um novo.");
    setSegundosReenvio(0);
    setEtapa("verificacao");
  }

  async function handleCadastro(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (carregandoCadastro) return;

    setErro("");
    setMensagem("");

    if (nome.trim().length < 3) {
      setErro("Informe seu nome completo.");
      return;
    }

    if (!validarCpf(cpf)) {
      setErro("Informe um CPF válido.");
      return;
    }

    if (whatsapp.replace(/\D/g, "").length !== 11) {
      setErro("Informe um WhatsApp válido com DDD.");
      return;
    }

    if (senha.length < 8 || senha.length > 72) {
      setErro("A senha precisa ter entre 8 e 72 caracteres.");
      return;
    }

    if (senha !== confirmarSenha) {
      setErro("As senhas não coincidem.");
      return;
    }

    const emailNormalizado = email.trim().toLowerCase();
    setCarregandoCadastro(true);

    try {
      const resultado = await enviarParaApi("/auth/register", {
        name: nome.trim(),
        email: emailNormalizado,
        cpf: cpf.replace(/\D/g, ""),
        whatsapp: whatsapp.replace(/\D/g, ""),
        password: senha,
      });

      setEmailCadastro(resultado.email || emailNormalizado);
      setSenha("");
      setConfirmarSenha("");
      setCodigo("");
      setSegundosReenvio(60);
      setMensagem(resultado.message || "Código enviado. Confira seu e-mail.");
      setEtapa("verificacao");
    } catch (erroCapturado) {
      const texto = mensagemDeErro(erroCapturado);

      if (texto.toLowerCase().includes("cadastro pendente")) {
        setEmailCadastro(emailNormalizado);
        setSenha("");
        setConfirmarSenha("");
        setCodigo("");
        setSegundosReenvio(0);
        setMensagem("Este cadastro já foi iniciado. Confirme seu código ou solicite outro.");
        setEtapa("verificacao");
      } else {
        setErro(texto);
      }
    } finally {
      setCarregandoCadastro(false);
    }
  }

  async function handleVerificacao(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (carregandoVerificacao) return;

    setErro("");
    setMensagem("");

    if (!/^\d{6}$/.test(codigo)) {
      setErro("Digite um código de 6 números.");
      return;
    }

    setCarregandoVerificacao(true);

    try {
      await enviarParaApi("/auth/verify-email", {
        email: emailCadastro,
        code: codigo,
      });

      setCodigo("");
      setSenha("");
      setConfirmarSenha("");
      setEtapa("concluido");
    } catch (erroCapturado) {
      setErro(mensagemDeErro(erroCapturado));
    } finally {
      setCarregandoVerificacao(false);
    }
  }

  async function handleReenviarCodigo() {
    if (carregandoReenvio || segundosReenvio > 0 || !emailCadastro) return;

    setErro("");
    setMensagem("");
    setCarregandoReenvio(true);

    try {
      const resultado = await enviarParaApi("/auth/resend-code", {
        email: emailCadastro,
      });

      setMensagem(resultado.message || "Solicitação de reenvio realizada.");
      setSegundosReenvio(60);
    } catch (erroCapturado) {
      const texto = mensagemDeErro(erroCapturado);
      const espera = texto.match(/aguarde\s+(\d+)\s+segundos?/i);
      if (espera) setSegundosReenvio(Number(espera[1]));
      setErro(texto);
    } finally {
      setCarregandoReenvio(false);
    }
  }

  function voltarCadastro() {
    if (carregandoCadastro || carregandoVerificacao || carregandoReenvio) return;
    setErro("");
    setMensagem("");
    setCodigo("");
    setEtapa("formulario");
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10";

  const labelClass =
    "mb-2 block text-left text-sm font-semibold text-slate-700";

  return (
    <main className="sv-landing min-h-screen bg-[#f8fafc] text-slate-900">
      {/* HEADER */}
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-6 sm:py-6">
        <a
          href="#inicio"
          className="text-3xl font-black tracking-tight text-orange-600"
        >
          serviu<span className="text-slate-900">.</span>
        </a>

        <nav className="hidden items-center gap-8 text-sm font-medium md:flex">
          <a href="#beneficios" className="hover:text-orange-600">
            Benefícios
          </a>

          <a href="#como-funciona" className="hover:text-orange-600">
            Como funciona
          </a>

          <a href="#cadastro" className="hover:text-orange-600">
            Começar
          </a>
        </nav>

        <a
          href="#cadastro"
          className="rounded-xl bg-orange-600 px-3 py-3 text-sm sm:px-5 font-semibold text-white transition hover:bg-orange-700"
        >
          Criar minha conta
        </a>
      </header>

      {/* HERO */}
      <section
        id="inicio"
        className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 sm:px-6 md:grid-cols-2 md:gap-12 md:py-28"
      >
        <div>
          <span className="inline-block rounded-full bg-orange-100 px-4 py-2 text-sm font-semibold text-orange-700">
            Seu restaurante mais digital
          </span>

          <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight md:text-6xl">
            Seu cardápio digital,
            <span className="text-orange-600">
              {" "}
              simples de gerenciar.
            </span>
          </h1>

          <p className="mt-6 max-w-lg text-lg leading-relaxed text-slate-600">
            Organize produtos, categorias, imagens e promoções em um só
            lugar. Compartilhe seu cardápio com os clientes por um link.
          </p>

          <div className="mt-8 flex flex-wrap gap-4">
            <a
              href="#cadastro"
              className="rounded-xl bg-orange-600 px-7 py-4 font-bold text-white shadow-lg shadow-orange-600/20 transition hover:bg-orange-700"
            >
              Criar meu cardápio →
            </a>

            <a
              href="#como-funciona"
              className="rounded-xl border border-slate-300 bg-white px-7 py-4 font-semibold transition hover:bg-slate-50"
            >
              Como funciona
            </a>
          </div>

          <p className="mt-5 text-sm text-slate-500">
            Comece configurando seu restaurante em poucos passos.
          </p>
        </div>

        {/* PREVIEW */}
        <div className="relative">
          <div className="absolute -inset-5 rounded-[40px] bg-orange-200/40 blur-3xl" />

          <div className="relative mx-auto max-w-sm rounded-[32px] border border-slate-200 bg-white p-5 shadow-2xl">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs text-slate-400">
                  Cardápio digital
                </p>

                <h3 className="text-xl font-bold">
                  Burger House 🍔
                </h3>
              </div>

              <div className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-700">
                Aberto
              </div>
            </div>

            <div className="rounded-2xl bg-orange-500 p-4 sm:p-6 text-white">
              <p className="text-sm font-medium">
                Oferta especial
              </p>

              <h4 className="mt-2 text-2xl font-extrabold">
                Combo da casa
              </h4>

              <p className="mt-2 text-sm text-orange-100">
                Hambúrguer + batata + bebida
              </p>

              <p className="mt-4 text-2xl font-bold">
                R$ 34,90
              </p>
            </div>

            <div className="mt-6">
              <h4 className="mb-4 font-bold">
                Mais pedidos
              </h4>

              {[
                {
                  nome: "Burger Clássico",
                  preco: "R$ 24,90",
                  emoji: "🍔",
                },
                {
                  nome: "Batata Especial",
                  preco: "R$ 17,90",
                  emoji: "🍟",
                },
                {
                  nome: "Milk-shake",
                  preco: "R$ 15,90",
                  emoji: "🥤",
                },
              ].map((produto) => (
                <div
                  key={produto.nome}
                  className="mb-3 flex items-center gap-3 rounded-xl border border-slate-100 p-3"
                >
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-3xl">
                    {produto.emoji}
                  </div>

                  <div>
                    <p className="font-semibold">
                      {produto.nome}
                    </p>

                    <p className="text-sm font-bold text-orange-600">
                      {produto.preco}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* BENEFÍCIOS */}
      <section id="beneficios" className="bg-white py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mb-14 text-center">
            <h2 className="text-3xl font-extrabold md:text-4xl">
              Tudo para organizar seu cardápio
            </h2>

            <p className="mt-4 text-slate-600">
              Menos complicação para você. Mais praticidade para
              seus clientes.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                icon: "📱",
                titulo: "Cardápio online",
                descricao:
                  "Seus clientes acessam os produtos pelo celular, sem instalar aplicativos.",
              },
              {
                icon: "⚡",
                titulo: "Atualizações rápidas",
                descricao:
                  "Altere preços, descrições e disponibilidade pelo painel.",
              },
              {
                icon: "🎨",
                titulo: "Sua identidade",
                descricao:
                  "Organize categorias, fotos e banners para destacar seus produtos.",
              },
            ].map((item) => (
              <div
                key={item.titulo}
                className="rounded-3xl border border-slate-100 bg-slate-50 p-8"
              >
                <div className="mb-5 text-4xl">
                  {item.icon}
                </div>

                <h3 className="mb-3 text-xl font-bold">
                  {item.titulo}
                </h3>

                <p className="leading-relaxed text-slate-600">
                  {item.descricao}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* COMO FUNCIONA */}
      <section id="como-funciona" className="py-24">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="mb-14 text-center text-3xl font-extrabold md:text-4xl">
            Comece em 3 passos
          </h2>

          <div className="grid gap-8 md:grid-cols-3">
            {[
              {
                numero: "01",
                titulo: "Crie sua conta",
                descricao:
                  "Cadastre seus dados e confirme seu e-mail.",
              },
              {
                numero: "02",
                titulo: "Configure seu restaurante",
                descricao:
                  "Adicione as informações, categorias e produtos.",
              },
              {
                numero: "03",
                titulo: "Compartilhe seu link",
                descricao:
                  "Disponibilize seu cardápio digital para os clientes.",
              },
            ].map((passo) => (
              <div key={passo.numero}>
                <span className="text-5xl font-black text-orange-200">
                  {passo.numero}
                </span>

                <h3 className="mt-4 text-xl font-bold">
                  {passo.titulo}
                </h3>

                <p className="mt-3 text-slate-600">
                  {passo.descricao}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CADASTRO */}
      <section
        id="cadastro"
        className="bg-slate-900 py-24 text-white"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="mb-12 text-center">
            <span className="rounded-full bg-orange-500/10 px-4 py-2 text-sm font-semibold text-orange-400">
              Comece agora
            </span>

            <h2 className="mt-6 text-3xl font-extrabold md:text-5xl">
              Seu próximo cardápio começa aqui.
            </h2>

            <p className="mx-auto mt-5 max-w-xl text-lg text-slate-300">
              Crie sua conta e dê o primeiro passo para
              digitalizar seu restaurante.
            </p>
          </div>

          <div className="mx-auto max-w-2xl overflow-hidden rounded-3xl bg-white text-slate-900 shadow-2xl">
            {/* CABEÇALHO DO FORMULÁRIO */}
            <div className="border-b border-slate-100 px-4 py-6 sm:px-10">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-xl font-extrabold">
                    {etapa === "formulario" && "Crie sua conta"}
                    {etapa === "verificacao" && "Confirme seu e-mail"}
                    {etapa === "concluido" && "Tudo pronto!"}
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    {etapa === "formulario" &&
                      "Preencha seus dados para começar."}

                    {etapa === "verificacao" &&
                      "Estamos quase terminando."}

                    {etapa === "concluido" &&
                      "Sua conta está pronta para acessar."}
                  </p>
                </div>

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-2xl">
                  {etapa === "formulario" && "👤"}
                  {etapa === "verificacao" && "📩"}
                  {etapa === "concluido" && "🎉"}
                </div>
              </div>

              {/* INDICADOR DE ETAPA */}
              <div className="mt-6 flex gap-2">
                <div className="h-2 flex-1 rounded-full bg-orange-500" />

                <div
                  className={`h-2 flex-1 rounded-full ${
                    etapa !== "formulario"
                      ? "bg-orange-500"
                      : "bg-slate-100"
                  }`}
                />

                <div
                  className={`h-2 flex-1 rounded-full ${
                    etapa === "concluido"
                      ? "bg-orange-500"
                      : "bg-slate-100"
                  }`}
                />
              </div>
            </div>

            <div className="px-4 py-6 sm:px-10 sm:py-8">
              {/* ETAPA 1 - FORMULÁRIO */}
              {etapa === "formulario" && (
                <form
                  onSubmit={handleCadastro}
                  className="space-y-5"
                >
                  <div>
                    <label
                      htmlFor="nome"
                      className={labelClass}
                    >
                      Nome completo
                    </label>

                    <input
                      id="nome"
                      type="text"
                      required
                      minLength={3}
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      placeholder="Ex.: João da Silva"
                      autoComplete="name"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="cpf" className={labelClass}>CPF</label>
                    <input
                      id="cpf"
                      type="text"
                      inputMode="numeric"
                      required
                      maxLength={14}
                      value={cpf}
                      onChange={(e) => setCpf(formatarCpf(e.target.value))}
                      placeholder="000.000.000-00"
                      autoComplete="off"
                      className={inputClass}
                    />
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="email"
                        className={labelClass}
                      >
                        E-mail
                      </label>

                      <input
                        id="email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="voce@email.com"
                        autoComplete="email"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="whatsapp"
                        className={labelClass}
                      >
                        WhatsApp
                      </label>

                      <input
                        id="whatsapp"
                        type="tel"
                        required
                        value={whatsapp}
                        onChange={(e) =>
                          setWhatsapp(
                            formatarWhatsapp(e.target.value)
                          )
                        }
                        placeholder="(98) 99999-9999"
                        autoComplete="tel"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="senha"
                        className={labelClass}
                      >
                        Senha
                      </label>

                      <input
                        id="senha"
                        type={mostrarSenha ? "text" : "password"}
                        required
                        minLength={8}
                        value={senha}
                        onChange={(e) => setSenha(e.target.value)}
                        placeholder="Mínimo 8 caracteres"
                        autoComplete="new-password"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="confirmarSenha"
                        className={labelClass}
                      >
                        Confirmar senha
                      </label>

                      <input
                        id="confirmarSenha"
                        type={mostrarSenha ? "text" : "password"}
                        required
                        value={confirmarSenha}
                        onChange={(e) =>
                          setConfirmarSenha(e.target.value)
                        }
                        placeholder="Repita sua senha"
                        autoComplete="new-password"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
                    <input
                      type="checkbox"
                      checked={mostrarSenha}
                      onChange={(e) =>
                        setMostrarSenha(e.target.checked)
                      }
                      className="accent-orange-600"
                    />

                    Mostrar senhas
                  </label>

                  {erro && (
                    <div
                      role="alert"
                      className="rounded-xl bg-red-50 p-4 text-sm font-medium text-red-700"
                    >
                      {erro}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={carregandoCadastro}
                    className="w-full rounded-xl bg-orange-600 px-6 py-4 font-bold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {carregandoCadastro ? "Criando conta e enviando código..." : "Criar minha conta →"}
                  </button>

                  <p className="text-center text-xs leading-relaxed text-slate-400">
                    Enviaremos um código de 6 dígitos para confirmar seu e-mail.
                  </p>

                  <button
                    type="button"
                    onClick={irParaVerificacao}
                    disabled={carregandoCadastro}
                    className="block w-full text-center text-sm font-semibold text-orange-600 hover:underline disabled:opacity-60"
                  >
                    Já comecei meu cadastro / Já tenho um código
                  </button>

                  <p className="text-center text-sm text-slate-500">
                    Já possui uma conta?{" "}
                    <a
                      href="/admin/login"
                      className="font-bold text-orange-600 hover:underline"
                    >
                      Entrar
                    </a>
                  </p>
                </form>
              )}

              {/* ETAPA 2 - VERIFICAÇÃO */}
              {etapa === "verificacao" && (
                <form
                  onSubmit={handleVerificacao}
                  className="space-y-6 text-center"
                >
                  <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-orange-100 text-4xl">
                    📩
                  </div>

                  <div>
                    <h4 className="text-2xl font-extrabold">
                      Verifique seu e-mail
                    </h4>

                    <p className="mt-3 text-sm leading-relaxed text-slate-500">
                      Enviamos um código de 6 dígitos para confirmar seu cadastro.
                      Confira o endereço cadastrado (o código expira em 10 minutos):
                    </p>

                    <p className="mt-2 font-bold text-orange-600">
                      {emailCadastro}
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="codigo"
                      className="mb-3 block text-sm font-semibold text-slate-700"
                    >
                      Código de 6 dígitos
                    </label>

                    <input
                      id="codigo"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      required
                      value={codigo}
                      onChange={(e) =>
                        setCodigo(
                          e.target.value.replace(/\D/g, "").slice(0, 6)
                        )
                      }
                      placeholder="000000"
                      className="mx-auto block w-full max-w-xs rounded-xl border border-slate-200 px-4 py-4 text-center text-3xl font-bold tracking-[0.35em] text-slate-900 outline-none focus:border-orange-500"
                    />
                  </div>

                  {erro && (
                    <div
                      role="alert"
                      className="rounded-xl bg-red-50 p-4 text-sm text-red-700"
                    >
                      {erro}
                    </div>
                  )}

                  {mensagem && (
                    <div
                      role="status"
                      className="rounded-xl bg-orange-50 p-4 text-sm text-orange-700"
                    >
                      {mensagem}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={carregandoVerificacao || carregandoReenvio}
                    className="w-full rounded-xl bg-orange-600 px-6 py-4 font-bold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {carregandoVerificacao ? "Confirmando e-mail..." : "Confirmar e-mail →"}
                  </button>

                  <div className="flex flex-wrap items-center justify-center gap-4 text-sm">
                    <button
                      type="button"
                      onClick={handleReenviarCodigo}
                      disabled={carregandoReenvio || carregandoVerificacao || segundosReenvio > 0}
                      className="font-semibold text-orange-600 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {carregandoReenvio
                        ? "Reenviando..."
                        : segundosReenvio > 0
                          ? `Reenviar em ${segundosReenvio}s`
                          : "Reenviar código"}
                    </button>

                    <button
                      type="button"
                      onClick={voltarCadastro}
                      className="font-semibold text-slate-500 hover:underline"
                    >
                      Voltar ao formulário
                    </button>
                  </div>

                  <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
                    Se ainda não recebeu o e-mail, confira o spam e use "Reenviar código".
                    Um cadastro pendente não pode ser alterado pelo formulário.
                  </p>
                </form>
              )}

              {/* ETAPA 3 - CONCLUÍDO */}
              {etapa === "concluido" && (
                <div className="py-4 text-center">
                  <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-green-100 text-5xl">
                    ✓
                  </div>

                  <h4 className="mt-6 text-3xl font-extrabold">
                    Conta ativada!
                  </h4>

                  <p className="mx-auto mt-4 max-w-md leading-relaxed text-slate-500">
                    Seu e-mail foi confirmado e sua conta no Serviu está ativa.
                    Agora você pode entrar no painel e começar a configurar seu restaurante.
                  </p>

                  <div className="mt-6 rounded-xl bg-slate-50 p-4 text-sm">
                    <p className="text-slate-500">
                      E-mail informado
                    </p>

                    <p className="mt-1 font-bold text-slate-900">
                      {emailCadastro}
                    </p>
                  </div>

                  <a
                    href="/admin/login"
                    className="mt-8 block w-full rounded-xl bg-orange-600 px-6 py-4 font-bold text-white transition hover:bg-orange-700"
                  >
                    Ir para o login →
                  </a>

                  <button
                    type="button"
                    onClick={voltarCadastro}
                    className="mt-5 text-sm font-semibold text-slate-500 hover:underline"
                  >
                    Voltar ao formulário
                  </button>
                </div>
              )}
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-slate-400">
            Sua senha nunca será enviada por e-mail.
          </p>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-slate-950 px-6 py-8 text-center text-sm text-slate-400">
        © {new Date().getFullYear()} Serviu. Todos os direitos reservados.
      </footer>
    </main>
  );
}
