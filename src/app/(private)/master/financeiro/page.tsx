"use client";

import { MasterSearch } from "../_components/MasterSearch";

import { MasterDialog } from "../_components/MasterDialog";

import { useFeedback } from "@/context/FeedbackContext";
import { Dialog, DialogBody, DialogFooter } from "@/components/ui/dialog";

import { useEffect, useMemo, useState } from "react";

import {
  AlertCircle,
  CheckCircle,
  CreditCard,
  DollarSign,
  ExternalLink,
  Eye,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  Wallet,
  X,
  XCircle,
} from "lucide-react";

import PageHeader from "@/components/PageHeader";
import { MasterMetricCard } from "../_components/masterMetricCard";

import {
  cancelPayment,
  createAsaasCharge,
  createPayment,
  deletePayment,
  generateMonthlyPayments,
  getPaymentReminders,
  getPayments,
  getSubscriptions,
  markPaymentAsPaid,
  type Payment,
  type PaymentGatewayProvider,
  type PaymentReminder,
  type PaymentReminderChannel,
  type PaymentReminderStatus,
  type PaymentReminderType,
  type PaymentStatus,
  type Subscription,
} from "@/services/financeService";

type FinanceTab = "PAYMENTS" | "REMINDERS";
type PaymentStatusFilter = PaymentStatus | "ALL";
type ReminderStatusFilter = PaymentReminderStatus | "ALL";
type MetricsPeriod = "CURRENT_MONTH" | "ALL" | "CUSTOM_MONTH";

const statusStyles: Record<PaymentStatus, string> = {
  PAID: "sv-master-tone-ok",
  PENDING: "sv-master-tone-warning",
  OVERDUE: "sv-master-tone-danger",
  CANCELED: "sv-master-tone-neutral",
};

const statusLabels: Record<PaymentStatus, string> = {
  PAID: "Pago",
  PENDING: "Pendente",
  OVERDUE: "Atrasado",
  CANCELED: "Cancelado",
};

const gatewayLabels: Record<PaymentGatewayProvider, string> = {
  MANUAL: "Manual",
  ASAAS: "Asaas",
};

const gatewayStyles: Record<PaymentGatewayProvider, string> = {
  MANUAL: "sv-master-tone-neutral",
  ASAAS: "sv-master-tone-info",
};

const metricsPeriodLabels: Record<MetricsPeriod, string> = {
  CURRENT_MONTH: "Este mês",
  ALL: "Todos os meses",
  CUSTOM_MONTH: "Mês específico",
};

const reminderTypeLabels: Record<PaymentReminderType, string> = {
  BEFORE_DUE: "Antes do vencimento",
  DUE_TODAY: "Vence hoje",
  OVERDUE: "Atrasado",
  BLOCKED: "Bloqueado",
};

const reminderStatusLabels: Record<PaymentReminderStatus, string> = {
  PENDING: "Pendente",
  SENT: "Enviado",
  FAILED: "Falhou",
  SKIPPED: "Ignorado",
};

const reminderStatusStyles: Record<PaymentReminderStatus, string> = {
  PENDING: "sv-master-tone-warning",
  SENT: "sv-master-tone-ok",
  FAILED: "sv-master-tone-danger",
  SKIPPED: "sv-master-tone-neutral",
};

const reminderChannelLabels: Record<PaymentReminderChannel, string> = {
  EMAIL: "E-mail",
  WHATSAPP: "WhatsApp",
};

const reminderChannelStyles: Record<PaymentReminderChannel, string> = {
  EMAIL: "sv-master-tone-info",
  WHATSAPP: "sv-master-tone-ok",
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

function formatCurrencyInput(value: number | string | null | undefined) {
  const numberValue = Number(value ?? 0);

  return numberValue.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDate(date: string) {
  if (!date) return "-";

  const cleanDate = date.split("T")[0];
  const [year, month, day] = cleanDate.split("-");

  if (!year || !month || !day) return date;

  return `${day}/${month}/${year}`;
}

function formatDateTime(date: string | null) {
  if (!date) return "-";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return formatDate(date);
  }

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(parsedDate);
}

function getDateInputValue(daysToAdd = 30) {
  const date = new Date();

  date.setDate(date.getDate() + daysToAdd);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getCurrentMonthKey() {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");

  return `${year}-${month}`;
}

function parseCurrencyInput(value: string) {
  return Number(value.replace(/\./g, "").replace(",", "."));
}

function isPastDueDate(date: string) {
  const cleanDate = date.split("T")[0];
  const [year, month, day] = cleanDate.split("-").map(Number);

  if (!year || !month || !day) return false;

  const dueDate = new Date(year, month - 1, day);
  const today = new Date();

  today.setHours(0, 0, 0, 0);

  return dueDate < today;
}

function getPaymentDateTime(payment: Payment) {
  const cleanDate = payment.due_date.split("T")[0];

  if (!cleanDate) return 0;

  return new Date(`${cleanDate}T00:00:00`).getTime();
}

function getPaymentMonthKey(payment: Payment) {
  const cleanDate = payment.due_date.split("T")[0];

  if (!cleanDate) return "";

  const [year, month] = cleanDate.split("-");

  if (!year || !month) return "";

  return `${year}-${month}`;
}

function isCurrentMonthPayment(payment: Payment) {
  return getPaymentMonthKey(payment) === getCurrentMonthKey();
}

function formatMonthLabel(monthKey: string) {
  const [yearText, monthText] = monthKey.split("-");

  const year = Number(yearText);
  const month = Number(monthText);

  if (!year || !month) return monthKey;

  const label = new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
  }).format(new Date(year, month - 1, 1));

  return label.charAt(0).toUpperCase() + label.slice(1);
}

function getEffectiveStatus(payment: Payment): PaymentStatus {
  if (payment.status === "PENDING" && isPastDueDate(payment.due_date)) {
    return "OVERDUE";
  }

  return payment.status;
}

function getPaymentGatewayProvider(payment: Payment): PaymentGatewayProvider {
  return payment.gateway_provider ?? "MANUAL";
}

