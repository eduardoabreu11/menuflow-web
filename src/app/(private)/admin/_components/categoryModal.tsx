"use client";

import { useEffect, useState } from "react";

import ConfirmDialog from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

import {
  activateCategory,
  createCategory,
  disableCategory,
  updateCategory,
  type Category,
} from "@/services/categoryService";

type CategoryModalProps = {
  open: boolean;
  mode: "create" | "edit";
  restaurantId: string;
  category?: Category | null;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
};

const EMOJIS = [
  "🍔", "🍕", "🍟", "🌭", "🥪", "🌮", "🌯", "🥙",
  "🍗", "🍖", "🥩", "🥓", "🍳", "🧀", "🥗", "🍲",
  "🍝", "🍜", "🍛", "🍣", "🍤", "🥟", "🍱", "🍚",
  "🥐", "🥖", "🍞", "🥞", "🧇", "🥨", "🍿", "🥜",
  "🍰", "🧁", "🍩", "🍪", "🍫", "🍬", "🍭", "🍮",
  "🍨", "🍦", "🍧", "🥧", "🍓", "🍌", "🍍", "🥭",
  "☕", "🫖", "🥤", "🧃", "🧋", "🍹", "🍺", "🍻",
  "🍷", "🥂", "🧊", "💧", "🔥", "⭐", "❤️", "✨",
];

const WEEKDAYS = [
  { value: 0, label: "Domingo", short: "Dom" },
  { value: 1, label: "Segunda-feira", short: "Seg" },
  { value: 2, label: "Terça-feira", short: "Ter" },
  { value: 3, label: "Quarta-feira", short: "Qua" },
  { value: 4, label: "Quinta-feira", short: "Qui" },
  { value: 5, label: "Sexta-feira", short: "Sex" },
  { value: 6, label: "Sábado", short: "Sáb" },
];

const ALL_WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];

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
};

const INITIAL_FEEDBACK: FeedbackState = {
  open: false,
  type: "info",
  title: "",
  description: "",
};

