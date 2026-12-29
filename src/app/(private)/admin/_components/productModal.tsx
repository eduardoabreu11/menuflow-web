"use client";

import { useFeedback } from "@/context/FeedbackContext";
import { useId, useRef, useState, type ChangeEvent } from "react";
import { CalendarDays, ChevronDown, ImagePlus, Loader2, AlignLeft, Upload, Video, X } from "lucide-react";

import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,

  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import WeekdayPicker, { ALL_WEEKDAYS } from "./WeekdayPicker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { Category } from "@/services/categoryService";

import {
  activateProduct,
  createProduct,
  disableProduct,
  updateProduct,
  type Product,
} from "@/services/productService";

import { uploadImage, uploadVideo } from "@/services/uploadService";

type ProductModalProps = {
  open: boolean;
  mode: "create" | "edit";
  restaurantId: string;
  product?: Product | null;
  categories: Category[];
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
};

type ProductModalContentProps = Omit<ProductModalProps, "open">;

function normalizeMoney(value: string | number) {
  const raw = String(value ?? "")
    .replace("R$", "")
    .trim();

  if (!raw) {
    return 0;
  }

  if (raw.includes(",")) {
    return Number(
      raw
        .replace(/\./g, "")
        .replace(",", "."),
    );
  }

  return Number(raw);
}