function getPaymentInvoiceUrl(payment: Payment) {
  return payment.gateway_invoice_url ?? payment.gateway_payment_url ?? "";
}

function getReminderInvoiceUrl(reminder: PaymentReminder) {
  return reminder.gateway_invoice_url ?? reminder.gateway_payment_url ?? "";
}

function canGenerateAsaasCharge(payment: Payment) {
  return (
    payment.status === "PENDING" &&
    getPaymentGatewayProvider(payment) !== "ASAAS" &&
    !payment.gateway_payment_id
  );
}

function mergePaymentDetails(currentPayment: Payment, updatedPayment: Payment) {
  return {
    ...currentPayment,
    ...updatedPayment,
    owner_name: updatedPayment.owner_name ?? currentPayment.owner_name,
    owner_email: updatedPayment.owner_email ?? currentPayment.owner_email,
    total_restaurants:
      updatedPayment.total_restaurants ?? currentPayment.total_restaurants,
    plan_name: updatedPayment.plan_name ?? currentPayment.plan_name,
    subscription_status:
      updatedPayment.subscription_status ?? currentPayment.subscription_status,
  };
}

function getPaymentsByPeriod(
  payments: Payment[],
  metricsPeriod: MetricsPeriod,
  selectedMonth: string,
) {
  return payments
    .filter((payment) => {
      if (metricsPeriod === "CURRENT_MONTH") {
        return isCurrentMonthPayment(payment);
      }

      if (metricsPeriod === "CUSTOM_MONTH") {
        return getPaymentMonthKey(payment) === selectedMonth;
      }

      return true;
    })
    .sort((a, b) => getPaymentDateTime(b) - getPaymentDateTime(a));
}

async function fetchFinanceData() {
  // O backend do MVP oferece apenas consultas de pagamentos e assinaturas.
  // Não solicitar /payment-reminders, pois essa rota não existe.
  const [paymentsResult, subscriptionsResult] = await Promise.allSettled([
    getPayments(),
    getSubscriptions(),
  ]);

  if (paymentsResult.status === "rejected" && subscriptionsResult.status === "rejected") {
    throw new Error("Não foi possível consultar pagamentos nem assinaturas. Verifique a API e tente novamente.");
  }

  const warnings: string[] = [];
  if (paymentsResult.status === "rejected") warnings.push("Falha ao consultar pagamentos.");
  if (subscriptionsResult.status === "rejected") warnings.push("Falha ao consultar assinaturas.");

  return {
    paymentsData: paymentsResult.status === "fulfilled" ? paymentsResult.value : [],
    subscriptionsData: subscriptionsResult.status === "fulfilled" ? subscriptionsResult.value : [],
    remindersData: [] as PaymentReminder[],
    warning: warnings.join(" "),
  };
}

