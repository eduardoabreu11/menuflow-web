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

  function setField(field: keyof Fields, value: string) {
    setFields(previous => ({ ...previous, [field]: value }));
    setError("");
    setSuccess("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    if (!fields.name.trim() || !fields.slug.trim()) {
      setError("Nome e endereço do cardápio são obrigatórios.");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const updated = await updateRestaurant(id, {
        name: fields.name.trim(),
        slug: fields.slug.trim(),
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
      setError(err instanceof Error ? err.message : "Não foi possível salvar as alterações.");
    } finally {
      setSaving(false);
    }
  }

  const textField = (label: string, key: keyof Fields, placeholder: string) => (
    <label className="block space-y-2" key={key}>
      <span className="text-sm font-medium text-foreground">{label}</span>
      <input
        value={fields[key]}
        onChange={event => setField(key, event.target.value)}
        placeholder={placeholder}
        disabled={saving}
        className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60"
      />
    </label>
  );

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8 md:px-8">
      <Link href="/admin/restaurantes" className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline">
        <ArrowLeft size={16} /> Voltar para Meus Restaurantes
      </Link>

      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary"><Store size={22} /></div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Editar restaurante</h1>
          <p className="text-sm text-muted-foreground">Atualize as informações do estabelecimento.</p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /> Carregando...</div>
      ) : !restaurant ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error || "Restaurante não encontrado."}</p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-border bg-card p-5 shadow-sm md:p-7">
          <div className="grid gap-5 sm:grid-cols-2">
            {textField("Nome do restaurante *", "name", "Nome do estabelecimento")}
            {textField("Slug do cardápio *", "slug", "meu-restaurante")}
            {textField("Telefone", "phone", "(98) 0000-0000")}
            {textField("WhatsApp", "whatsapp", "5598999999999")}
            {textField("Endereço", "address", "Rua, número, bairro")}
            {textField("Horário de funcionamento", "opening_hours", "Seg a sáb, 10h às 22h")}
          </div>
          <label className="block space-y-2">
            <span className="text-sm font-medium text-foreground">Descrição</span>
            <textarea
              rows={4}
              value={fields.description}
              onChange={event => setField("description", event.target.value)}
              disabled={saving}
              className="w-full resize-y rounded-xl border border-input bg-background px-3 py-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60"
            />
          </label>
          <p className="break-all text-xs text-muted-foreground">
            Link público: /cardapio/{restaurant.id}/{fields.slug}
          </p>
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {success && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-700">{success}</p>}
          <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-5">
            <Link href="/admin/restaurantes" className="inline-flex h-11 items-center rounded-xl border border-border px-5 text-sm font-medium hover:bg-muted">Cancelar</Link>
            <button type="submit" disabled={saving} className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60">
              {saving ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}
              {saving ? "Salvando..." : "Salvar alterações"}
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