function formatMoneyInput(value: string) {
  const digits = value.replace(/\D/g, "");

  if (!digits) {
    return "";
  }

  const numericValue = Number(digits) / 100;

  return numericValue.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatMoneyForInput(value: string | number) {
  const numericValue = normalizeMoney(value);

  if (!Number.isFinite(numericValue)) {
    return "";
  }

  return numericValue.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function ProductModalContent({
  mode,
  restaurantId,
  product,
  categories,
  onOpenChange,
  onSuccess,
}: ProductModalContentProps) {
  const feedback = useFeedback();
  const isCreate = mode === "create";
  const sectionId = useId();
  const [section, setSection] = useState<"days" | "description" | "image" | "video" | null>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(product?.name ?? "");
  const [categoryId, setCategoryId] = useState(product?.category_id ?? "");
  const [price, setPrice] = useState(
    product ? formatMoneyForInput(product.price) : "",
  );
  const [description, setDescription] = useState(product?.description ?? "");
  const [imageUrl, setImageUrl] = useState(product?.image_url ?? "");
  const [videoUrl, setVideoUrl] = useState(product?.video_url ?? "");

  const [active, setActive] = useState(product?.is_active ?? true);

  const [availableWeekdays, setAvailableWeekdays] = useState<number[]>(
    Array.isArray(product?.available_weekdays) &&
      product.available_weekdays.length > 0
      ? product.available_weekdays.map(Number)
      : ALL_WEEKDAYS,
  );

  const [loading, setLoading] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [videoUploading, setVideoUploading] = useState(false);

  const isUploading = imageUploading || videoUploading;
  const busy = loading || isUploading;
  const options = [
    {
      key: "days", label: "Dias da semana", icon: CalendarDays,
      summary: availableWeekdays.length === 7 ? "Todos os dias" :
        availableWeekdays.length === 0 ? "Selecione os dias" :
        availableWeekdays.length === 1 ? "1 dia" : `${availableWeekdays.length} dias`,
    },
    { key: "description", label: "Descrição", icon: AlignLeft, summary: description.trim() ? "Preenchida" : "Opcional" },
    { key: "image", label: "Imagem", icon: ImagePlus, summary: imageUploading ? "Enviando…" : imageUrl ? "Adicionada" : "Opcional" },
    { key: "video", label: "Vídeo", icon: Video, summary: videoUploading ? "Enviando…" : videoUrl ? "Adicionado" : "Opcional" },
  ] as const;

  function getNormalizedPrice() {
    return normalizeMoney(price);
  }

  async function handleImageFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      feedback.warning("Arquivo inválido", "Envie apenas arquivos de imagem.");
      event.target.value = "";
      return;
    }

    const maxSizeInMB = 5;
    const maxSizeInBytes = maxSizeInMB * 1024 * 1024;

    if (file.size > maxSizeInBytes) {
      feedback.warning("Arquivo inválido", `A imagem deve ter no máximo ${maxSizeInMB} MB.`);
      event.target.value = "";
      return;
    }

    try {
      setImageUploading(true);

      const uploadedImage = await uploadImage({
        file,
        folder: "serviu/produtos",
      });

      setImageUrl(uploadedImage.secure_url);
    } catch (error) {
      console.error(error);

      feedback.reportError(error, "enviar a imagem");
    } finally {
      setImageUploading(false);
      event.target.value = "";
    }
  }

  async function handleVideoFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("video/")) {
      feedback.warning("Arquivo inválido", "Envie apenas arquivos de vídeo.");
      event.target.value = "";
      return;
    }

    const maxSizeInMB = 50;
    const maxSizeInBytes = maxSizeInMB * 1024 * 1024;

    if (file.size > maxSizeInBytes) {
      feedback.warning("Arquivo inválido", `O vídeo deve ter no máximo ${maxSizeInMB} MB.`);
      event.target.value = "";
      return;
    }

    try {
      setVideoUploading(true);

      const uploadedVideo = await uploadVideo({
        file,
        folder: "serviu/videos",
      });

      setVideoUrl(uploadedVideo.secure_url);
    } catch (error) {
      console.error(error);

      feedback.reportError(error, "enviar o vídeo");
    } finally {
      setVideoUploading(false);
      event.target.value = "";
    }
  }

  function handleRemoveImage() {
    setImageUrl("");
  }

  function handleRemoveVideo() {
    setVideoUrl("");
  }

  async function handleSubmit() {
    try {
      if (!name.trim()) {
        feedback.warning("Confira os dados", "Informe o nome do produto.");
        return;
      }

      if (!categoryId) {
        feedback.warning("Confira os dados", "Selecione uma categoria.");
        return;
      }

      const numericPrice = getNormalizedPrice();

      if (!numericPrice || numericPrice <= 0) {
        feedback.warning("Confira os dados", "Informe um preço maior que zero.");
        return;
      }

      if (availableWeekdays.length === 0) {
        feedback.warning("Confira os dados", "Selecione pelo menos um dia da semana.");
        return;
      }

      setLoading(true);

      const productPayload = {
        category_id: categoryId,
        name: name.trim(),
        price: numericPrice,
        available_weekdays: availableWeekdays,
      };

      if (isCreate) {
        const createdProduct = await createProduct({
          restaurant_id: restaurantId,
          ...productPayload,
          description: description.trim() || undefined,
          image_url: imageUrl.trim() || undefined,
          video_url: videoUrl.trim() || undefined,
        });

        if (!active) {
          await disableProduct(createdProduct.id);
        }
      } else if (product) {
        // Omitir mantém o valor anterior. Apenas uma remoção explícita envia null.
        await updateProduct(product.id, {
          ...productPayload,
          ...(description !== (product.description ?? "") && { description: description.trim() || null }),
          ...(imageUrl !== (product.image_url ?? "") && { image_url: imageUrl.trim() || null }),
          ...(videoUrl !== (product.video_url ?? "") && { video_url: videoUrl.trim() || null }),
        });

        if (active !== product.is_active) {
          if (active) {
            await activateProduct(product.id);
          } else {
            await disableProduct(product.id);
          }
        }
      }

      await onSuccess();
      onOpenChange(false);
    } catch (error) {
      console.error(error);

      feedback.reportError(error, isCreate ? "criar o produto" : "salvar o produto");
    } finally {
      setLoading(false);
    }
  }

  return (
    <DialogContent width="default"
      onEscapeKeyDown={(event) => { if (loading || isUploading) event.preventDefault(); }}
      onPointerDownOutside={(event) => { if (loading || isUploading) event.preventDefault(); }}
      showCloseButton={!loading && !isUploading}>
      <DialogHeader>
        <DialogTitle>
          {isCreate ? "Novo produto" : "Editar produto"}
        </DialogTitle>

        <DialogDescription className="text-muted-foreground">
          {isCreate
            ? "Adicione um novo item ao seu cardápio."
            : "Edite as informações do seu produto."}
        </DialogDescription>
      </DialogHeader>

      <DialogBody className="space-y-4">
        <div className="grid grid-cols-2 gap-x-3 gap-y-3 sm:gap-x-4">
          <div className="col-span-2 min-w-0 space-y-2 sm:col-span-1">
            <Label htmlFor="product-name">Nome do produto *</Label>

            <Input id="product-name" disabled={busy}
              placeholder="Ex.: X-Burger Artesanal"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="border-border bg-background text-foreground placeholder:text-muted-foreground"
            />
          </div>

          <div className="col-span-2 min-w-0 space-y-2 sm:col-span-1">
            <Label htmlFor="product-category">Categoria *</Label>

            <Select
              value={categoryId}
              onValueChange={setCategoryId}
              disabled={busy || categories.length === 0}
            >
              <SelectTrigger id="product-category" className="w-full min-w-0 border-border bg-background text-foreground">
                <SelectValue
                  placeholder={
                    categories.length === 0
                      ? "Cadastre uma categoria primeiro"
                      : "Selecione uma categoria"
                  }
                />
              </SelectTrigger>

              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.emoji ? `${category.emoji} ` : ""}
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {categories.length === 0 && (
              <p className="text-xs text-red-600">
                Você precisa cadastrar uma categoria antes de criar produtos.
              </p>
            )}
          </div>

          <div className="min-w-0 space-y-2">
            <Label htmlFor="product-price">Preço *</Label>

            <Input id="product-price" disabled={busy}
              type="text"
              inputMode="numeric"
              placeholder="Ex.: 49,90"
              value={price}
              onChange={(event) =>
                setPrice(formatMoneyInput(event.target.value))
              }
              className="border-border bg-background text-foreground placeholder:text-muted-foreground"
            />
          </div>

          <div className="min-w-0 space-y-2">
            <Label htmlFor="product-status">Status</Label>

            <div className="flex min-h-11 items-center gap-2">
              <Switch id="product-status" disabled={busy} checked={active} onCheckedChange={setActive} />

              <span className="text-sm text-muted-foreground">
                {active ? "Ativo" : "Inativo"}
              </span>
            </div>
          </div>

        </div>

        <div className="grid grid-cols-2 gap-2 border-t border-border pt-3">
          {options.map(({ key, label, icon: Icon, summary }) => (
            <button
              key={key}
              type="button"
              aria-expanded={section === key}
              aria-controls={`${sectionId}-${key}`}
              disabled={busy}
              onClick={() => setSection(section === key ? null : key)}
              className="flex min-h-14 min-w-0 items-center gap-1.5 rounded-xl border border-border bg-background px-2 py-2 text-left hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-expanded:border-primary aria-expanded:bg-primary/5 sm:gap-2 sm:px-3"
            >
              <Icon size={17} className="hidden shrink-0 text-primary sm:block" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium leading-tight">{label}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{summary}</span>
              </span>
              <ChevronDown size={16} aria-hidden className={`shrink-0 text-primary motion-safe:transition-transform ${section === key ? "rotate-180" : ""}`} />
            </button>
          ))}
        </div>

        <div id={`${sectionId}-days`} hidden={section !== "days"}>
          {section === "days" && (
            <WeekdayPicker value={availableWeekdays} onChange={setAvailableWeekdays}
              disabled={busy} description="O produto aparece no cardápio nos dias selecionados." />
          )}
        </div>

        <div id={`${sectionId}-description`} hidden={section !== "description"}>
          {section === "description" && (
            <>
              <Label htmlFor="product-description" className="mb-2">Descrição do produto</Label>
              <Textarea id="product-description"
                value={description}
                disabled={busy}
                maxLength={500}
                onChange={(event) => setDescription(event.target.value)}
                className="min-h-24 w-full resize-y border-border bg-background text-foreground"
                placeholder="Ingredientes, preparo e detalhes do produto"
              />
            </>
          )}
        </div>

        <div id={`${sectionId}-image`} hidden={section !== "image"}>
          <div className="space-y-3 rounded-xl border border-dashed border-border bg-background p-3">
            {section === "image" && imageUrl ? (
              <img src={imageUrl} alt="Prévia da imagem do produto"
                className="h-36 w-full rounded-lg object-contain sm:h-44" />
            ) : (
              <p className="text-center text-sm text-muted-foreground">PNG, JPG ou WEBP • até 5 MB</p>
            )}
            <div className="flex flex-wrap justify-center gap-2">
              <Input
                ref={imageInput}
                type="file"
                accept="image/*"
                aria-label="Selecionar imagem"
                onChange={handleImageFileChange}
                disabled={busy}
                className="hidden"
              />
              <Button type="button" disabled={busy} onClick={() => imageInput.current?.click()}>
                {imageUploading ? <Loader2 className="animate-spin" /> : <Upload />}
                {imageUploading ? "Enviando…" : imageUrl ? "Trocar imagem" : "Enviar imagem"}
              </Button>
              {imageUrl && (
                <Button type="button" variant="destructive" disabled={busy} onClick={handleRemoveImage}>
                  <X /> Remover imagem
                </Button>
              )}
            </div>
          </div>
        </div>

        <div id={`${sectionId}-video`} hidden={section !== "video"}>
          <div className="space-y-3 rounded-xl border border-dashed border-border bg-background p-3">
            {section === "video" && videoUrl ? (
              <video src={videoUrl} controls playsInline preload="metadata" aria-label="Prévia do vídeo do produto"
                className="h-40 w-full rounded-lg bg-black object-contain sm:h-48" />
            ) : (
              <p className="text-center text-sm text-muted-foreground">MP4, WEBM ou MOV • até 50 MB</p>
            )}
            <div className="flex flex-wrap justify-center gap-2">
              <Input
                ref={videoInput}
                type="file"
                accept="video/*"
                aria-label="Selecionar vídeo"
                onChange={handleVideoFileChange}
                disabled={busy}
                className="hidden"
              />
              <Button type="button" disabled={busy} onClick={() => videoInput.current?.click()}>
                {videoUploading ? <Loader2 className="animate-spin" /> : <Upload />}
                {videoUploading ? "Enviando…" : videoUrl ? "Trocar vídeo" : "Enviar vídeo"}
              </Button>
              {videoUrl && (
                <Button type="button" variant="destructive" disabled={busy} onClick={handleRemoveVideo}>
                  <X /> Remover vídeo
                </Button>
              )}
            </div>
          </div>
        </div>

      </DialogBody>
      <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading || isUploading}
            className="w-full border-border bg-transparent text-foreground hover:bg-accent hover:text-foreground sm:w-auto"
          >
            Cancelar
          </Button>

          <Button
            onClick={handleSubmit}
            disabled={loading || isUploading || categories.length === 0 || availableWeekdays.length === 0}
            className="w-full sm:w-auto"
          >
            {loading
              ? "Salvando..."
              : imageUploading
                ? "Enviando imagem..."
                : videoUploading
                  ? "Enviando vídeo..."
                  : isCreate
                    ? "Salvar produto"
                    : "Salvar alterações"}
          </Button>
      </DialogFooter>
    </DialogContent>
  );
}

export default function ProductModal({
  open,
  mode,
  restaurantId,
  product,
  categories,
  onOpenChange,
  onSuccess,
}: ProductModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <ProductModalContent
          key={`${mode}-${product?.id ?? "new"}`}
          mode={mode}
          restaurantId={restaurantId}
          product={product}
          categories={categories}
          onOpenChange={onOpenChange}
          onSuccess={onSuccess}
        />
      )}
    </Dialog>
  );
}