"use client";

import { MasterSearch } from "../_components/MasterSearch";

import { MasterDialog } from "../_components/MasterDialog";

import { useFeedback } from "@/context/FeedbackContext";
import { Dialog, DialogBody, DialogFooter } from "@/components/ui/dialog";

import { useEffect, useMemo, useState } from "react";

import {
  Eye,
  Loader2,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Trash2,
} from "lucide-react";

import PageHeader from "@/components/PageHeader";

import {
  createPlan,
  deletePlan,
  disablePlan,
  getPlans,
  updatePlan,
  type Plan,
} from "@/services/planService";

type PlanFormData = {
  name: string;
  description: string;
  benefits: string;
  monthly_price: string;
  annual_price: string;
  max_restaurants: string;
  max_products: string;
  max_categories: string;
  max_users: string;
};

const UNLIMITED_LIMIT = 999999;

const initialFormData: PlanFormData = {
  name: "",
  description: "",
  benefits: "",
  monthly_price: "",
  annual_price: "",
  max_restaurants: "",
  max_products: "",
  max_categories: "",
  max_users: "",
};

function formatCurrency(value: string | number | null | undefined) {
  const numberValue = Number(value ?? 0);

  return numberValue.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatLimit(value: number | string | null | undefined, label: string) {
  if (value === null || value === undefined || value === "") {
    return "Ilimitado";
  }

  const numberValue = Number(value);

  if (!numberValue || numberValue <= 0 || numberValue >= UNLIMITED_LIMIT) {
    return "Ilimitado";
  }

  if (numberValue === 1) {
    return `1 ${label}`;
  }

  return `${numberValue} ${label}s`;
}

function getPlanStatus(plan: Plan) {
  return plan.is_active ? "Ativo" : "Inativo";
}

function getStatusClass(plan: Plan) {
  return plan.is_active
    ? "sv-master-tone-ok"
    : "sv-master-tone-danger";
}

function normalizeMoney(value: string) {
  const cleanedValue = value.replace("R$", "").replace(/\s/g, "").trim();

  if (!cleanedValue) {
    return 0;
  }

  if (cleanedValue.includes(",")) {
    const normalizedValue = cleanedValue.replace(/\./g, "").replace(",", ".");

    const numberValue = Number(normalizedValue);

    return Number.isFinite(numberValue) ? numberValue : 0;
  }

  const numberValue = Number(cleanedValue);

  return Number.isFinite(numberValue) ? numberValue : 0;
}

function formatMoneyInput(value: string) {
  const digits = value.replace(/\D/g, "");

  if (!digits) {
    return "";
  }

  return (Number(digits) / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatMoneyForInput(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") {
    return "";
  }

  const numberValue = normalizeMoney(String(value));

  return numberValue.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
function normalizeLimit(value: string) {
  if (!value.trim()) {
    return UNLIMITED_LIMIT;
  }

  const numberValue = Number(value);

  if (!numberValue || numberValue <= 0) {
    return UNLIMITED_LIMIT;
  }

  return numberValue;
}

function getLimitInputValue(value: number | string | null | undefined) {
  if (value === null || value === undefined || value === "") {
    return "";
  }

  const numberValue = Number(value);

  if (!numberValue || numberValue <= 0 || numberValue >= UNLIMITED_LIMIT) {
    return "";
  }

  return String(numberValue);
}

export default function MasterPlansPage() {
  const feedback = useFeedback();
  const { confirmAction } = feedback;
  const [plans, setPlans] = useState<Plan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");

  const [modalMode, setModalMode] = useState<"create" | "edit" | "view" | null>(
    null,
  );

  const [formData, setFormData] = useState<PlanFormData>(initialFormData);

  const filteredPlans = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return plans.filter((plan) => {
      const matchesSearch =
        !normalizedSearch ||
        plan.name.toLowerCase().includes(normalizedSearch) ||
        (plan.description ?? "").toLowerCase().includes(normalizedSearch);

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && plan.is_active) ||
        (statusFilter === "INACTIVE" && !plan.is_active);

      return matchesSearch && matchesStatus;
    });
  }, [plans, search, statusFilter]);

  async function loadPlans() {
    try {
      setLoading(true);
      setError("");

      const data = await getPlans();

      setPlans(data);
    } catch (err) {
      console.error(err);

      const message =
        err instanceof Error ? err.message : "Erro ao carregar planos";

      setError(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    queueMicrotask(() => {
      void loadPlans();
    });
  }, []);

  function openCreateModal() {
    setSelectedPlan(null);
    setFormData({
      name: "Plano Serviu",
      description: "Plano único com acesso completo ao cardápio digital.",
      benefits: "Cardápio digital\nLink e QR Code",
      monthly_price: "59,90",
      annual_price: "599,90",
      max_restaurants: "",
      max_products: "",
      max_categories: "",
      max_users: "",
    });
    setModalMode("create");
  }

  function openViewModal(plan: Plan) {
    setSelectedPlan(plan);
    setFormData({
      name: plan.name,
      description: plan.description ?? "",
      benefits: (plan.benefits ?? []).join("\n"),
      monthly_price: formatMoneyForInput(plan.monthly_price),
      annual_price: formatMoneyForInput(plan.annual_price),
      max_restaurants: getLimitInputValue(plan.max_restaurants),
      max_products: getLimitInputValue(plan.max_products),
      max_categories: getLimitInputValue(plan.max_categories),
      max_users: getLimitInputValue(plan.max_users),
    });
    setModalMode("view");
  }

  function openEditModal(plan: Plan) {
    setSelectedPlan(plan);
    setFormData({
      name: plan.name,
      description: plan.description ?? "",
      benefits: (plan.benefits ?? []).join("\n"),
      monthly_price: formatMoneyForInput(plan.monthly_price),
      annual_price: formatMoneyForInput(plan.annual_price),
      max_restaurants: getLimitInputValue(plan.max_restaurants),
      max_products: getLimitInputValue(plan.max_products),
      max_categories: getLimitInputValue(plan.max_categories),
      max_users: getLimitInputValue(plan.max_users),
    });
    setModalMode("edit");
  }

  function closeModal() {
    if (saving) return;

    setModalMode(null);
    setSelectedPlan(null);
    setFormData(initialFormData);
  }

  function updateFormField(field: keyof PlanFormData, value: string) {
    setFormData((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSavePlan() {
    try {
      if (!formData.name.trim()) {
        feedback.warning("Confira os dados", "Informe o nome do plano.");
        return;
      }

      const monthlyPrice = normalizeMoney(formData.monthly_price);
      const annualPrice = normalizeMoney(formData.annual_price);

      if (!monthlyPrice || monthlyPrice <= 0) {
        feedback.warning("Confira os dados", "Informe um preço mensal válido.");
        return;
      }

      if (!annualPrice || annualPrice <= 0) {
        feedback.warning("Confira os dados", "Informe um preço anual válido.");
        return;
      }

      setSaving(true);

      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim() || undefined,
        benefits: [...new Set(formData.benefits.split(/\r?\n/).map(item => item.trim()).filter(Boolean))],
        monthly_price: monthlyPrice,
        annual_price: annualPrice,
        max_restaurants: normalizeLimit(formData.max_restaurants),
        max_products: normalizeLimit(formData.max_products),
        max_categories: normalizeLimit(formData.max_categories),
        max_users: normalizeLimit(formData.max_users),
      };

      if (modalMode === "create") {
        await createPlan(payload);
      }

      if (modalMode === "edit" && selectedPlan) {
        await updatePlan(selectedPlan.id, payload);
      }

      closeModal();
      await loadPlans();
    } catch (err) {
      console.error(err);

      feedback.reportError(err, "salvar o plano");
    } finally {
      setSaving(false);
    }
  }

  async function handleDisablePlan(plan: Plan) {
    if (!plan.is_active) {
      feedback.info("Plano inativo", "Não é necessário desativar o plano novamente.");
      return;
    }

    const confirmed = await confirmAction({title:"Desativar plano", description:`Desativar o plano “${plan.name}”?`, confirmText:"Desativar", type:"warning"});

    if (!confirmed) return;

    try {
      setActionLoading(true);

      await disablePlan(plan.id);
      await loadPlans();
    } catch (err) {
      console.error(err);

      feedback.reportError(err, "desativar o plano");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDeletePlan(plan: Plan) {
    const confirmed = await confirmAction({title:"Excluir plano", description:`Excluir o plano “${plan.name}”? Esta ação não pode ser desfeita.`, confirmText:"Excluir", type:"danger"});

    if (!confirmed) return;

    try {
      setActionLoading(true);

      await deletePlan(plan.id);
      await loadPlans();
    } catch (err) {
      console.error(err);

      feedback.reportError(err, "excluir o plano");
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Planos"
        description="Defina preços e limites dos planos por conta."
        actions={
          <div className="sv-page-actions">
          <button
            type="button"
            onClick={loadPlans}
            disabled={loading}
            className="sv-action sv-action-outline"
          >
            {loading ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <RefreshCw size={18} />
            )}
            Atualizar
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="sv-action"
          >
            <Plus size={18} />
            Novo plano
          </button>
        </div>
        }
      />

      {error && (
        <div role="alert" className="sv-notice-danger">
          {error}
        </div>
      )}

      <div className="sv-master-filters">
        <MasterSearch label="Buscar plano" placeholder="Buscar plano…" value={search} onChange={setSearch} />

        <select
          aria-label="Status do plano"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="sv-field"
        >
          <option value="ALL">Todos os status</option>
          <option value="ACTIVE">Ativos</option>
          <option value="INACTIVE">Inativos</option>
        </select>
      </div>

      <div className="sv-surface">
        <div className="sv-master-table-scroll rounded-xl" role="region" aria-label="Planos" tabIndex={0}>
          <table role="table" className="sv-records w-full text-left text-sm" data-columns="8">
            <thead role="rowgroup" className="border-b border-border bg-muted/40 text-muted-foreground">
              <tr role="row">
                <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Plano</th>
                <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Mensal</th>
                <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Anual</th>
                <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Restaurantes</th>
                <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Produtos</th>
                <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Categorias</th>
                <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Status</th>
                <th role="columnheader" scope="col" className="px-5 py-4 text-right font-medium">Ações</th>
              </tr>
            </thead>

            <tbody role="rowgroup" className="divide-y divide-border">
              {filteredPlans.map((plan) => (
                <tr role="row" key={plan.id} className="transition hover:bg-accent/50">
                  <td role="cell" data-label="Plano" className="px-5 py-4">
                    <div>
                      <p className="font-medium text-foreground">
                        {plan.name}
                      </p>

                      <p className="text-xs text-muted-foreground">
                        {plan.description || "Sem descrição"}
                      </p>
                    </div>
                  </td>

                  <td role="cell" data-label="Mensal" className="px-5 py-4 text-muted-foreground">
                    {formatCurrency(plan.monthly_price)}
                  </td>

                  <td role="cell" data-label="Anual" className="px-5 py-4 text-muted-foreground">
                    {formatCurrency(plan.annual_price)}
                  </td>

                  <td role="cell" data-label="Restaurantes" className="px-5 py-4 text-muted-foreground">
                    {formatLimit(plan.max_restaurants, "restaurante")}
                  </td>

                  <td role="cell" data-label="Produtos" className="px-5 py-4 text-muted-foreground">
                    {formatLimit(plan.max_products, "produto")}
                  </td>

                  <td role="cell" data-label="Categorias" className="px-5 py-4 text-muted-foreground">
                    {formatLimit(plan.max_categories, "categoria")}
                  </td>

                  <td role="cell" data-label="Status" className="px-5 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${getStatusClass(
                        plan,
                      )}`}
                    >
                      {getPlanStatus(plan)}
                    </span>
                  </td>

                  <td role="cell" data-label="Ações" data-actions className="px-5 py-4">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        aria-label="Ver detalhes do plano" title="Ver detalhes do plano"
                        onClick={() => openViewModal(plan)}
                        className="sv-master-icon-action"
                      >
                        <Eye size={16} />
                      </button>

                      <button
                        type="button"
                        aria-label="Editar plano" title="Editar plano"
                        onClick={() => openEditModal(plan)}
                        className="sv-master-icon-action"
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        type="button"
                        aria-label="Desativar plano" title="Desativar plano"
                        onClick={() => handleDisablePlan(plan)}
                        disabled={actionLoading || !plan.is_active}
                        className="sv-master-icon-action"
                      >
                        <Power size={16} />
                      </button>

                      <button
                        type="button"
                        aria-label="Excluir plano" title="Excluir plano"
                        onClick={() => handleDeletePlan(plan)}
                        disabled={actionLoading}
                        className="sv-master-icon-action" data-danger
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {!loading && filteredPlans.length === 0 && (
                <tr role="row">
                  <td role="cell"
                    colSpan={8}
                    className="px-5 py-10 text-center text-sm text-muted-foreground"
                  >
                    Nenhum plano encontrado.
                  </td>
                </tr>
              )}

              {loading && (
                <tr role="row">
                  <td role="cell"
                    colSpan={8}
                    className="px-5 py-10 text-center text-sm text-muted-foreground"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Loader2 size={16} className="animate-spin" />
                      Carregando planos...
                    </span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-border px-5 py-4">
          <p className="text-sm text-muted-foreground">
            Mostrando {filteredPlans.length} de {plans.length} {plans.length === 1 ? "plano" : "planos"}
          </p>

        </div>
      </div>

      <Dialog open={modalMode !== null} onOpenChange={(open) => { if (!open) closeModal(); }}>
        {modalMode && (
          <MasterDialog
            title={modalMode === "create" ? "Novo plano" : modalMode === "edit" ? "Editar plano" : "Detalhes do plano"}
            description={modalMode === "view" ? "Dados cadastrados para este plano." : "Preencha os dados do plano."}
            busy={saving}
          >
            <DialogBody>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label htmlFor="master-planos-1" className="text-sm font-medium text-foreground">
                  Nome do plano *
                </label>

                <input id="master-planos-1"
                  value={formData.name}
                  disabled={modalMode === "view"}
                  onChange={(event) =>
                    updateFormField("name", event.target.value)
                  }
                  placeholder="Ex.: Plano Serviu"
                  className="mt-2 w-full"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="master-planos-2" className="text-sm font-medium text-foreground">
                  Descrição
                </label>

                <textarea id="master-planos-2"
                  value={formData.description}
                  disabled={modalMode === "view"}
                  onChange={(event) =>
                    updateFormField("description", event.target.value)
                  }
                  placeholder="Descrição do plano"
                  className="mt-2 w-full"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="master-planos-3" className="text-sm font-medium text-foreground">
                  Benefícios apresentados ao cliente (um por linha)
                </label>
                <textarea id="master-planos-3"
                  value={formData.benefits}
                  disabled={modalMode === "view"}
                  onChange={(event) => updateFormField("benefits", event.target.value)}
                  placeholder={"Ex.: Cardápio digital\nLink e QR Code\nSuporte por e-mail"}
                  rows={4}
                  className="mt-2 w-full"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  Apenas benefícios realmente disponíveis. Limites numéricos estão nos campos abaixo.
                </p>
              </div>

              <div>
                <label htmlFor="master-planos-4" className="text-sm font-medium text-foreground">
                  Preço mensal *
                </label>

                <input id="master-planos-4"
                  type="text"
                  inputMode="numeric"
                  value={formData.monthly_price}
                  disabled={modalMode === "view"}
                  onChange={(event) =>
                    updateFormField(
                      "monthly_price",
                      formatMoneyInput(event.target.value),
                    )
                  }
                  placeholder="59,90"
                  className="mt-2 w-full"
                />
              </div>

              <div>
                <label htmlFor="master-planos-5" className="text-sm font-medium text-foreground">
                  Preço anual *
                </label>

                <input id="master-planos-5"
                  type="text"
                  inputMode="numeric"
                  value={formData.annual_price}
                  disabled={modalMode === "view"}
                  onChange={(event) =>
                    updateFormField(
                      "annual_price",
                      formatMoneyInput(event.target.value),
                    )
                  }
                  placeholder="599,90"
                  className="mt-2 w-full"
                />
              </div>

              <div>
                <label htmlFor="master-planos-6" className="text-sm font-medium text-foreground">
                  Máximo de restaurantes
                </label>

                <input id="master-planos-6"
                  value={formData.max_restaurants}
                  disabled={modalMode === "view"}
                  onChange={(event) =>
                    updateFormField("max_restaurants", event.target.value)
                  }
                  placeholder="Vazio = ilimitado"
                  className="mt-2 w-full"
                />
              </div>

              <div>
                <label htmlFor="master-planos-7" className="text-sm font-medium text-foreground">
                  Máximo de produtos
                </label>

                <input id="master-planos-7"
                  value={formData.max_products}
                  disabled={modalMode === "view"}
                  onChange={(event) =>
                    updateFormField("max_products", event.target.value)
                  }
                  placeholder="Vazio = ilimitado"
                  className="mt-2 w-full"
                />
              </div>

              <div>
                <label htmlFor="master-planos-8" className="text-sm font-medium text-foreground">
                  Máximo de categorias
                </label>

                <input id="master-planos-8"
                  value={formData.max_categories}
                  disabled={modalMode === "view"}
                  onChange={(event) =>
                    updateFormField("max_categories", event.target.value)
                  }
                  placeholder="Vazio = ilimitado"
                  className="mt-2 w-full"
                />
              </div>

              <div>
                <label htmlFor="master-planos-9" className="text-sm font-medium text-foreground">
                  Máximo de usuários
                </label>

                <input id="master-planos-9"
                  value={formData.max_users}
                  disabled={modalMode === "view"}
                  onChange={(event) =>
                    updateFormField("max_users", event.target.value)
                  }
                  placeholder="Vazio = ilimitado"
                  className="mt-2 w-full"
                />
              </div>

              {selectedPlan && (
                <div>
                  <label className="text-sm font-medium text-foreground">
                    Status
                  </label>

                  <div className="mt-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${getStatusClass(
                        selectedPlan,
                      )}`}
                    >
                      {getPlanStatus(selectedPlan)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            </DialogBody>
            <DialogFooter>
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="sv-action sv-action-outline"
              >
                {modalMode === "view" ? "Fechar" : "Cancelar"}
              </button>

              {modalMode !== "view" && (
                <button
                  type="button"
                  onClick={handleSavePlan}
                  disabled={saving}
                  className="sv-action"
                >
                  {saving && <Loader2 size={16} className="animate-spin" />}
                  {saving ? "Salvando..." : "Salvar plano"}
                </button>
              )}
            </DialogFooter>
          </MasterDialog>
        )}
      </Dialog>
    </>
  );
}