export default function CategoryModal({
  open,
  mode,
  restaurantId,
  category,
  onOpenChange,
  onSuccess,
}: CategoryModalProps) {
  const isCreate = mode === "create";

  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState<string | null>(null);
  const [customEmoji, setCustomEmoji] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [availableWeekdays, setAvailableWeekdays] =
    useState<number[]>(ALL_WEEKDAYS);
  const [isActive, setIsActive] = useState(true);
  const [loading, setLoading] = useState(false);

  const [feedback, setFeedback] =
    useState<FeedbackState>(INITIAL_FEEDBACK);

  useEffect(() => {
    if (!open) return;

    queueMicrotask(() => {
      if (isCreate) {
        setName("");
        setEmoji(null);
        setCustomEmoji("");
        setSortOrder(0);
        setAvailableWeekdays(ALL_WEEKDAYS);
        setIsActive(true);
        return;
      }

      if (category) {
        setName(category.name);
        setEmoji(category.emoji ?? null);
        setCustomEmoji(
          category.emoji && !EMOJIS.includes(category.emoji)
            ? category.emoji
            : "",
        );
        setSortOrder(Number(category.sort_order ?? 0));

        const days =
          Array.isArray(category.available_weekdays) &&
          category.available_weekdays.length > 0
            ? category.available_weekdays.map(Number)
            : ALL_WEEKDAYS;

        setAvailableWeekdays(days);
        setIsActive(category.is_active);
      }
    });
  }, [open, isCreate, category]);

  function showFeedback(
    type: FeedbackType,
    title: string,
    description: string,
  ) {
    setFeedback({
      open: true,
      type,
      title,
      description,
    });
  }

  function toggleWeekday(day: number) {
    setAvailableWeekdays((current) =>
      current.includes(day)
        ? current.filter((item) => item !== day)
        : [...current, day].sort((a, b) => a - b),
    );
  }

  function selectAllWeekdays() {
    setAvailableWeekdays(ALL_WEEKDAYS);
  }

  function selectBusinessDays() {
    setAvailableWeekdays([1, 2, 3, 4, 5]);
  }

  function handlePresetEmoji(item: string) {
    setEmoji(item);
    setCustomEmoji("");
  }

  function handleCustomEmoji(value: string) {
    const nextValue = value.slice(0, 16);

    setCustomEmoji(nextValue);
    setEmoji(nextValue.trim() || null);
  }

  function removeEmoji() {
    setEmoji(null);
    setCustomEmoji("");
  }

  async function handleSubmit() {
    try {
      const normalizedName = name.trim();

      if (!normalizedName) {
        showFeedback(
          "warning",
          "Nome obrigatório",
          "Informe o nome da categoria.",
        );
        return;
      }

      if (normalizedName.length < 2) {
        showFeedback(
          "warning",
          "Nome muito curto",
          "O nome da categoria deve ter pelo menos 2 caracteres.",
        );
        return;
      }

      if (sortOrder < 0) {
        showFeedback(
          "warning",
          "Ordem inválida",
          "A ordem de exibição não pode ser negativa.",
        );
        return;
      }

      if (availableWeekdays.length === 0) {
        showFeedback(
          "warning",
          "Selecione os dias",
          "Selecione pelo menos um dia da semana.",
        );
        return;
      }

      setLoading(true);

      if (isCreate) {
        const createdCategory = await createCategory({
          restaurant_id: restaurantId,
          name: normalizedName,
          emoji: emoji?.trim() || null,
          sort_order: sortOrder,
          available_weekdays: availableWeekdays,
        });

        if (!isActive) {
          await disableCategory(createdCategory.id);
        }
      } else if (category) {
        await updateCategory(category.id, {
          name: normalizedName,
          emoji: emoji?.trim() || null,
          sort_order: sortOrder,
          available_weekdays: availableWeekdays,
        });

        if (isActive !== category.is_active) {
          if (isActive) {
            await activateCategory(category.id);
          } else {
            await disableCategory(category.id);
          }
        }
      }

      onSuccess();
      onOpenChange(false);
    } catch (error) {
      console.error(error);

      showFeedback(
        "error",
        isCreate
          ? "Não foi possível criar"
          : "Não foi possível salvar",
        error instanceof Error
          ? error.message
          : isCreate
            ? "Erro ao criar categoria."
            : "Erro ao editar categoria.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[92vh] w-[calc(100%-2rem)] overflow-y-auto rounded-3xl border-border bg-card p-0 sm:!max-w-4xl">
          <DialogHeader className="border-b border-border px-6 pb-5 pt-6 sm:px-8">
            <DialogTitle className="text-2xl font-bold text-card-foreground">
              {isCreate ? "Nova categoria" : "Editar categoria"}
            </DialogTitle>

            <DialogDescription className="text-muted-foreground">
              {isCreate
                ? "Crie uma categoria, escolha os dias e defina um ícone se quiser."
                : "Edite as informações, disponibilidade e aparência da categoria."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-8 px-6 py-6 sm:px-8">
            {/* NOME */}
            <div className="space-y-2">
              <Label htmlFor="name">
                Nome da categoria{" "}
                <span className="text-red-500">*</span>
              </Label>

              <Input
                id="name"
                placeholder="Ex.: Lanches"
                value={name}
                onChange={(event) => setName(event.target.value)}
                disabled={loading}
                className="h-11 rounded-xl"
              />
            </div>

            {/* ÍCONES - LARGURA TOTAL */}
            <div className="space-y-4">
              <div>
                <Label>Ícone da categoria</Label>

                <p className="mt-1 text-sm text-muted-foreground">
                  Opcional. Se não escolher nenhum ícone, a categoria
                  aparecerá somente com o nome.
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-background p-4">
                <div className="grid max-h-60 grid-cols-6 gap-2 overflow-y-auto pr-2 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12">
                  {EMOJIS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => handlePresetEmoji(item)}
                      disabled={loading}
                      title={`Usar ${item}`}
                      className={`flex aspect-square w-full items-center justify-center rounded-xl border text-xl transition ${
                        emoji === item && !customEmoji
                          ? "border-primary bg-primary/10 ring-2 ring-primary/15"
                          : "border-border bg-card hover:border-primary/40 hover:bg-brand-soft/50"
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
                <div>
                  <Label htmlFor="custom-emoji">
                    Usar meu próprio emoji
                  </Label>

                  <Input
                    id="custom-emoji"
                    value={customEmoji}
                    onChange={(event) =>
                      handleCustomEmoji(event.target.value)
                    }
                    placeholder="Cole aqui. Ex.: 🥘"
                    disabled={loading}
                    className="mt-2 h-11 rounded-xl text-lg"
                  />
                </div>

                <div className="flex h-11 min-w-11 items-center justify-center rounded-xl border border-border bg-background px-3 text-xl">
                  {emoji || "—"}
                </div>

                {emoji && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={removeEmoji}
                    disabled={loading}
                    className="h-11 rounded-xl text-red-600 hover:bg-red-50 hover:text-red-700"
                  >
                    Remover ícone
                  </Button>
                )}
              </div>
            </div>

            {/* CONFIGURAÇÕES */}
            <div className="grid gap-8 border-t border-border pt-7 lg:grid-cols-2">
              {/* DIAS */}
              <div className="space-y-4">
                <div>
                  <Label>
                    Dias disponíveis{" "}
                    <span className="text-red-500">*</span>
                  </Label>

                  <p className="mt-1 text-sm text-muted-foreground">
                    A categoria só aparecerá no cardápio nos dias
                    selecionados.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={selectAllWeekdays}
                    disabled={loading}
                  >
                    Todos os dias
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={selectBusinessDays}
                    disabled={loading}
                  >
                    Segunda a sexta
                  </Button>
                </div>

                <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                  {WEEKDAYS.map((day) => {
                    const selected =
                      availableWeekdays.includes(day.value);

                    return (
                      <button
                        key={day.value}
                        type="button"
                        title={day.label}
                        onClick={() => toggleWeekday(day.value)}
                        disabled={loading}
                        className={`rounded-xl border px-2 py-3 text-sm font-medium transition ${
                          selected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-foreground hover:bg-accent"
                        }`}
                      >
                        {day.short}
                      </button>
                    );
                  })}
                </div>

                <p className="text-xs text-muted-foreground">
                  {availableWeekdays.length}{" "}
                  {availableWeekdays.length === 1
                    ? "dia selecionado"
                    : "dias selecionados"}
                </p>
              </div>

              {/* ORDEM + STATUS */}
              <div className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="sort_order">
                    Ordem de exibição
                  </Label>

                  <Input
                    id="sort_order"
                    type="number"
                    min={0}
                    value={sortOrder}
                    onChange={(event) =>
                      setSortOrder(Number(event.target.value))
                    }
                    placeholder="Ex.: 1"
                    disabled={loading}
                    className="h-11 rounded-xl"
                  />

                  <p className="text-sm text-muted-foreground">
                    Use 0 para deixar sem posição específica.
                    Categorias ordenadas aparecem primeiro.
                  </p>
                </div>

                <div className="space-y-3 rounded-2xl border border-border bg-background p-4">
                  <div>
                    <Label>Status</Label>

                    <p className="mt-1 text-sm text-muted-foreground">
                      Categorias inativas não aparecem no cardápio.
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <Switch
                      checked={isActive}
                      onCheckedChange={setIsActive}
                      disabled={loading}
                    />

                    <span className="text-sm font-medium">
                      {isActive ? "Ativa" : "Inativa"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="sticky bottom-0 flex flex-col-reverse gap-3 border-t border-border bg-card px-6 py-5 sm:flex-row sm:justify-end sm:px-8">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
              className="rounded-xl"
            >
              Cancelar
            </Button>

            <Button
              type="button"
              onClick={handleSubmit}
              disabled={
                loading ||
                !name.trim() ||
                availableWeekdays.length === 0
              }
              className="rounded-xl"
            >
              {loading
                ? "Salvando..."
                : isCreate
                  ? "Criar categoria"
                  : "Salvar alterações"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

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
        closeText="Entendi"
      />
    </>
  );
}