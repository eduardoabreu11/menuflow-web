"use client";

import { useId, useState } from "react";
import { CalendarDays, ChevronDown, Smile } from "lucide-react";

import { useFeedback } from "@/context/FeedbackContext";
import { Button } from "@/components/ui/button";
import WeekdayPicker, { ALL_WEEKDAYS } from "./WeekdayPicker";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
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

function CategoryFields({
  mode,
  restaurantId,
  category,
  onOpenChange,
  onSuccess,
}: Omit<CategoryModalProps, "open">) {
  const isCreate = mode === "create";
  const initial = isCreate ? null : category;
  const sectionId = useId();
  const [section, setSection] = useState<"icon" | "days" | null>(null);
  const [name, setName] = useState(initial?.name ?? "");
  const [emoji, setEmoji] = useState<string | null>(initial?.emoji ?? null);
  const [customEmoji, setCustomEmoji] = useState(
    initial?.emoji && !EMOJIS.includes(initial.emoji) ? initial.emoji : "",
  );
  const [sortOrder, setSortOrder] = useState(Number(initial?.sort_order ?? 0));
  const [availableWeekdays, setAvailableWeekdays] = useState<number[]>(
    Array.isArray(initial?.available_weekdays) && initial.available_weekdays.length > 0
      ? initial.available_weekdays.map(Number)
      : [...ALL_WEEKDAYS],
  );
  const [isActive, setIsActive] = useState(initial?.is_active ?? true);
  const [loading, setLoading] = useState(false);
  const feedback = useFeedback();

  const options = [
    { key: "icon", label: "Ícone", icon: Smile, summary: emoji || "Sem ícone" },
    {
      key: "days", label: "Dias da semana", icon: CalendarDays,
      summary: availableWeekdays.length === 7 ? "Todos os dias" :
        availableWeekdays.length === 0 ? "Selecione os dias" :
        availableWeekdays.length === 1 ? "1 dia" : `${availableWeekdays.length} dias`,
    },
  ] as const;

  function handlePresetEmoji(item: string) {
    setEmoji(item);
    setCustomEmoji("");
  }

  function handleCustomEmoji(value: string) {
    const nextValue = value.slice(0, 10);

    setCustomEmoji(nextValue);
    setEmoji(nextValue.trim() || null);
  }

  function removeEmoji() {
    setEmoji(null);
    setCustomEmoji("");
  }

  async function handleSubmit() {
    if (loading || (!isCreate && !category)) return;
    try {
      const normalizedName = name.trim();

      if (!normalizedName) {
        feedback.warning(
          "Nome obrigatório",
          "Informe o nome da categoria.",
        );
        return;
      }

      if (normalizedName.length < 2) {
        feedback.warning(
          "Nome muito curto",
          "O nome da categoria deve ter pelo menos 2 caracteres.",
        );
        return;
      }

      if (emoji && emoji.length > 10) {
        feedback.warning("Ícone inválido", "Escolha um emoji mais curto.");
        return;
      }

      if (!Number.isSafeInteger(sortOrder) || sortOrder < 0) {
        feedback.warning(
          "Ordem inválida",
          "Use um número inteiro a partir de zero.",
        );
        return;
      }

      if (availableWeekdays.length === 0) {
        setSection("days");
        feedback.warning(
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
          ...(emoji !== (category.emoji ?? null) ? { emoji: emoji?.trim() || null } : {}),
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

      feedback.reportError(error, isCreate ? "criar a categoria" : "salvar a categoria");
    } finally {
      setLoading(false);
    }
  }

  return (
    <DialogContent width="default" showCloseButton={!loading}
      onEscapeKeyDown={(event) => { if (loading) event.preventDefault(); }}
      onInteractOutside={(event) => { if (loading) event.preventDefault(); }}>
      <DialogHeader>
        <DialogTitle>{isCreate ? "Nova categoria" : "Editar categoria"}</DialogTitle>
        <DialogDescription className="sr-only">
          Defina o nome, a ordem e o status. Abra as opções para editar o ícone e os dias.
        </DialogDescription>
      </DialogHeader>

      <DialogBody className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="category-name">Nome da categoria *</Label>
          <Input id="category-name" placeholder="Ex.: Massas" value={name}
            required maxLength={80} disabled={loading}
            onChange={(event) => setName(event.target.value)} />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <div className="min-w-0 space-y-2">
            <Label htmlFor="sort_order">Ordem de exibição</Label>
            <Input id="sort_order" type="number" inputMode="numeric" min={0} step={1}
              value={sortOrder} disabled={loading} aria-describedby={`${sectionId}-order`}
              onChange={(event) => setSortOrder(Number(event.target.value))} />
            <p className="text-xs text-muted-foreground" id={`${sectionId}-order`}>
              0 = sem posição definida
            </p>
          </div>
          <div className="min-w-0 space-y-2">
            <Label htmlFor="category-status">Status</Label>
            <div className="flex min-h-11 items-center gap-2">
              <Switch id="category-status" checked={isActive} onCheckedChange={setIsActive}
                disabled={loading} aria-label="Categoria ativa" />
              <span className="text-sm text-muted-foreground">{isActive ? "Ativa" : "Inativa"}</span>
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
              disabled={loading}
              onClick={() => setSection(section === key ? null : key)}
              className="flex min-h-14 min-w-0 items-center gap-1.5 rounded-xl border border-border bg-background px-2 py-2 text-left hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-expanded:border-primary aria-expanded:bg-primary/5 sm:gap-2 sm:px-3"
            >
              <Icon size={17} className="hidden shrink-0 text-primary sm:block" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium leading-tight">{label}</span>
                <span className="mt-0.5 block truncate text-xs text-muted-foreground">{summary}</span>
              </span>
              <ChevronDown size={16} aria-hidden className={`shrink-0 text-primary motion-safe:transition-transform ${section === key ? "rotate-180" : ""}`} />
            </button>
          ))}
        </div>

        <div id={`${sectionId}-icon`} hidden={section !== "icon"}>
          {section === "icon" && (
            <div className="space-y-3">
              <div className="rounded-2xl border border-border bg-background p-2">
                <div className="grid max-h-44 grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-2 overflow-y-auto pr-2">
                  {EMOJIS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => handlePresetEmoji(item)}
                      disabled={loading}
                      aria-label={`Usar ${item}`}
                      aria-pressed={emoji === item && !customEmoji}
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

              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                <div>
                  <Label htmlFor="custom-emoji">
                    Usar meu próprio emoji
                  </Label>

                  <Input
                    id="custom-emoji"
                    maxLength={10}
                    value={customEmoji}
                    onChange={(event) =>
                      handleCustomEmoji(event.target.value)
                    }
                    placeholder="Cole aqui. Ex.: 🥘"
                    disabled={loading}
                    className="mt-2 h-11 rounded-xl text-lg"
                  />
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
          )}
        </div>

        <div id={`${sectionId}-days`} hidden={section !== "days"}>
          {section === "days" && (
            <WeekdayPicker value={availableWeekdays} onChange={setAvailableWeekdays}
              disabled={loading} description="A categoria aparece no cardápio nos dias selecionados." />
          )}
        </div>
      </DialogBody>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
          Cancelar
        </Button>
        <Button type="button" onClick={handleSubmit}
          disabled={loading || name.trim().length < 2 || !Number.isSafeInteger(sortOrder) ||
            sortOrder < 0 || availableWeekdays.length === 0 || (!isCreate && !category)}>
          {loading ? "Salvando..." : isCreate ? "Criar categoria" : "Salvar alterações"}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

export default function CategoryModal({ open, ...props }: CategoryModalProps) {
  return (
    <Dialog open={open} onOpenChange={props.onOpenChange}>
      {open && (
        <CategoryFields
          key={`${props.restaurantId}-${props.mode}-${props.category?.id ?? "new"}`}
          {...props}
        />
      )}
    </Dialog>
  );
}
