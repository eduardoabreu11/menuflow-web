"use client";

import { MasterDialog } from "../../_components/MasterDialog";

import { useFeedback } from "@/context/FeedbackContext";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import {
  Ban,
  Calendar,
  CheckCircle,
  CreditCard,
  ExternalLink,
  MapPin,
  Pencil,
  Phone,
  Store,
  Tag,
  User,
  Users,
} from "lucide-react";

import { MasterConfirmation } from "../../_components/MasterConfirmation";

import {
  Dialog,
  DialogBody,

  DialogFooter,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  activateRestaurant,
  blockRestaurant,
  getRestaurantById,
  updateRestaurant,
  type Restaurant,
} from "@/services/restaurantService";

import { getCategories, type Category } from "@/services/categoryService";
import { getProducts, type Product } from "@/services/productService";
import { getBanners, type Banner } from "@/services/bannerService";
import { getUserById, type User as OwnerUser } from "@/services/userService";

const statusLabels = {
  ACTIVE: "Ativo",
  BLOCKED: "Bloqueado",
  INACTIVE: "Inativo",
};

const statusTextStyles = {
  ACTIVE: "text-primary",
  BLOCKED: "text-sv-danger-text",
  INACTIVE: "text-zinc-600",
};

const userStatusStyles = {
  true: "sv-master-tone-ok",
  false: "sv-master-tone-danger",
};

