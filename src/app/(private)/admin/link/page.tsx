"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import QRCode from "react-qr-code";

import {
  Copy,
  Download,
  ExternalLink,
  MessageCircle,
  Save,
} from "lucide-react";

import AdminSidebar from "../_components/adminSidebar";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  getSelectedRestaurant,
  saveSelectedRestaurant,
  updateRestaurant,
  type Restaurant,
} from "@/services/restaurantService";

function normalizeSlug(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export default function LinkPage() {
  const router = useRouter();

  const qrCodeRef = useRef<HTMLDivElement | null>(null);

  const [restaurant, setRestaurant] =
    useState<Restaurant | null>(null);

  const [copied, setCopied] = useState(false);
  const [slugDraft, setSlugDraft] = useState("");
  const [savingSlug, setSavingSlug] = useState(false);
  const [slugFeedback, setSlugFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    const selectedRestaurant =
      getSelectedRestaurant();

    if (!selectedRestaurant) {
      router.push(
        "/admin/restaurantes/selecionar",
      );

      return;
    }

    queueMicrotask(() => {
      setRestaurant(
        selectedRestaurant,
      );
      setSlugDraft(selectedRestaurant.slug);
    });
  }, [router]);

  const cardapioLink = useMemo(() => {
    if (!restaurant) return "";

    if (typeof window === "undefined") {
      return `/cardapio/${restaurant.id}/${restaurant.slug}`;
    }

    return `${window.location.origin}/cardapio/${restaurant.id}/${restaurant.slug}`;
  }, [restaurant]);

  async function handleSaveSlug() {
    if (!restaurant) return;

    if (restaurant.status === "BLOCKED") {
      setSlugFeedback({
        type: "error",
        message: "Restaurante bloqueado. Não é possível alterar o link.",
      });
      return;
    }

    const normalizedSlug = normalizeSlug(slugDraft);

    if (normalizedSlug.length < 3) {
      setSlugFeedback({
        type: "error",
        message: "O nome do link deve ter pelo menos 3 caracteres.",
      });
      return;
    }

    if (normalizedSlug === restaurant.slug) {
      setSlugFeedback({
        type: "success",
        message: "Esse já é o link atual do restaurante.",
      });
      return;
    }

    try {
      setSavingSlug(true);
      setSlugFeedback(null);

      const updatedRestaurant = await updateRestaurant(restaurant.id, {
        name: restaurant.name,
        slug: normalizedSlug,
        description: restaurant.description ?? null,
        logo_url: restaurant.logo_url ?? null,
        whatsapp: restaurant.whatsapp ?? null,
        phone: restaurant.phone ?? null,
        address: restaurant.address ?? null,
        opening_hours: restaurant.opening_hours ?? null,
      });

      saveSelectedRestaurant(updatedRestaurant);
      setRestaurant(updatedRestaurant);
      setSlugDraft(updatedRestaurant.slug);

      setSlugFeedback({
        type: "success",
        message: "Link do cardápio atualizado com sucesso.",
      });
    } catch (error) {
      console.error(error);

      setSlugFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Não foi possível atualizar o link do cardápio.",
      });
    } finally {
      setSavingSlug(false);
    }
  }

  async function handleCopy() {
    if (!cardapioLink) return;

    await navigator.clipboard.writeText(
      cardapioLink,
    );

    setCopied(true);

    setTimeout(() => {
      setCopied(false);
    }, 2000);
  }

  function handleOpen() {
    if (!cardapioLink) return;

    window.open(
      cardapioLink,
      "_blank",
    );
  }

  function handleWhatsApp() {
    if (!cardapioLink) return;

    const text = encodeURIComponent(
      `Confira nosso cardápio: ${cardapioLink}`,
    );

    window.open(
      `https://wa.me/?text=${text}`,
      "_blank",
    );
  }

  function getSvgElement() {
    if (!qrCodeRef.current) {
      return null;
    }

    return qrCodeRef.current.querySelector(
      "svg",
    );
  }

  function handleDownloadSvg() {
    const svg = getSvgElement();

    if (!svg || !restaurant) {
      return;
    }

    const serializer =
      new XMLSerializer();

    const svgString =
      serializer.serializeToString(svg);

    const blob = new Blob(
      [svgString],
      {
        type: "image/svg+xml;charset=utf-8",
      },
    );

    const url =
      URL.createObjectURL(blob);

    const link =
      document.createElement("a");

    link.href = url;
    link.download = `qrcode-${restaurant.slug}.svg`;
    link.click();

    URL.revokeObjectURL(url);
  }

  function handleDownloadPng() {
    const svg = getSvgElement();

    if (!svg || !restaurant) {
      return;
    }

    const serializer =
      new XMLSerializer();

    const svgString =
      serializer.serializeToString(svg);

    const svgBlob = new Blob(
      [svgString],
      {
        type: "image/svg+xml;charset=utf-8",
      },
    );

    const url =
      URL.createObjectURL(svgBlob);

    const image = new Image();

    image.onload = () => {
      const canvas =
        document.createElement("canvas");

      canvas.width = 600;
      canvas.height = 600;

      const context =
        canvas.getContext("2d");

      if (!context) {
        URL.revokeObjectURL(url);
        return;
      }

      context.fillStyle = "#ffffff";

      context.fillRect(
        0,
        0,
        canvas.width,
        canvas.height,
      );

      context.drawImage(
        image,
        40,
        40,
        520,
        520,
      );

      const pngUrl =
        canvas.toDataURL(
          "image/png",
        );

      const link =
        document.createElement("a");

      link.href = pngUrl;
      link.download = `qrcode-${restaurant.slug}.png`;
      link.click();

      URL.revokeObjectURL(url);
    };

    image.src = url;
  }

  if (!restaurant) {
    return (
      <main className="min-h-screen bg-background">
        <AdminSidebar />

        <section className="min-h-screen px-4 pb-8 pt-20 sm:px-6 lg:ml-64 lg:px-8 lg:pt-8">
          <div className="mx-auto w-full max-w-[1600px]">
            <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
              Link & QR Code
            </h1>

            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              Carregando restaurante...
            </p>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background">
      <AdminSidebar />

      <section className="min-w-0 min-h-screen px-4 pb-8 pt-20 sm:px-6 lg:ml-64 lg:px-8 lg:pt-8">
        <div className="mx-auto w-full max-w-[1600px]">
          {/* CABEÇALHO */}
          <div className="mb-6 sm:mb-8">
            <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
              Link & QR Code
            </h1>

            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              Compartilhe seu cardápio com seus clientes.
            </p>
          </div>

          {/* BLOQUEIO */}
          {restaurant.status === "BLOCKED" && (
            <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium leading-6 text-red-700 sm:mb-6 sm:p-5">
              Este restaurante está bloqueado. O link ainda pode ser visualizado
              aqui, mas o restaurante não poderá fazer alterações no cardápio.
            </div>
          )}

          {/* CONTEÚDO PRINCIPAL */}
          <div className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-2 xl:gap-6">
            {/* LINK */}
            <div className="min-w-0 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
              <h2 className="mb-2 text-lg font-semibold text-card-foreground sm:text-xl">
                Link do cardápio
              </h2>

              <p className="mb-5 text-sm text-muted-foreground sm:mb-6">
                Compartilhe este link para seus clientes acessarem o cardápio.
              </p>

              <div className="min-w-0 break-all rounded-xl border border-border bg-background p-3 text-sm leading-6 text-foreground sm:p-4">
                {cardapioLink}
              </div>

              <div className="mt-5 rounded-2xl border border-border bg-background p-4 sm:p-5">
                <Label htmlFor="cardapio-slug" className="font-semibold">
                  Personalizar nome do link
                </Label>

                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  Use letras, números e hífens. Espaços e acentos são ajustados
                  automaticamente.
                </p>

                <div className="mt-3 flex min-w-0 overflow-hidden rounded-xl border border-border bg-card focus-within:ring-2 focus-within:ring-primary/20">
                  <div className="hidden shrink-0 items-center border-r border-border bg-muted/40 px-3 text-sm text-muted-foreground sm:flex">
                    /cardapio/
                  </div>

                  <Input
                    id="cardapio-slug"
                    value={slugDraft}
                    maxLength={80}
                    disabled={restaurant.status === "BLOCKED" || savingSlug}
                    onChange={(event) => {
                      setSlugDraft(normalizeSlug(event.target.value));
                      setSlugFeedback(null);
                    }}
                    placeholder="meu-restaurante"
                    className="min-w-0 flex-1 border-0 bg-transparent shadow-none focus-visible:ring-0"
                  />
                </div>

                {normalizeSlug(slugDraft) !== restaurant.slug && (
                  <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-700">
                    Atenção: depois de salvar, o link e os QR Codes antigos
                    deixarão de apontar para este cardápio.
                  </p>
                )}

                {slugFeedback && (
                  <p
                    className={`mt-3 rounded-xl border px-3 py-2 text-xs leading-5 ${
                      slugFeedback.type === "success"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-red-200 bg-red-50 text-red-700"
                    }`}
                  >
                    {slugFeedback.message}
                  </p>
                )}

                <Button
                  type="button"
                  onClick={handleSaveSlug}
                  disabled={
                    restaurant.status === "BLOCKED" ||
                    savingSlug ||
                    normalizeSlug(slugDraft).length < 3 ||
                    normalizeSlug(slugDraft) === restaurant.slug
                  }
                  className="mt-4 w-full sm:w-auto"
                >
                  <Save size={16} />
                  {savingSlug ? "Salvando..." : "Salvar novo link"}
                </Button>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:mt-6 sm:grid-cols-2 xl:flex xl:flex-wrap">
                <Button
                  onClick={handleCopy}
                  className="w-full xl:w-auto"
                >
                  <Copy size={16} />

                  {copied
                    ? "Copiado!"
                    : "Copiar Link"}
                </Button>

                <Button
                  variant="outline"
                  onClick={handleOpen}
                  className="w-full xl:w-auto"
                >
                  <ExternalLink size={16} />
                  Abrir Cardápio
                </Button>

                <Button
                  variant="outline"
                  onClick={handleWhatsApp}
                  className="w-full sm:col-span-2 xl:w-auto"
                >
                  <MessageCircle size={16} />
                  WhatsApp
                </Button>
              </div>
            </div>

            {/* QR CODE */}
            <div className="min-w-0 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
              <h2 className="mb-2 text-lg font-semibold text-card-foreground sm:text-xl">
                QR Code
              </h2>

              <p className="mb-5 text-sm text-muted-foreground sm:mb-6">
                Escaneie para acessar o cardápio.
              </p>

              <div className="flex justify-center">
                <div
                  ref={qrCodeRef}
                  className="w-full max-w-[252px] rounded-2xl border border-border bg-white p-4 shadow-sm"
                >
                  <QRCode
                    value={cardapioLink}
                    size={220}
                    style={{
                      width: "100%",
                      height: "auto",
                    }}
                  />
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:mt-6 sm:flex sm:justify-center">
                <Button
                  variant="outline"
                  onClick={handleDownloadPng}
                  className="w-full sm:w-auto"
                >
                  <Download size={16} />
                  PNG
                </Button>

                <Button
                  variant="outline"
                  onClick={handleDownloadSvg}
                  className="w-full sm:w-auto"
                >
                  <Download size={16} />
                  SVG
                </Button>
              </div>

              {/* DICAS */}
              <div className="mt-5 rounded-2xl border border-border bg-background p-4 sm:mt-6 sm:p-5">
                <div className="mb-4 flex items-center gap-2">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
                    💡
                  </div>

                  <h3 className="font-semibold text-card-foreground">
                    Dicas de uso
                  </h3>
                </div>

                <div className="space-y-3">
                  {[
                    "Imprima e coloque nas mesas do seu restaurante",
                    "Adicione o QR Code em materiais de divulgação",
                    "Compartilhe o link nas redes sociais e WhatsApp",
                  ].map((tip) => (
                    <div
                      key={tip}
                      className="flex items-start gap-3"
                    >
                      <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                        ✓
                      </div>

                      <span className="min-w-0 text-sm leading-5 text-muted-foreground">
                        {tip}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* STATUS */}
          <div className="mt-5 rounded-2xl border border-primary/20 bg-primary/10 p-4 sm:mt-6 sm:p-5">
            <h3 className="font-semibold text-primary">
              Cardápio ativo
            </h3>

            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              Qualquer alteração feita no cardápio será refletida automaticamente
              no link e QR Code.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
