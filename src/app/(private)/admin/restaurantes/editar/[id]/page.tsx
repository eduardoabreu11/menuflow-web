"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Save, Store } from "lucide-react";

import {
  getRestaurantById,
  getSelectedRestaurant,
  saveSelectedRestaurant,
  updateRestaurant,
  RestaurantValidationError,
  type RestaurantFieldErrors,
  type Restaurant,
} from "@/services/restaurantService";

type Fields = {
  name: string;
  slug: string;
  description: string;
  address: string;
  phone: string;
  whatsapp: string;
  opening_hours: string;
};

const emptyFields: Fields = {
  name: "",
  slug: "",
  description: "",
  address: "",
  phone: "",
  whatsapp: "",
  opening_hours: "",
};

// Durante a digitação, mantenha o separador para a próxima palavra.
function normalizeSlug(value: string, editing = false) {
  const slug = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "");
  return editing ? slug : slug.replace(/-+$/, "");
}

function validateFields(fields: Fields, slug: string) {
  const errors: Partial<Record<keyof Fields, string>> = {};
  if (fields.name.trim().length < 2 || fields.name.trim().length > 100) {
    errors.name = "Use de 2 a 100 caracteres no nome.";
  }
  if (slug.length < 2 || slug.length > 80) {
    errors.slug = "O link precisa de 2 a 80 caracteres, incluindo os hífens.";
  }
  for (const key of ["phone", "whatsapp"] as const) {
    const value = fields[key].trim();
    if (value && (value.length < 8 || value.length > 20 || !/^[0-9+()\-\s]+$/.test(value))) {
      const label = key === "phone" ? "Telefone" : "WhatsApp";
      errors[key] = /[^0-9+()\-\s]/.test(value)
        ? label + ": não use letras. Informe o número com DDD ou deixe em branco."
        : label + ": use de 8 a 20 caracteres ou deixe em branco.";
    }
  }
  if (fields.address.trim().length > 200) errors.address = "Use até 200 caracteres no endereço.";
  if (fields.opening_hours.trim().length > 150) errors.opening_hours = "Use até 150 caracteres no horário.";
  if (fields.description.trim().length > 500) errors.description = "Use até 500 caracteres na descrição.";
  return errors;
}