export default function RestaurantDetailsPage() {
  const feedback = useFeedback();
  const router = useRouter();
  const params = useParams<{ id: string }>();

  const restaurantId = params.id;

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [ownerUser, setOwnerUser] = useState<OwnerUser | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editLoading, setEditLoading] = useState(false);

  const [editName, setEditName] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editLogoUrl, setEditLogoUrl] = useState("");
  const [editWhatsapp, setEditWhatsapp] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editOpeningHours, setEditOpeningHours] = useState("");

  const [blockDialogOpen, setBlockDialogOpen] = useState(false);
  const [activateDialogOpen, setActivateDialogOpen] = useState(false);

  async function loadRestaurantDetails() {
    try {
      setLoading(true);

      const restaurantData = await getRestaurantById(restaurantId);

      const [categoriesData, productsData, bannersData, ownerData] =
        await Promise.all([
          getCategories(restaurantId),
          getProducts(restaurantId),
          getBanners(restaurantId),
          getUserById(restaurantData.owner_user_id),
        ]);

      setRestaurant(restaurantData);
      setCategories(categoriesData);
      setProducts(productsData);
      setBanners(bannersData);
      setOwnerUser(ownerData);
    } catch (error) {
      console.error(error);

      feedback.reportError(error, "carregar os detalhes do restaurante");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!restaurantId) return;

    queueMicrotask(() => {
      void loadRestaurantDetails();
    });
  }, [restaurantId]);

  const publicUrl = useMemo(() => {
    if (!restaurant) return "";

    if (typeof window === "undefined") {
      return `/cardapio/${restaurant.id}/${restaurant.slug}`;
    }

    return `${window.location.origin}/cardapio/${restaurant.id}/${restaurant.slug}`;
  }, [restaurant]);

  const activeProductsCount = useMemo(() => {
    return products.filter((product) => product.is_active).length;
  }, [products]);

  const activeBannersCount = useMemo(() => {
    return banners.filter((banner) => banner.is_active).length;
  }, [banners]);

  function formatDate(value?: string) {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "-";
    }

    return new Intl.DateTimeFormat("pt-BR", {
      timeZone: "America/Sao_Paulo",
    }).format(date);
  }

  function generateSlug(value: string) {
    return value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
  }

  function handleViewOwner() {
    if (!restaurant) return;

    router.push(`/master/usuarios/${restaurant.owner_user_id}`);
  }

  function handleOpenEditDialog() {
    if (!restaurant) return;

    setEditName(restaurant.name);
    setEditSlug(restaurant.slug);
    setEditDescription(restaurant.description ?? "");
    setEditLogoUrl(restaurant.logo_url ?? "");
    setEditWhatsapp(restaurant.whatsapp ?? "");
    setEditPhone(restaurant.phone ?? "");
    setEditAddress(restaurant.address ?? "");
    setEditOpeningHours(restaurant.opening_hours ?? "");

    setEditDialogOpen(true);
  }

  async function handleUpdateRestaurant() {
    if (!restaurant) return;

    if (!editName.trim()) {
      feedback.warning("Confira os dados", "Informe o nome do restaurante.");
      return;
    }

    if (!editSlug.trim()) {
      feedback.warning("Confira os dados", "Informe o nome do link do cardápio.");
      return;
    }

    try {
      setEditLoading(true);

      await updateRestaurant(restaurant.id, {
        name: editName.trim(),
        slug: editSlug.trim(),
        description: editDescription.trim() || null,
        logo_url: editLogoUrl.trim() || null,
        whatsapp: editWhatsapp.trim() || null,
        phone: editPhone.trim() || null,
        address: editAddress.trim() || null,
        opening_hours: editOpeningHours.trim() || null,
      });

      await loadRestaurantDetails();

      setEditDialogOpen(false);
    } catch (error) {
      console.error(error);

      feedback.reportError(error, "atualizar o restaurante");
    } finally {
      setEditLoading(false);
    }
  }

  async function handleBlockRestaurant() {
    if (!restaurant) return;

    try {
      setActionLoading(true);

      await blockRestaurant(restaurant.id);
      await loadRestaurantDetails();

      setBlockDialogOpen(false);
    } catch (error) {
      console.error(error);

      feedback.reportError(error, "bloquear o restaurante");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleActivateRestaurant() {
    if (!restaurant) return;

    try {
      setActionLoading(true);

      await activateRestaurant(restaurant.id);
      await loadRestaurantDetails();

      setActivateDialogOpen(false);
    } catch (error) {
      console.error(error);

      feedback.reportError(error, "ativar o restaurante");
    } finally {
      setActionLoading(false);
    }
  }

  if (loading) {
    return (
      <>


        <h1 className="sv-page-title">
          Restaurante
        </h1>

        <p className="mt-2 text-muted-foreground">
          Carregando detalhes do restaurante...
        </p>
      </>
    );
  }

  if (!restaurant) {
    return (
      <>


        <h1 className="sv-page-title">
          Restaurante não encontrado
        </h1>

        <p className="mt-2 text-muted-foreground">
          Não foi possível carregar este restaurante.
        </p>

        <button
          type="button"
          onClick={() => router.push("/master/restaurantes")}
          className="mt-6 sv-action"
        >
          Voltar para restaurantes
        </button>
      </>
    );
  }

  const isBlocked = restaurant.status === "BLOCKED";

  return (
    <>
      <div className="sv-page-header">
        <div>
          <button
            type="button"
            onClick={() => router.push("/master/restaurantes")}
            className="mb-3 text-sm font-medium text-primary hover:underline"
          >
            ← Voltar para restaurantes
          </button>

          <h1 className="sv-page-title">
            {restaurant.name}
          </h1>

          <p className="sv-page-description">
            Informações completas do restaurante.
          </p>
        </div>

        <div className="sv-page-actions">
          <a
            href={publicUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="sv-action sv-action-outline"
          >
            <ExternalLink size={17} />
            Ver cardápio
          </a>

          <button
            type="button"
            onClick={handleViewOwner}
            className="sv-action sv-action-outline"
          >
            <User size={17} />
            Ver dono
          </button>

          <button
            type="button"
            onClick={handleOpenEditDialog}
            className="sv-action sv-action-outline"
          >
            <Pencil size={17} />
            Editar
          </button>

          {isBlocked ? (
            <button
              type="button"
              onClick={() => setActivateDialogOpen(true)}
              className="sv-action sv-action-outline"
            >
              <CheckCircle size={17} />
              Ativar
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setBlockDialogOpen(true)}
              className="sv-action sv-action-outline sv-master-destructive"
            >
              <Ban size={17} />
              Bloquear
            </button>
          )}
        </div>
      </div>

      {isBlocked && (
        <div className="sv-notice-danger" role="status">
          Este restaurante está bloqueado. O dono pode visualizar, mas não
          pode gerenciar categorias, produtos, banners, dados do cardápio ou
          dashboard.
        </div>
      )}

      <div className="sv-master-metrics grid gap-3 sm:gap-5 md:grid-cols-2 xl:grid-cols-3">
        <div className="sv-surface sv-master-summary">
          <div className="sv-master-summary-icon">
            <Store size={20} />
          </div>

          <p className="text-sm text-muted-foreground">Status</p>

          <h3
            className={`mt-2 sv-section-title ${
              statusTextStyles[restaurant.status]
            }`}
          >
            {statusLabels[restaurant.status]}
          </h3>
        </div>

        <div className="sv-surface sv-master-summary">
          <div className="sv-master-summary-icon">
            <CreditCard size={20} />
          </div>

          <p className="text-sm text-muted-foreground">Plano</p>

          <h3 className="mt-2 sv-section-title">
            Completo
          </h3>
        </div>

        <div className="sv-surface sv-master-summary">
          <div className="sv-master-summary-icon">
            <Calendar size={20} />
          </div>

          <p className="text-sm text-muted-foreground">Cadastro</p>

          <h3 className="mt-2 sv-section-title">
            {formatDate(restaurant.created_at)}
          </h3>
        </div>
      </div>

      <div className="mt-8 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <div className="sv-surface sv-card">
            <h2 className="mb-5 sv-section-title">
              Dados do restaurante
            </h2>

            <div className="grid gap-5 md:grid-cols-2">
              <InfoItem label="Nome" value={restaurant.name} />
              <InfoItem label="Slug" value={restaurant.slug} />
              <InfoItem
                label="Descrição"
                value={restaurant.description || "Sem descrição"}
              />
              <InfoItem
                label="Dono"
                value={ownerUser?.name ?? "Dono não encontrado"}
              />
              <InfoItem
                label="E-mail do dono"
                value={ownerUser?.email ?? "-"}
              />
              <InfoItem label="Telefone" value={restaurant.phone || "-"} />
              <InfoItem
                label="Criado em"
                value={formatDate(restaurant.created_at)}
              />
            </div>
          </div>

          <div className="sv-surface sv-card">
            <h2 className="mb-5 sv-section-title">
              Informações do Cardápio
            </h2>

            <div className="grid gap-5 md:grid-cols-2">
              <InfoItem
                label="WhatsApp"
                value={restaurant.whatsapp || "-"}
              />
              <InfoItem
                label="Endereço"
                value={restaurant.address || "-"}
              />
              <InfoItem
                label="Horário de funcionamento"
                value={restaurant.opening_hours || "-"}
              />
              <InfoItem label="Categorias" value={categories.length} />
              <InfoItem label="Produtos" value={products.length} />
              <InfoItem label="Banners ativos" value={activeBannersCount} />
            </div>

            <div className="mt-5 rounded-lg border border-border bg-background p-4">
              <p className="text-sm text-muted-foreground">
                Link público do cardápio
              </p>

              <a
                href={publicUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex break-all text-sm font-medium text-primary hover:underline"
              >
                {publicUrl}
                <ExternalLink size={15} className="ml-2 shrink-0" />
              </a>
            </div>
          </div>

          <div className="sv-surface sv-card">
            <h2 className="mb-5 sv-section-title">
              Usuários vinculados
            </h2>

            <div className="sv-master-table-scroll rounded-lg border border-border" role="region" aria-label="Usuários vinculados ao restaurante" tabIndex={0}>
              <table role="table" className="sv-records w-full text-left text-sm" data-columns="5">
                <thead role="rowgroup" className="bg-muted/40 text-muted-foreground">
                  <tr role="row">
                    <th role="columnheader" scope="col" className="px-4 py-3 font-medium">Nome</th>
                    <th role="columnheader" scope="col" className="px-4 py-3 font-medium">E-mail</th>
                    <th role="columnheader" scope="col" className="px-4 py-3 font-medium">Função</th>
                    <th role="columnheader" scope="col" className="px-4 py-3 font-medium">Status</th>
                    <th role="columnheader" scope="col" className="px-4 py-3 text-right font-medium">
                      Ações
                    </th>
                  </tr>
                </thead>

                <tbody role="rowgroup">
                  <tr role="row">
                    <td role="cell" data-label="Nome" className="px-4 py-4 font-medium text-foreground">
                      {ownerUser?.name ?? "Dono não encontrado"}
                    </td>

                    <td role="cell" data-label="E-mail" data-wide className="px-4 py-4 text-muted-foreground">
                      {ownerUser?.email ?? "-"}
                    </td>

                    <td role="cell" data-label="Função" className="px-4 py-4 text-muted-foreground">
                      Dono
                    </td>

                    <td role="cell" data-label="Status" className="px-4 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          userStatusStyles[
                            String(
                              Boolean(ownerUser?.is_active),
                            ) as "true" | "false"
                          ]
                        }`}
                      >
                        {ownerUser?.is_active ? "Ativo" : "Inativo"}
                      </span>
                    </td>

                    <td role="cell" data-label="Ações" data-actions className="px-4 py-4 text-right">
                      <button
                        type="button"
                        onClick={handleViewOwner}
                        className="sv-action sv-action-outline"
                      >
                        Ver dono
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <p className="mt-3 text-xs text-muted-foreground">
              Por enquanto existe apenas o usuário dono vinculado.
            </p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="sv-surface sv-card">
            <h2 className="mb-5 sv-section-title">
              Assinatura
            </h2>

            <div className="space-y-4">
              <InfoItem label="Status" value="Em breve" />
              <InfoItem label="Valor" value="Em breve" />
              <InfoItem label="Próxima cobrança" value="Em breve" />
            </div>

            <p className="mt-4 text-xs text-muted-foreground">
              Assinaturas e pagamentos serão ligados depois quando o módulo
              financeiro estiver pronto.
            </p>
          </div>

          <div className="sv-surface sv-card">
            <h2 className="mb-5 sv-section-title">
              Resumo do Cardápio
            </h2>

            <div className="space-y-4">
              <SummaryItem label="Categorias" value={categories.length} />
              <SummaryItem label="Produtos" value={products.length} />
              <SummaryItem
                label="Produtos ativos"
                value={activeProductsCount}
              />
              <SummaryItem label="Banners" value={banners.length} />
            </div>
          </div>

          <div className="sv-surface sv-card">
            <h2 className="mb-5 sv-section-title">
              Contato
            </h2>

            <div className="space-y-4">
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <User size={17} className="text-primary" />
                Dono: {ownerUser?.name ?? "Dono não encontrado"}
              </div>

              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <Phone size={17} className="text-primary" />
                {restaurant.phone || restaurant.whatsapp || "-"}
              </div>

              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <MapPin size={17} className="text-primary" />
                {restaurant.address || "-"}
              </div>

              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <Users size={17} className="text-primary" />1 usuário dono
              </div>

              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <Tag size={17} className="text-primary" />
                {categories.length} categorias
              </div>
            </div>
          </div>
        </div>
      </div>

      <Dialog open={editDialogOpen} onOpenChange={(next) => { if (!editLoading) setEditDialogOpen(next); }}>
        <MasterDialog
          title="Editar restaurante"
          description="Atualize os dados do restaurante e o endereço do cardápio."
          busy={editLoading}
        >
          <DialogBody className="space-y-5">
            <div>
              <Label htmlFor="master-restaurantes-1">Nome</Label>

              <Input id="master-restaurantes-1"
                value={editName}
                onChange={(event) => setEditName(event.target.value)}
                placeholder="Nome do restaurante"
                className="mt-2"
              />
            </div>

            <div>
              <Label htmlFor="master-restaurantes-2">Nome do link</Label>

              <Input id="master-restaurantes-2"
                value={editSlug}
                onChange={(event) =>
                  setEditSlug(generateSlug(event.target.value))
                }
                placeholder="slug-do-restaurante"
                className="mt-2"
              />

              <p className="mt-2 text-xs text-muted-foreground">
                Alterar o slug também altera o link público do cardápio.
              </p>
            </div>

            <div>
              <Label htmlFor="master-restaurantes-3">Descrição</Label>

              <textarea id="master-restaurantes-3"
                value={editDescription}
                onChange={(event) => setEditDescription(event.target.value)}
                placeholder="Descrição do restaurante"
                className="mt-2 w-full"
              />
            </div>

            <div>
              <Label htmlFor="master-restaurantes-4">URL do logo</Label>

              <Input id="master-restaurantes-4"
                value={editLogoUrl}
                onChange={(event) => setEditLogoUrl(event.target.value)}
                placeholder="https://..."
                className="mt-2"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="master-restaurantes-5">WhatsApp</Label>

                <Input id="master-restaurantes-5"
                  value={editWhatsapp}
                  onChange={(event) => setEditWhatsapp(event.target.value)}
                  placeholder="(98) 99999-9999"
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="master-restaurantes-6">Telefone</Label>

                <Input id="master-restaurantes-6"
                  value={editPhone}
                  onChange={(event) => setEditPhone(event.target.value)}
                  placeholder="(98) 3333-3333"
                  className="mt-2"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="master-restaurantes-7">Endereço</Label>

              <Input id="master-restaurantes-7"
                value={editAddress}
                onChange={(event) => setEditAddress(event.target.value)}
                placeholder="Endereço do restaurante"
                className="mt-2"
              />
            </div>

            <div>
              <Label htmlFor="master-restaurantes-8">Horário de funcionamento</Label>

              <Input id="master-restaurantes-8"
                value={editOpeningHours}
                onChange={(event) => setEditOpeningHours(event.target.value)}
                placeholder="Seg a Dom, 18h às 23h"
                className="mt-2"
              />
            </div>

            <p className="text-xs text-muted-foreground">
              O dono atual não é alterado por este formulário.
            </p>
          </DialogBody>

          <DialogFooter>
            <Button
              variant="outline"
              disabled={editLoading}
              onClick={() => setEditDialogOpen(false)}
            >
              Cancelar
            </Button>

            <Button disabled={editLoading} onClick={handleUpdateRestaurant}>
              {editLoading ? "Salvando..." : "Salvar alterações"}
            </Button>
          </DialogFooter>
        </MasterDialog>
      </Dialog>

      <MasterConfirmation
        action="blockRestaurant"
        target={restaurant.name}
        open={blockDialogOpen}
        onOpenChange={setBlockDialogOpen}
        loading={actionLoading}
        onConfirm={handleBlockRestaurant}
      />

      <MasterConfirmation
        action="activateRestaurant"
        target={restaurant.name}
        open={activateDialogOpen}
        onOpenChange={setActivateDialogOpen}
        loading={actionLoading}
        onConfirm={handleActivateRestaurant}
      />
    </>
  );
}

function InfoItem({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div>
      <p className="text-sm text-muted-foreground">{label}</p>

      <p className="mt-1 font-medium text-foreground">{value}</p>
    </div>
  );
}

function SummaryItem({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-border bg-background p-4">
      <span className="text-sm text-muted-foreground">{label}</span>

      <span className="font-semibold text-foreground">{value}</span>
    </div>
  );
}