export default function MasterFinanceiroPage() {
  const feedback = useFeedback();
  const { confirmAction } = feedback;
  const [payments, setPayments] = useState<Payment[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [reminders, setReminders] = useState<PaymentReminder[]>([]);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [asaasChargeLoading, setAsaasChargeLoading] = useState<string | null>(
    null,
  );
  const [deletePaymentLoading, setDeletePaymentLoading] = useState<string | null>(
    null,
  );
  const [generateMonthlyLoading, setGenerateMonthlyLoading] = useState(false);
  const [error, setError] = useState("");
  const [viewPayment, setViewPayment] = useState<Payment | null>(null);

  const [activeTab] = useState<FinanceTab>("PAYMENTS");

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<PaymentStatusFilter>("ALL");
  const [metricsPeriod, setMetricsPeriod] =
    useState<MetricsPeriod>("CURRENT_MONTH");
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey());

  const [reminderSearchTerm, setReminderSearchTerm] = useState("");
  const [reminderStatusFilter, setReminderStatusFilter] =
    useState<ReminderStatusFilter>("ALL");

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [selectedSubscriptionId, setSelectedSubscriptionId] = useState("");
  const [newPaymentAmount, setNewPaymentAmount] = useState("0,00");
  const [newPaymentDueDate, setNewPaymentDueDate] = useState(
    getDateInputValue(30),
  );

  const availableSubscriptions = useMemo(() => {
    return subscriptions.filter(
      (subscription) => subscription.status !== "CANCELED",
    );
  }, [subscriptions]);

  const selectedCreateSubscription = useMemo(() => {
    const effectiveSubscriptionId =
      selectedSubscriptionId || availableSubscriptions[0]?.id || "";

    return (
      availableSubscriptions.find(
        (subscription) => subscription.id === effectiveSubscriptionId,
      ) ?? null
    );
  }, [availableSubscriptions, selectedSubscriptionId]);

  const availableMonths = useMemo(() => {
    const monthMap = new Map<string, string>();

    payments.forEach((payment) => {
      const monthKey = getPaymentMonthKey(payment);

      if (!monthKey) return;

      monthMap.set(monthKey, formatMonthLabel(monthKey));
    });

    return Array.from(monthMap.entries())
      .map(([value, label]) => ({
        value,
        label,
      }))
      .sort((a, b) => b.value.localeCompare(a.value));
  }, [payments]);

  const selectedPeriodLabel = useMemo(() => {
    if (metricsPeriod === "CUSTOM_MONTH") {
      return selectedMonth ? formatMonthLabel(selectedMonth) : "Mês específico";
    }

    return metricsPeriodLabels[metricsPeriod];
  }, [metricsPeriod, selectedMonth]);

  const periodPayments = useMemo(() => {
    return getPaymentsByPeriod(payments, metricsPeriod, selectedMonth);
  }, [payments, metricsPeriod, selectedMonth]);

  async function handleRefreshFinanceData() {
    try {
      setLoading(true);
      setError("");

      const { paymentsData, subscriptionsData, remindersData, warning } =
        await fetchFinanceData();
      setError(warning);

      setPayments(paymentsData);
      setSubscriptions(subscriptionsData);
      setReminders(remindersData);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Erro ao carregar dados financeiros";

      setError(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let isMounted = true;

    async function loadInitialFinanceData() {
      try {
        const { paymentsData, subscriptionsData, remindersData, warning } =
          await fetchFinanceData();

        if (!isMounted) return;
        setError(warning);

        setPayments(paymentsData);
        setSubscriptions(subscriptionsData);
        setReminders(remindersData);
      } catch (err) {
        if (!isMounted) return;

        const message =
          err instanceof Error
            ? err.message
            : "Erro ao carregar dados financeiros";

        setError(message);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadInitialFinanceData();

    return () => {
      isMounted = false;
    };
  }, []);

  const metrics = useMemo(() => {
    const validPayments = periodPayments.filter(
      (payment) => payment.status !== "CANCELED",
    );

    const monthlyRecurringRevenue = subscriptions
      .filter((subscription) => subscription.status === "ACTIVE")
      .reduce((total, subscription) => total + subscription.monthly_price, 0);

    const expectedRevenue = validPayments.reduce(
      (total, payment) => total + payment.amount,
      0,
    );

    const received = validPayments
      .filter((payment) => payment.status === "PAID")
      .reduce((total, payment) => total + payment.amount, 0);

    const pending = validPayments
      .filter((payment) => getEffectiveStatus(payment) === "PENDING")
      .reduce((total, payment) => total + payment.amount, 0);

    const overdue = validPayments
      .filter((payment) => getEffectiveStatus(payment) === "OVERDUE")
      .reduce((total, payment) => total + payment.amount, 0);

    const activeSubscriptions = subscriptions.filter(
      (subscription) => subscription.status === "ACTIVE",
    ).length;

    return {
      monthlyRecurringRevenue,
      expectedRevenue,
      received,
      pending,
      overdue,
      activeSubscriptions,
      validPaymentsCount: validPayments.length,
    };
  }, [periodPayments, subscriptions]);

  const reminderMetrics = useMemo(() => {
    const sent = reminders.filter((reminder) => reminder.status === "SENT");
    const failed = reminders.filter((reminder) => reminder.status === "FAILED");
    const email = reminders.filter((reminder) => reminder.channel === "EMAIL");
    const whatsapp = reminders.filter(
      (reminder) => reminder.channel === "WHATSAPP",
    );

    return {
      total: reminders.length,
      sent: sent.length,
      failed: failed.length,
      email: email.length,
      whatsapp: whatsapp.length,
    };
  }, [reminders]);

  const filteredPayments = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return periodPayments.filter((payment) => {
      const status = getEffectiveStatus(payment);
      const gatewayProvider = getPaymentGatewayProvider(payment);

      const matchesStatus = statusFilter === "ALL" || status === statusFilter;

      const searchableContent = [
        payment.owner_name ?? "",
        payment.owner_email ?? "",
        payment.plan_name ?? "",
        gatewayLabels[gatewayProvider],
        payment.gateway_status ?? "",
        String(payment.total_restaurants ?? ""),
        formatCurrency(payment.amount),
        formatDate(payment.due_date),
        statusLabels[status],
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        normalizedSearch.length === 0 ||
        searchableContent.includes(normalizedSearch);

      return matchesStatus && matchesSearch;
    });
  }, [periodPayments, searchTerm, statusFilter]);

  const filteredReminders = useMemo(() => {
    const normalizedSearch = reminderSearchTerm.trim().toLowerCase();

    return reminders.filter((reminder) => {
      const matchesStatus =
        reminderStatusFilter === "ALL" ||
        reminder.status === reminderStatusFilter;

      const amountText =
        typeof reminder.amount === "number"
          ? formatCurrency(reminder.amount)
          : "";

      const searchableContent = [
        reminder.owner_name ?? "",
        reminder.owner_email ?? "",
        reminder.recipient ?? "",
        reminder.subject ?? "",
        reminder.message ?? "",
        reminder.channel ? reminderChannelLabels[reminder.channel] : "",
        reminder.reminder_type
          ? reminderTypeLabels[reminder.reminder_type]
          : "",
        reminder.status ? reminderStatusLabels[reminder.status] : "",
        reminder.gateway_status ?? "",
        amountText,
        reminder.due_date ? formatDate(reminder.due_date) : "",
        reminder.reminder_date ? formatDate(reminder.reminder_date) : "",
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        normalizedSearch.length === 0 ||
        searchableContent.includes(normalizedSearch);

      return matchesStatus && matchesSearch;
    });
  }, [reminders, reminderSearchTerm, reminderStatusFilter]);

  const hasActiveFilters = searchTerm.trim() !== "" || statusFilter !== "ALL";

  const hasActiveReminderFilters =
    reminderSearchTerm.trim() !== "" || reminderStatusFilter !== "ALL";

  function clearFilters() {
    setSearchTerm("");
    setStatusFilter("ALL");
  }

  function clearReminderFilters() {
    setReminderSearchTerm("");
    setReminderStatusFilter("ALL");
  }

  function handleMetricsPeriodChange(value: MetricsPeriod) {
    setMetricsPeriod(value);
    setSearchTerm("");
    setStatusFilter("ALL");

    if (value === "CUSTOM_MONTH") {
      const firstAvailableMonth = availableMonths[0]?.value;

      if (firstAvailableMonth) {
        setSelectedMonth(firstAvailableMonth);
      }
    }
  }

  function openCreateModal() {
    const firstSubscription = availableSubscriptions[0] ?? null;

    setSelectedSubscriptionId(firstSubscription?.id ?? "");
    setNewPaymentAmount(formatCurrencyInput(firstSubscription?.monthly_price));
    setNewPaymentDueDate(getDateInputValue(30));
    setCreateModalOpen(true);
  }

  function handleSelectedSubscriptionChange(subscriptionId: string) {
    const subscription =
      availableSubscriptions.find(
        (availableSubscription) =>
          availableSubscription.id === subscriptionId,
      ) ?? null;

    setSelectedSubscriptionId(subscriptionId);
    setNewPaymentAmount(formatCurrencyInput(subscription?.monthly_price));
  }

  function closeCreateModal() {
    if (createLoading) return;

    setCreateModalOpen(false);
  }

  function handleOpenInvoice(payment: Payment) {
    const invoiceUrl = getPaymentInvoiceUrl(payment);

    if (!invoiceUrl) {
      feedback.warning("Link indisponível", "Esta fatura ainda não possui link de pagamento.");
      return;
    }

    window.open(invoiceUrl, "_blank", "noopener,noreferrer");
  }

  function handleOpenReminderInvoice(reminder: PaymentReminder) {
    const invoiceUrl = getReminderInvoiceUrl(reminder);

    if (!invoiceUrl) {
      feedback.warning("Link indisponível", "Este lembrete não possui link de pagamento.");
      return;
    }

    window.open(invoiceUrl, "_blank", "noopener,noreferrer");
  }

  async function handleGenerateMonthlyPayments() {
    const confirmed = await confirmAction({title:"Gerar faturas mensais?", description:"Serão geradas faturas para as assinaturas ativas sem fatura pendente, paga ou atrasada no mês.", confirmText:"Gerar faturas", type:"warning"});

    if (!confirmed) return;

    try {
      setGenerateMonthlyLoading(true);

      const result = await generateMonthlyPayments({
        create_asaas_charges: true,
      });

      feedback.show({
        type: result.asaas_failed_count > 0 ? "warning" : "success",
        title: result.asaas_failed_count > 0 ? "Geração concluída com pendências" : "Geração mensal concluída",
        description: [
          `Assinaturas prontas: ${result.total_subscriptions_ready}`,
          `Faturas geradas: ${result.generated_count}`,
          `Faturas ignoradas: ${result.skipped_count}`,
          `Cobranças Asaas geradas: ${result.asaas_generated_count}`,
          `Cobranças Asaas com erro: ${result.asaas_failed_count}`,
          `Cobranças Asaas ignoradas: ${result.asaas_skipped_count}`,
        ].join("\n"),
      });

      await handleRefreshFinanceData();
    } catch (err) {
      feedback.reportError(err, "gerar as faturas mensais");
    } finally {
      setGenerateMonthlyLoading(false);
    }
  }

  async function handleCreatePayment() {
    const effectiveSubscriptionId =
      selectedSubscriptionId || availableSubscriptions[0]?.id || "";

    const selectedSubscription = availableSubscriptions.find(
      (subscription) => subscription.id === effectiveSubscriptionId,
    );

    if (!selectedSubscription) {
      feedback.warning("Confira os dados", "Selecione uma assinatura válida.");
      return;
    }

    const amount = parseCurrencyInput(newPaymentAmount);

    if (!amount || Number.isNaN(amount) || amount <= 0) {
      feedback.warning("Confira os dados", "Informe um valor válido para a fatura.");
      return;
    }

    if (!newPaymentDueDate) {
      feedback.warning("Confira os dados", "Informe a data de vencimento.");
      return;
    }

    try {
      setCreateLoading(true);

      const createdPayment = await createPayment({
        owner_user_id: selectedSubscription.owner_user_id,
        subscription_id: selectedSubscription.id,
        amount,
        due_date: newPaymentDueDate,
        status: "PENDING",
        create_asaas_charge: true,
      });

      const paymentWithDetails: Payment = {
        ...createdPayment,
        owner_name: selectedSubscription.owner_name,
        owner_email: selectedSubscription.owner_email,
        total_restaurants: selectedSubscription.total_restaurants,
        plan_name: selectedSubscription.plan_name,
        subscription_status: selectedSubscription.status,
      };

      setPayments((currentPayments) => [
        paymentWithDetails,
        ...currentPayments,
      ]);

      setCreateModalOpen(false);

      const invoiceUrl = getPaymentInvoiceUrl(createdPayment);

      if (invoiceUrl) {
        const openInvoice = await confirmAction({title:"Abrir cobrança?", description:"Fatura criada no Asaas com sucesso. Deseja abrir o link de pagamento agora?", confirmText:"Abrir cobrança", type:"info"});

        if (openInvoice) {
          window.open(invoiceUrl, "_blank", "noopener,noreferrer");
        }
      }
    } catch (err) {
      feedback.reportError(err, "criar a fatura");
    } finally {
      setCreateLoading(false);
    }
  }

  async function handleCreateAsaasCharge(payment: Payment) {
    if (!canGenerateAsaasCharge(payment)) {
      feedback.warning("Cobrança indisponível", "Não é possível gerar uma cobrança no Asaas para esta fatura.");
      return;
    }

    const confirmed = await confirmAction({title:"Gerar cobrança no Asaas?", description:"Será criada uma cobrança vinculada a esta fatura.", confirmText:"Gerar cobrança", type:"warning"});

    if (!confirmed) return;

    try {
      setAsaasChargeLoading(payment.id);

      const result = await createAsaasCharge(payment.id, {
        billing_type: "UNDEFINED",
      });

      setPayments((currentPayments) =>
        currentPayments.map((currentPayment) =>
          currentPayment.id === result.payment.id
            ? mergePaymentDetails(currentPayment, result.payment)
            : currentPayment,
        ),
      );

      const invoiceUrl = getPaymentInvoiceUrl(result.payment);

      if (invoiceUrl) {
        const openNow = await confirmAction({title:"Abrir cobrança?", description:"Cobrança Asaas gerada com sucesso. Deseja abrir a fatura agora?", confirmText:"Abrir cobrança", type:"info"});

        if (openNow) {
          window.open(invoiceUrl, "_blank", "noopener,noreferrer");
        }
      } else {
        feedback.success("Cobrança gerada", "A cobrança foi criada no Asaas.");
      }
    } catch (err) {
      feedback.reportError(err, "gerar a cobrança no Asaas");
    } finally {
      setAsaasChargeLoading(null);
    }
  }

  async function handleMarkAsPaid(payment: Payment) {
    const gatewayProvider = getPaymentGatewayProvider(payment);

    if (gatewayProvider === "ASAAS") {
      feedback.info("Confirmação automática",
        "O Asaas confirma o pagamento automaticamente. Não é necessário marcar a fatura como paga.",
      );
      return;
    }

    const confirmed = await confirmAction({title:"Marcar fatura como paga?", description:"Confirme apenas se você já recebeu o pagamento.", confirmText:"Marcar como paga", type:"warning"});

    if (!confirmed) return;

    try {
      setActionLoading(payment.id);

      const updatedPayment = await markPaymentAsPaid(payment.id);

      setPayments((currentPayments) =>
        currentPayments.map((currentPayment) =>
          currentPayment.id === updatedPayment.id
            ? mergePaymentDetails(currentPayment, updatedPayment)
            : currentPayment,
        ),
      );
    } catch (err) {
      feedback.reportError(err, "marcar a fatura como paga");
    } finally {
      setActionLoading(null);
    }
  }

  async function handleCancelPayment(payment: Payment) {
    const confirmed = await confirmAction({title:"Cancelar fatura?", description:"A fatura será cancelada, sem registro de pagamento.", confirmText:"Cancelar fatura", type:"danger"});

    if (!confirmed) return;

    try {
      setActionLoading(payment.id);

      const updatedPayment = await cancelPayment(payment.id);

      setPayments((currentPayments) =>
        currentPayments.map((currentPayment) =>
          currentPayment.id === updatedPayment.id
            ? mergePaymentDetails(currentPayment, updatedPayment)
            : currentPayment,
        ),
      );
    } catch (err) {
      feedback.reportError(err, "cancelar a fatura");
    } finally {
      setActionLoading(null);
    }
  }

  async function handleDeletePayment(payment: Payment) {
    const confirmed = await confirmAction({title:"Excluir fatura?", description:"A fatura e os lembretes vinculados serão excluídos. Faturas pagas não podem ser excluídas. Para excluir uma fatura do Asaas, cancele-a primeiro.", confirmText:"Excluir", type:"danger"});

    if (!confirmed) return;

    try {
      setDeletePaymentLoading(payment.id);

      await deletePayment(payment.id);

      setPayments((currentPayments) =>
        currentPayments.filter((currentPayment) => currentPayment.id !== payment.id),
      );

      setReminders((currentReminders) =>
        currentReminders.filter(
          (currentReminder) => currentReminder.payment_id !== payment.id,
        ),
      );
    } catch (err) {
      feedback.reportError(err, "excluir a fatura");
    } finally {
      setDeletePaymentLoading(null);
    }
  }

  function handleViewPayment(payment: Payment) {
    setViewPayment(payment);
  }

  function handleViewReminder(reminder: PaymentReminder) {
    const invoiceUrl = getReminderInvoiceUrl(reminder);

    feedback.info("Detalhes do lembrete",
      [
        `Cliente: ${reminder.owner_name ?? "Não informado"}`,
        `E-mail do dono: ${reminder.owner_email ?? "-"}`,
        `Destinatário: ${reminder.recipient ?? "-"}`,
        `Canal: ${reminderChannelLabels[reminder.channel]}`,
        `Tipo: ${reminderTypeLabels[reminder.reminder_type]}`,
        `Status: ${reminderStatusLabels[reminder.status]}`,
        `Data do lembrete: ${formatDate(reminder.reminder_date)}`,
        `Enviado em: ${formatDateTime(reminder.sent_at)}`,
        `Valor da fatura: ${
          typeof reminder.amount === "number"
            ? formatCurrency(reminder.amount)
            : "-"
        }`,
        `Vencimento: ${reminder.due_date ? formatDate(reminder.due_date) : "-"}`,
        `Status da fatura: ${reminder.payment_status ?? "-"}`,
        `Gateway: ${reminder.gateway_provider ?? "-"}`,
        `Status no gateway: ${reminder.gateway_status ?? "-"}`,
        `Assunto: ${reminder.subject ?? "-"}`,
        `Link da fatura: ${invoiceUrl || "-"}`,
        `Erro: ${reminder.error_message ? "Não foi possível enviar o lembrete." : "Nenhum erro registrado."}`,
      ].join("\n"),
    );
  }

  return (
    <>
      {viewPayment && (() => {
        const payment = viewPayment;
        const status = getEffectiveStatus(payment);
        const provider = getPaymentGatewayProvider(payment);
        const invoiceUrl = getPaymentInvoiceUrl(payment);
        const safeInvoiceUrl = invoiceUrl && /^https:\/\//i.test(invoiceUrl) ? invoiceUrl : null;
        const fields = [
          ["Cliente / dono", payment.owner_name || "Não informado"],
          ["E-mail", payment.owner_email || "Não informado"],
          ["Restaurantes", String(payment.total_restaurants ?? 0)],
          ["Plano", payment.plan_name || "Não informado"],
          ["Vencimento", formatDate(payment.due_date)],
          ["Pagamento em", payment.paid_at ? formatDate(payment.paid_at) : "Não registrado"],
          ["Gateway", gatewayLabels[provider]],
          ["Status no gateway", payment.gateway_status || "Não informado"],
        ];
        return (
          <Dialog open onOpenChange={(open) => { if (!open) setViewPayment(null); }}>
            <MasterDialog title="Detalhes da cobrança" description="Consulte os dados da cobrança e o status no Asaas.">
              <DialogBody className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted px-4 py-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Valor da cobrança</p>
                    <p className="mt-1 sv-metric text-foreground">{formatCurrency(payment.amount)}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[status]}`}>{statusLabels[status]}</span>
                </div>
                <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {fields.map(([label, value]) => (
                    <div key={label} className="min-w-0 rounded-lg border border-border p-3">
                      <dt className="text-xs text-muted-foreground">{label}</dt>
                      <dd className="mt-1 break-words text-sm font-medium text-foreground">{value}</dd>
                    </div>
                  ))}
                </dl>
                {payment.gateway_payment_id && (
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-xs text-muted-foreground">ID da cobrança no gateway</p>
                    <p className="mt-1 break-all font-mono text-xs text-foreground">{payment.gateway_payment_id}</p>
                  </div>
                )}
                <p className="text-xs text-muted-foreground">Somente consulta. O status da cobrança e o pagamento inicial do checkout são registros distintos.</p>
              </DialogBody>
              <DialogFooter>
                <button type="button" onClick={() => setViewPayment(null)} className="sv-action sv-action-outline">Fechar</button>
                {safeInvoiceUrl && (
                  <a href={safeInvoiceUrl} target="_blank" rel="noopener noreferrer" className="sv-action"><ExternalLink size={15} /> Ver cobrança no Asaas</a>
                )}
              </DialogFooter>
            </MasterDialog>
          </Dialog>
        );
      })()}

      <PageHeader
        title="Financeiro"
        description="Consulte as cobranças da plataforma. As operações financeiras são feitas no Asaas."
        actions={
          <div className="sv-page-actions">
            <span className="sv-caption">Somente consulta</span>

            <button
              type="button"
              onClick={handleRefreshFinanceData}
              disabled={loading}
              className="sv-action sv-action-outline"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Atualizar
            </button>
          </div>
        }
      />

      {error && (
        <div role="alert" className="sv-notice-danger flex items-center gap-3">
          <AlertCircle className="h-5 w-5" />
          {error}
        </div>
      )}

      <div className="mb-5 sv-surface p-4">
        <div className="sv-master-filters sv-master-finance-filters">
          <div>
            <label htmlFor="master-metricsPeriod" className="sv-caption mb-1 block">
              Período
            </label>
            <select id="master-metricsPeriod"
              value={metricsPeriod}
              onChange={(event) =>
                handleMetricsPeriodChange(
                  event.target.value as MetricsPeriod,
                )
              }
              className="sv-field"
            >
              <option value="CURRENT_MONTH">Este mês</option>
              <option value="ALL">Todos os meses</option>
              <option value="CUSTOM_MONTH">Mês específico</option>
            </select>
          </div>

          {metricsPeriod === "CUSTOM_MONTH" && (
            <div>
              <label htmlFor="master-selectedMonth" className="sv-caption mb-1 block">
                Mês
              </label>
              <select id="master-selectedMonth"
                value={selectedMonth}
                onChange={(event) => {
                  setSelectedMonth(event.target.value);
                  setSearchTerm("");
                  setStatusFilter("ALL");
                }}
                disabled={availableMonths.length === 0}
                className="sv-field"
              >
                {availableMonths.length === 0 ? (
                  <option value="">Nenhum mês disponível</option>
                ) : (
                  availableMonths.map((month) => (
                    <option key={month.value} value={month.value}>
                      {month.label}
                    </option>
                  ))
                )}
              </select>
            </div>
          )}

          {activeTab === "PAYMENTS" ? (
            <>
              <div>
                <label htmlFor="master-searchTerm" className="sv-caption mb-1 block">
                  Buscar cobrança
                </label>
                <MasterSearch id="master-searchTerm" label="Buscar cobrança" placeholder="Cliente, e-mail, plano…" value={searchTerm} onChange={setSearchTerm} />
              </div>

              <div>
                <label htmlFor="master-statusFilter" className="sv-caption mb-1 block">
                  Status
                </label>
                <select id="master-statusFilter"
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(
                      event.target.value as PaymentStatusFilter,
                    )
                  }
                  className="sv-field"
                >
                  <option value="ALL">Todos os status</option>
                  <option value="PAID">Pago</option>
                  <option value="PENDING">Pendente</option>
                  <option value="OVERDUE">Atrasado</option>
                  <option value="CANCELED">Cancelado</option>
                </select>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="sv-action sv-action-outline"
                >
                  <X className="h-4 w-4" />
                  Limpar
                </button>
              )}
            </>
          ) : (
            <>
              <div>
                <label htmlFor="master-reminderSearchTerm" className="sv-caption mb-1 block">
                  Buscar lembrete
                </label>
                <MasterSearch id="master-reminderSearchTerm" label="Buscar lembrete" placeholder="Cliente, e-mail, assunto…" value={reminderSearchTerm} onChange={setReminderSearchTerm} />
              </div>

              <div>
                <label htmlFor="master-reminderStatusFilter" className="sv-caption mb-1 block">
                  Status
                </label>
                <select id="master-reminderStatusFilter"
                  value={reminderStatusFilter}
                  onChange={(event) =>
                    setReminderStatusFilter(
                      event.target.value as ReminderStatusFilter,
                    )
                  }
                  className="sv-field"
                >
                  <option value="ALL">Todos os status</option>
                  <option value="PENDING">Pendente</option>
                  <option value="SENT">Enviado</option>
                  <option value="FAILED">Falhou</option>
                  <option value="SKIPPED">Ignorado</option>
                </select>
              </div>

              {hasActiveReminderFilters && (
                <button
                  type="button"
                  onClick={clearReminderFilters}
                  className="sv-action sv-action-outline"
                >
                  <X className="h-4 w-4" />
                  Limpar
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <div className="sv-master-metrics grid gap-3 sm:gap-5 md:grid-cols-2 xl:grid-cols-4">
        <MasterMetricCard
          title="Receita recorrente mensal"
          value={formatCurrency(metrics.monthlyRecurringRevenue)}
          description={`${metrics.activeSubscriptions} ${metrics.activeSubscriptions === 1 ? "assinatura ativa" : "assinaturas ativas"}`}
          icon={<DollarSign size={24} />}
        />

        <MasterMetricCard
          title="Recebido"
          value={formatCurrency(metrics.received)}
          description={selectedPeriodLabel}
          icon={<CheckCircle size={24} />}
        />

        <MasterMetricCard
          title="Pendente"
          value={formatCurrency(metrics.pending)}
          description={selectedPeriodLabel}
          icon={<Wallet size={24} />}
        />

        <MasterMetricCard
          title="Atrasado"
          value={formatCurrency(metrics.overdue)}
          description={selectedPeriodLabel}
          icon={<XCircle size={24} />}
        />
      </div>

      <div className="mt-6 grid items-start gap-6 2xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="sv-surface">
          <div className="border-b border-border p-4 sm:p-6">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div>
                {activeTab === "PAYMENTS" ? (
                  <>
                    <h2 className="sv-section-title">Cobranças</h2>

                    <p className="text-sm text-muted-foreground">
                      Faturas do período: {selectedPeriodLabel}.
                    </p>
                  </>
                ) : (
                  <>
                    <h2 className="sv-section-title">
                      Histórico de lembretes
                    </h2>

                    <p className="text-sm text-muted-foreground">
                      Lembretes enviados por e-mail ou WhatsApp.
                    </p>
                  </>
                )}
              </div>

              <div className="text-sm text-muted-foreground">
                {activeTab === "PAYMENTS" ? (
                  <>
                    Mostrando {filteredPayments.length} de{" "}
                    {periodPayments.length} {periodPayments.length === 1 ? "fatura" : "faturas"} do período. Total geral:{" "}
                    {payments.length}.
                  </>
                ) : (
                  <>
                    Mostrando {filteredReminders.length} de{" "}
                    {reminders.length} {reminders.length === 1 ? "lembrete" : "lembretes"}.
                  </>
                )}
              </div>
            </div>
          </div>

          {activeTab === "PAYMENTS" ? (
            <div className="sv-master-table-scroll" role="region" aria-label="Cobranças" tabIndex={0}>
              <table role="table" className="sv-records w-full text-left text-sm" data-columns="9">
                <thead role="rowgroup" className="border-b border-border bg-muted/40">
                  <tr role="row">
                    <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Cliente/Dono</th>
                    <th role="columnheader" scope="col" className="px-5 py-4 font-medium">E-mail</th>
                    <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Restaurantes</th>
                    <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Plano</th>
                    <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Valor</th>
                    <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Vencimento</th>
                    <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Gateway</th>
                    <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Status</th>
                    <th role="columnheader" scope="col" className="px-5 py-4 text-right font-medium">
                      Ações
                    </th>
                  </tr>
                </thead>

                <tbody role="rowgroup" className="divide-y divide-border">
                  {loading ? (
                    <tr role="row">
                      <td role="cell"
                        colSpan={9}
                        className="px-5 py-10 text-center text-muted-foreground"
                      >
                        <div className="flex items-center justify-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Carregando financeiro...
                        </div>
                      </td>
                    </tr>
                  ) : filteredPayments.length === 0 ? (
                    <tr role="row">
                      <td role="cell"
                        colSpan={9}
                        className="px-5 py-10 text-center text-muted-foreground"
                      >
                        Nenhuma fatura encontrada neste período/filtro.
                      </td>
                    </tr>
                  ) : (
                    filteredPayments.map((payment) => {
                      const status = getEffectiveStatus(payment);
                      const gatewayProvider =
                        getPaymentGatewayProvider(payment);
                      const isAsaasPayment = gatewayProvider === "ASAAS";
                      const invoiceUrl = getPaymentInvoiceUrl(payment);

                      const isPaid = payment.status === "PAID";
                      const isCanceled = payment.status === "CANCELED";
                      const isCurrentActionLoading =
                        actionLoading === payment.id;
                      const isCurrentAsaasChargeLoading =
                        asaasChargeLoading === payment.id;
                      const isCurrentDeletePaymentLoading =
                        deletePaymentLoading === payment.id;
                      const isAnyPaymentActionLoading =
                        isCurrentActionLoading ||
                        isCurrentAsaasChargeLoading ||
                        isCurrentDeletePaymentLoading;

                      return (
                        <tr role="row" key={payment.id} className="hover:bg-accent/50">
                          <td role="cell" data-label="Cliente/Dono" className="px-5 py-4 font-medium">
                            {payment.owner_name ?? "Cliente não informado"}
                          </td>

                          <td role="cell" data-label="E-mail" data-wide className="px-5 py-4 text-muted-foreground">
                            {payment.owner_email ?? "-"}
                          </td>

                          <td role="cell" data-label="Restaurantes" className="px-5 py-4 text-muted-foreground">
                            {payment.total_restaurants ?? 0}
                          </td>

                          <td role="cell" data-label="Plano" className="px-5 py-4 text-muted-foreground">
                            {payment.plan_name ?? "Serviu Completo"}
                          </td>

                          <td role="cell" data-label="Valor" className="px-5 py-4 text-muted-foreground">
                            {formatCurrency(payment.amount)}
                          </td>

                          <td role="cell" data-label="Vencimento" className="px-5 py-4 text-muted-foreground">
                            {formatDate(payment.due_date)}
                          </td>

                          <td role="cell" data-label="Gateway" className="px-5 py-4">
                            <div className="flex flex-col gap-1">
                              <span
                                className={`w-fit rounded-full px-3 py-1 text-xs font-medium ${gatewayStyles[gatewayProvider]}`}
                              >
                                {gatewayLabels[gatewayProvider]}
                              </span>

                              {payment.gateway_status && (
                                <span className="text-xs text-muted-foreground">
                                  {payment.gateway_status}
                                </span>
                              )}
                            </div>
                          </td>

                          <td role="cell" data-label="Status" className="px-5 py-4">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyles[status]}`}
                            >
                              {statusLabels[status]}
                            </span>
                          </td>

                          <td role="cell" data-label="Ações" data-actions className="px-5 py-4">
                            <div className="flex flex-wrap justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => handleViewPayment(payment)}
                                className="sv-master-icon-action"
                                aria-label="Ver detalhes" title="Ver detalhes"
                              >
                                <Eye size={16} />
                              </button>

                              {invoiceUrl && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenInvoice(payment)}
                                  className="sv-master-icon-action"
                                  aria-label="Abrir fatura Asaas" title="Abrir fatura Asaas"
                                >
                                  <ExternalLink size={16} />
                                </button>
                              )}

                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="sv-master-table-scroll" role="region" aria-label="Histórico de lembretes" tabIndex={0}>
              <table role="table" className="sv-records w-full text-left text-sm" data-columns="10">
                <thead role="rowgroup" className="border-b border-border bg-muted/40">
                  <tr role="row">
                    <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Cliente</th>
                    <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Destinatário</th>
                    <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Canal</th>
                    <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Tipo</th>
                    <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Status</th>
                    <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Fatura</th>
                    <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Vencimento</th>
                    <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Enviado em</th>
                    <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Erro</th>
                    <th role="columnheader" scope="col" className="px-5 py-4 text-right font-medium">
                      Ações
                    </th>
                  </tr>
                </thead>

                <tbody role="rowgroup" className="divide-y divide-border">
                  {loading ? (
                    <tr role="row">
                      <td role="cell"
                        colSpan={10}
                        className="px-5 py-10 text-center text-muted-foreground"
                      >
                        <div className="flex items-center justify-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Carregando lembretes...
                        </div>
                      </td>
                    </tr>
                  ) : filteredReminders.length === 0 ? (
                    <tr role="row">
                      <td role="cell"
                        colSpan={10}
                        className="px-5 py-10 text-center text-muted-foreground"
                      >
                        Nenhum lembrete encontrado.
                      </td>
                    </tr>
                  ) : (
                    filteredReminders.map((reminder) => {
                      const invoiceUrl = getReminderInvoiceUrl(reminder);

                      return (
                        <tr role="row"
                          key={reminder.id}
                          className="hover:bg-accent/50"
                        >
                          <td role="cell" data-label="Cliente" className="px-5 py-4">
                            <div className="font-medium">
                              {reminder.owner_name ??
                                "Cliente não informado"}
                            </div>

                            <div className="text-xs text-muted-foreground">
                              {reminder.owner_email ?? "-"}
                            </div>
                          </td>

                          <td role="cell" data-label="Destinatário" data-wide className="px-5 py-4 text-muted-foreground">
                            {reminder.recipient ?? "-"}
                          </td>

                          <td role="cell" data-label="Canal" className="px-5 py-4">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-medium ${reminderChannelStyles[reminder.channel]}`}
                            >
                              {reminderChannelLabels[reminder.channel]}
                            </span>
                          </td>

                          <td role="cell" data-label="Tipo" className="px-5 py-4 text-muted-foreground">
                            {reminderTypeLabels[reminder.reminder_type]}
                          </td>

                          <td role="cell" data-label="Status" className="px-5 py-4">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-medium ${reminderStatusStyles[reminder.status]}`}
                            >
                              {reminderStatusLabels[reminder.status]}
                            </span>
                          </td>

                          <td role="cell" data-label="Fatura" className="px-5 py-4 text-muted-foreground">
                            {typeof reminder.amount === "number"
                              ? formatCurrency(reminder.amount)
                              : "-"}
                          </td>

                          <td role="cell" data-label="Vencimento" className="px-5 py-4 text-muted-foreground">
                            {reminder.due_date
                              ? formatDate(reminder.due_date)
                              : "-"}
                          </td>

                          <td role="cell" data-label="Enviado em" className="px-5 py-4 text-muted-foreground">
                            {formatDateTime(reminder.sent_at)}
                          </td>

                          <td role="cell" data-label="Erro" data-wide className="max-w-56 truncate px-5 py-4 text-muted-foreground">
                            {reminder.error_message ?? "-"}
                          </td>

                          <td role="cell" data-label="Ações" data-actions className="px-5 py-4">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => handleViewReminder(reminder)}
                                className="sv-master-icon-action"
                                aria-label="Ver detalhes" title="Ver detalhes"
                              >
                                <Eye size={16} />
                              </button>

                              {invoiceUrl && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleOpenReminderInvoice(reminder)
                                  }
                                  className="sv-master-icon-action"
                                  aria-label="Abrir fatura" title="Abrir fatura"
                                >
                                  <ExternalLink size={16} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="sv-surface sv-card">
          <h2 className="sv-section-title mb-5">Resumo</h2>

          <div className="mb-4 rounded-lg border border-border bg-muted/30 p-3">
            <p className="text-xs text-muted-foreground">
              Período selecionado
            </p>

            <p className="text-sm font-semibold">{selectedPeriodLabel}</p>
          </div>

          <div className="space-y-4">
            <div className="rounded-lg border border-border p-4">
              <p className="text-sm text-muted-foreground">Previsto</p>

              <p className="mt-1 sv-metric">
                {formatCurrency(metrics.expectedRevenue)}
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                {metrics.validPaymentsCount} {metrics.validPaymentsCount === 1 ? "fatura válida" : "faturas válidas"}
              </p>
            </div>

            <div className="rounded-lg border border-border p-4">
              <p className="text-sm text-muted-foreground">Recebido</p>

              <p className="mt-1 sv-metric text-primary">
                {formatCurrency(metrics.received)}
              </p>
            </div>

            <div className="rounded-lg border border-border p-4">
              <p className="text-sm text-muted-foreground">Pendente</p>

              <p className="mt-1 sv-metric sv-master-status-warning">
                {formatCurrency(metrics.pending)}
              </p>
            </div>

            <div className="rounded-lg border border-border p-4">
              <p className="text-sm text-muted-foreground">Atrasado</p>

              <p className="mt-1 sv-metric text-sv-danger-text">
                {formatCurrency(metrics.overdue)}
              </p>
            </div>

            <div className="rounded-lg border border-border p-4">
              <p className="text-sm text-muted-foreground">
                Assinaturas ativas
              </p>

              <p className="mt-1 sv-metric">
                {metrics.activeSubscriptions}
              </p>
            </div>

            <div className="rounded-lg border border-border p-4">
              <p className="text-sm text-muted-foreground">
                Lembretes enviados
              </p>

              <p className="mt-1 sv-metric">
                {reminderMetrics.sent}
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                {reminderMetrics.total} {reminderMetrics.total === 1 ? "registro" : "registros"} no histórico
              </p>
            </div>

            <div className="rounded-lg border border-border p-4">
              <p className="text-sm text-muted-foreground">
                Falhas em lembretes
              </p>

              <p className="mt-1 sv-metric text-sv-danger-text">
                {reminderMetrics.failed}
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                E-mail: {reminderMetrics.email} · WhatsApp:{" "}
                {reminderMetrics.whatsapp}
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