export default function EditarRestaurantePage() {
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === "string" ? params.id : "";

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [fields, setFields] = useState<Fields>(emptyFields);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [attempted, setAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState<RestaurantFieldErrors>({});

  useEffect(() => {
    let alive = true;
    async function load() {
      if (!id) {
        setError("Restaurante inválido.");
        setLoading(false);
        return;
      }
      try {
        const result = await getRestaurantById(id);
        if (!alive) return;
        setAttempted(false);
        setServerErrors({});
        setRestaurant(result);
        setFields({
          name: result.name ?? "",
          slug: result.slug ?? "",
          description: result.description ?? "",
          address: result.address ?? "",
          phone: result.phone ?? "",
          whatsapp: result.whatsapp ?? "",
          opening_hours: result.opening_hours ?? "",
        });
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : "Erro ao carregar restaurante.");
      } finally {
        if (alive) setLoading(false);
      }
    }
    void load();
    return () => { alive = false; };
  }, [id]);

  const slug = normalizeSlug(fields.slug);
  const localErrors = validateFields(fields, slug);
  const errors = { ...serverErrors, ...localErrors };

  function setField(field: keyof Fields, value: string) {
    setFields(previous => ({
      ...previous,
      [field]: field === "slug" ? normalizeSlug(value, true) : value,
    }));
    setServerErrors(previous => {
      const next = { ...previous };
      delete next[field];
      return next;
    });
    setError("");
    setSuccess("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !restaurant) return;
    setAttempted(true);
    setServerErrors({});
    setError("");
    const form = event.currentTarget;
    const first = Object.keys(localErrors)[0];
    if (first) {
      form.querySelector<HTMLElement>('[name="' + first + '"]')?.focus();
      return;
    }
    setSaving(true);
    setSuccess("");
    try {
      const updated = await updateRestaurant(id, {
        name: fields.name.trim(),
        slug,
        logo_url: restaurant.logo_url ?? null,
        description: fields.description.trim() || null,
        address: fields.address.trim() || null,
        phone: fields.phone.trim() || null,
        whatsapp: fields.whatsapp.trim() || null,
        opening_hours: fields.opening_hours.trim() || null,
      });
      setRestaurant(updated);
      if (getSelectedRestaurant()?.id === updated.id) {
        saveSelectedRestaurant(updated);
      }
      router.replace("/admin/restaurantes");
    } catch (err) {
      if (err instanceof RestaurantValidationError) {
        setServerErrors(err.fields);
        const key = Object.keys(err.fields)[0];
        if (key) form.querySelector<HTMLElement>('[name="' + key + '"]')?.focus();
        if (err.general) setError(err.general);
      } else {
        setError(err instanceof Error ? err.message : "Não foi possível salvar as alterações.");
      }
    } finally {
      setSaving(false);
    }
  }

  const showError = (key: keyof Fields) =>
    Boolean(errors[key] && (attempted || (key === "slug" && slug.length > 80)));

  const fieldError = (key: keyof Fields) => {
    if (!showError(key)) return null;
    return <span id={key + "-error"} role="alert" className="block text-xs text-red-700">{errors[key]}</span>;
  };

  const textField = (label: string, key: keyof Fields, placeholder: string) => (
    <label className="block space-y-2" key={key}>
      <span className="text-sm font-medium text-foreground">{label}</span>
      <input
        name={key}
        type={key === "phone" || key === "whatsapp" ? "tel" : "text"}
        autoCapitalize={key === "slug" ? "none" : undefined}
        spellCheck={key === "slug" ? false : undefined}
        aria-invalid={showError(key)}
        aria-describedby={showError(key) ? key + "-error" : key === "slug" ? "slug-hint" : undefined}
        onBlur={key === "slug" ? () => setFields(previous => ({ ...previous, slug: normalizeSlug(previous.slug) })) : undefined}
        value={fields[key]}
        onChange={event => setField(key, event.target.value)}
        placeholder={placeholder}
        disabled={saving}
        className="sv-field"
      />
      {key === "slug" && (
        <span id="slug-hint" className="block text-xs leading-5 text-muted-foreground">
          De 2 a 80 caracteres: letras minúsculas, números e hífens. Ex.: Café da Praça vira cafe-da-praca.
        </span>
      )}
      {key === "whatsapp" && (
        <span className="block text-xs text-muted-foreground">Opcional. Informe o número com DDD, sem letras.</span>
      )}
      {fieldError(key)}
    </label>
  );

  return (
    <main className="sv-panel mx-auto w-full max-w-4xl space-y-6 px-4 py-8 md:px-8">
      <Link href="/admin/restaurantes" className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline">
        <ArrowLeft size={16} /> Voltar para Meus Restaurantes
      </Link>

      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary"><Store size={22} /></div>
        <div>
          <h1 className="sv-page-title">Editar restaurante</h1>
          <p className="sv-page-description">Atualize as informações do estabelecimento.</p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /> Carregando...</div>
      ) : !restaurant ? (
        <p role="alert" className="sv-notice-danger">{error || "Restaurante não encontrado."}</p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6 sv-surface sv-card">
          <div className="grid gap-5 sm:grid-cols-2">
            {textField("Nome do restaurante *", "name", "Nome do estabelecimento")}
            {textField("Nome do link (slug) *", "slug", "meu-restaurante")}
            {textField("Telefone", "phone", "(98) 0000-0000")}
            {textField("WhatsApp", "whatsapp", "5598999999999")}
            {textField("Endereço", "address", "Rua, número, bairro")}
            {textField("Horário de funcionamento", "opening_hours", "Seg a sáb, 10h às 22h")}
          </div>
          <label className="block space-y-2">
            <span className="text-sm font-medium text-foreground">Descrição</span>
            <textarea
              name="description"
              aria-invalid={showError("description")}
              aria-describedby={showError("description") ? "description-error" : undefined}
              rows={4}
              value={fields.description}
              onChange={event => setField("description", event.target.value)}
              disabled={saving}
              className="w-full resize-y rounded-xl border border-input bg-background px-3 py-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60"
            />
            {fieldError("description")}
          </label>
          {!localErrors.slug && (
            <p className="break-all text-xs text-muted-foreground">
              Link público: /cardapio/{restaurant.id}/{slug}
            </p>
          )}
          {!localErrors.slug && slug !== restaurant.slug && (
            <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
              Ao salvar, o nome do link vai mudar. Confira os links divulgados e os QR Codes.
            </p>
          )}
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {success && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-700">{success}</p>}
          <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-5">
            <Link href="/admin/restaurantes" className="sv-action sv-action-outline">Cancelar</Link>
            <button type="submit" disabled={saving} className="sv-action">
              {saving ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}
              {saving ? "Salvando..." : "Salvar alterações"}
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
