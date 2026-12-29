"use client";

import { MasterDialog } from "../../_components/MasterDialog";

import { useFeedback } from "@/context/FeedbackContext";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import {
  Calendar,
  Eye,
  Lock,
  Mail,
  Pencil,
  Shield,
  Store,
  Trash2,
  Unlock,
  UserRound,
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
  activateUser,
  deleteUser,
  disableUser,
  getUserById,
  updateUser,
  type User,
  type UserRole,
} from "@/services/userService";

import { getRestaurants, type Restaurant } from "@/services/restaurantService";

type EditableUserRole = "MASTER" | "RESTAURANT_OWNER";

function getRoleLabel(role: UserRole) {
  if (role === "MASTER") return "Master";
  if (role === "RESTAURANT_OWNER") return "Dono do restaurante";

  return "Outro";
}

function getRoleStyle(role: UserRole) {
  if (role === "MASTER") return "text-purple-600";
  if (role === "RESTAURANT_OWNER") return "text-primary";

  return "text-zinc-600";
}

export default function MasterUserDetailsPage() {
  const feedback = useFeedback();
  const router = useRouter();
  const params = useParams<{ id: string }>();

  const userId = params.id;

  const [user, setUser] = useState<User | null>(null);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editLoading, setEditLoading] = useState(false);

  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editRole, setEditRole] =
    useState<EditableUserRole>("RESTAURANT_OWNER");

  const [activateDialogOpen, setActivateDialogOpen] = useState(false);
  const [disableDialogOpen, setDisableDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  async function loadUserDetails() {
    try {
      setLoading(true);

      const [userData, restaurantsData] = await Promise.all([
        getUserById(userId),
        getRestaurants(),
      ]);

      setUser(userData);
      setRestaurants(restaurantsData);
    } catch (error) {
      console.error(error);

      feedback.reportError(error, "carregar o usuário");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!userId) return;

    queueMicrotask(() => {
      void loadUserDetails();
    });
  }, [userId]);

  const userRestaurants = useMemo(() => {
    if (!user) return [];

    return restaurants.filter(
      (restaurant) => restaurant.owner_user_id === user.id,
    );
  }, [restaurants, user]);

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

  function handleOpenEditDialog() {
    if (!user) return;

    setEditName(user.name);
    setEditEmail(user.email);
    setEditRole(user.role === "MASTER" ? "MASTER" : "RESTAURANT_OWNER");
    setEditDialogOpen(true);
  }

  async function handleUpdateUser() {
    if (!user) return;

    if (!editName.trim()) {
      feedback.warning("Confira os dados", "Informe o nome do usuário.");
      return;
    }

    if (!editEmail.trim()) {
      feedback.warning("Confira os dados", "Informe o e-mail do usuário.");
      return;
    }

    try {
      setEditLoading(true);

      await updateUser(user.id, {
        name: editName.trim(),
        email: editEmail.trim(),
        role: editRole,
      });

      await loadUserDetails();

      setEditDialogOpen(false);
    } catch (error) {
      console.error(error);

      feedback.reportError(error, "atualizar o usuário");
    } finally {
      setEditLoading(false);
    }
  }

  async function handleActivateUser() {
    if (!user) return;

    try {
      setActionLoading(true);

      await activateUser(user.id);
      await loadUserDetails();

      setActivateDialogOpen(false);
    } catch (error) {
      console.error(error);

      feedback.reportError(error, "ativar o usuário");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDisableUser() {
    if (!user) return;

    try {
      setActionLoading(true);

      await disableUser(user.id);
      await loadUserDetails();

      setDisableDialogOpen(false);
    } catch (error) {
      console.error(error);

      feedback.reportError(error, "desativar o usuário");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDeleteUser() {
    if (!user) return;

    try {
      setActionLoading(true);

      await deleteUser(user.id);

      setDeleteDialogOpen(false);

      router.push("/master/usuarios");
    } catch (error) {
      console.error(error);

      feedback.reportError(error, "excluir o usuário");
    } finally {
      setActionLoading(false);
    }
  }

  if (loading) {
    return (
      <>


        <h1 className="sv-page-title">Usuário</h1>

        <p className="mt-2 text-muted-foreground">
          Carregando detalhes do usuário...
        </p>
      </>
    );
  }

  if (!user) {
    return (
      <>


        <h1 className="sv-page-title">
          Usuário não encontrado
        </h1>

        <p className="mt-2 text-muted-foreground">
          Não foi possível carregar este usuário.
        </p>

        <button
          type="button"
          onClick={() => router.push("/master/usuarios")}
          className="mt-6 sv-action"
        >
          Voltar para usuários
        </button>
      </>
    );
  }

  return (
    <>
      <div className="sv-page-header">
        <div>
          <button
            type="button"
            onClick={() => router.push("/master/usuarios")}
            className="mb-3 text-sm font-medium text-primary hover:underline"
          >
            ← Voltar para usuários
          </button>

          <h1 className="sv-page-title">
            {user.name}
          </h1>

          <p className="sv-page-description">
            Informações completas do usuário.
          </p>
        </div>

        <div className="sv-page-actions">
          <button
            type="button"
            onClick={handleOpenEditDialog}
            className="sv-action sv-action-outline"
          >
            <Pencil size={17} />
            Editar
          </button>

          {user.is_active ? (
            <button
              type="button"
              onClick={() => setDisableDialogOpen(true)}
              className="sv-action sv-action-outline sv-master-destructive"
            >
              <Lock size={17} />
              Desativar
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setActivateDialogOpen(true)}
              className="sv-action sv-action-outline"
            >
              <Unlock size={17} />
              Ativar
            </button>
          )}

          <button
            type="button"
            onClick={() => setDeleteDialogOpen(true)}
            className="sv-action sv-action-outline sv-master-destructive"
          >
            <Trash2 size={17} />
            Excluir
          </button>
        </div>
      </div>

      {!user.is_active && (
        <div className="sv-notice-danger" role="status">
          Este usuário está inativo e não pode acessar o sistema.
        </div>
      )}

      <div className="sv-master-metrics grid gap-3 sm:gap-5 md:grid-cols-2 xl:grid-cols-4">
        <div className="sv-surface sv-master-summary">
          <div className="sv-master-summary-icon">
            <UserRound size={20} />
          </div>

          <p className="text-sm text-muted-foreground">Status</p>

          <h3
            className={`mt-2 sv-section-title ${
              user.is_active ? "text-primary" : "text-sv-danger-text"
            }`}
          >
            {user.is_active ? "Ativo" : "Inativo"}
          </h3>
        </div>

        <div className="sv-surface sv-master-summary">
          <div className="sv-master-summary-icon">
            <Shield size={20} />
          </div>

          <p className="text-sm text-muted-foreground">Função</p>

          <h3 className={`mt-2 sv-section-title ${getRoleStyle(user.role)}`}>
            {getRoleLabel(user.role)}
          </h3>
        </div>

        <div className="sv-surface sv-master-summary">
          <div className="sv-master-summary-icon">
            <Store size={20} />
          </div>

          <p className="text-sm text-muted-foreground">Restaurantes</p>

          <h3 className="mt-2 sv-section-title">
            {userRestaurants.length}
          </h3>
        </div>

        <div className="sv-surface sv-master-summary">
          <div className="sv-master-summary-icon">
            <Calendar size={20} />
          </div>

          <p className="text-sm text-muted-foreground">Cadastro</p>

          <h3 className="mt-2 sv-section-title">
            {formatDate(user.created_at)}
          </h3>
        </div>
      </div>

      <div className="mt-8 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <div className="sv-surface sv-card">
            <h2 className="mb-5 sv-section-title">
              Dados do usuário
            </h2>

            <div className="grid gap-5 md:grid-cols-2">
              <InfoItem label="Nome" value={user.name} />
              <InfoItem label="E-mail" value={user.email} />
              <InfoItem label="Função" value={getRoleLabel(user.role)} />
              <InfoItem
                label="Status"
                value={user.is_active ? "Ativo" : "Inativo"}
              />
              <InfoItem
                label="Criado em"
                value={formatDate(user.created_at)}
              />
              <InfoItem
                label="Atualizado em"
                value={formatDate(user.updated_at)}
              />
            </div>
          </div>

          <div className="sv-surface sv-card">
            <h2 className="mb-5 sv-section-title">
              Restaurantes vinculados
            </h2>

            {userRestaurants.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border bg-background p-6 text-center">
                <Store className="mx-auto mb-2 text-muted-foreground" />

                <p className="text-sm text-muted-foreground">
                  Este usuário não possui restaurante vinculado.
                </p>
              </div>
            ) : (
              <div className="sv-master-table-scroll rounded-lg border border-border" role="region" aria-label="Restaurantes do usuário" tabIndex={0}>
                <table role="table" className="sv-records w-full text-left text-sm" data-columns="4">
                  <thead role="rowgroup" className="bg-muted/40 text-muted-foreground">
                    <tr role="row">
                      <th role="columnheader" scope="col" className="px-4 py-3 font-medium">
                        Restaurante
                      </th>
                      <th role="columnheader" scope="col" className="px-4 py-3 font-medium">Nome do link</th>
                      <th role="columnheader" scope="col" className="px-4 py-3 font-medium">Status</th>
                      <th role="columnheader" scope="col" className="px-4 py-3 text-right font-medium">
                        Ações
                      </th>
                    </tr>
                  </thead>

                  <tbody role="rowgroup" className="divide-y divide-border">
                    {userRestaurants.map((restaurant) => (
                      <tr role="row" key={restaurant.id}>
                        <td role="cell" data-label="Restaurante" className="px-4 py-4 font-medium text-foreground">
                          {restaurant.name}
                        </td>

                        <td role="cell" data-label="Nome do link" data-wide className="px-4 py-4 text-muted-foreground">
                          {restaurant.slug}
                        </td>

                        <td role="cell" data-label="Status" className="px-4 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-medium ${
                              restaurant.status === "ACTIVE"
                                ? "sv-master-tone-ok"
                                : restaurant.status === "BLOCKED"
                                  ? "sv-master-tone-danger"
                                  : "sv-master-tone-neutral"
                            }`}
                          >
                            {restaurant.status === "ACTIVE"
                              ? "Ativo"
                              : restaurant.status === "BLOCKED"
                                ? "Bloqueado"
                                : "Inativo"}
                          </span>
                        </td>

                        <td role="cell" data-label="Ações" data-actions className="px-4 py-4 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              router.push(
                                `/master/restaurantes/${restaurant.id}`,
                              )
                            }
                            className="sv-master-icon-action"
                            aria-label="Ver restaurante" title="Ver restaurante"
                          >
                            <Eye size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="sv-surface sv-card">
            <h2 className="mb-5 sv-section-title">
              Contato
            </h2>

            <div className="space-y-4">
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <UserRound size={17} className="text-primary" />
                {user.name}
              </div>

              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <Mail size={17} className="text-primary" />
                {user.email}
              </div>

              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <Shield size={17} className="text-primary" />
                {getRoleLabel(user.role)}
              </div>

              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <Store size={17} className="text-primary" />
                {userRestaurants.length} restaurante(s)
              </div>
            </div>
          </div>

          <div className="sv-surface sv-card">
            <h2 className="mb-5 sv-section-title">
              Observações
            </h2>

            <p className="text-sm text-muted-foreground">
              Usuários do tipo dono podem ter restaurantes vinculados.
              Usuários Master administram a plataforma.
            </p>
          </div>
        </div>
      </div>

      <Dialog open={editDialogOpen} onOpenChange={(next) => { if (!editLoading) setEditDialogOpen(next); }}>
        <MasterDialog
          title="Editar usuário"
          description="Atualize os dados de cadastro do usuário."
          busy={editLoading}
        >
          <DialogBody className="space-y-5">
            <div>
              <Label htmlFor="master-usuarios-1">Nome</Label>

              <Input id="master-usuarios-1"
                value={editName}
                onChange={(event) => setEditName(event.target.value)}
                placeholder="Nome do usuário"
                className="mt-2"
              />
            </div>

            <div>
              <Label htmlFor="master-usuarios-2">E-mail</Label>

              <Input id="master-usuarios-2"
                value={editEmail}
                onChange={(event) => setEditEmail(event.target.value)}
                placeholder="email@exemplo.com"
                className="mt-2"
              />
            </div>

            <div>
              <Label htmlFor="master-usuarios-3">Função</Label>

              <select id="master-usuarios-3"
                value={editRole}
                onChange={(event) =>
                  setEditRole(event.target.value as EditableUserRole)
                }
                className="mt-2 w-full"
              >
                <option value="RESTAURANT_OWNER">Dono do restaurante</option>
                <option value="MASTER">Master</option>
              </select>
            </div>
          </DialogBody>

          <DialogFooter>
            <Button
              variant="outline"
              disabled={editLoading}
              onClick={() => setEditDialogOpen(false)}
            >
              Cancelar
            </Button>

            <Button disabled={editLoading} onClick={handleUpdateUser}>
              {editLoading ? "Salvando..." : "Salvar alterações"}
            </Button>
          </DialogFooter>
        </MasterDialog>
      </Dialog>

      <MasterConfirmation
        action="activateUser"
        target={user.name}
        open={activateDialogOpen}
        onOpenChange={setActivateDialogOpen}
        loading={actionLoading}
        onConfirm={handleActivateUser}
      />

      <MasterConfirmation
        action="disableUser"
        target={user.name}
        open={disableDialogOpen}
        onOpenChange={setDisableDialogOpen}
        loading={actionLoading}
        onConfirm={handleDisableUser}
      />

      <MasterConfirmation
        action="deleteUser"
        target={user.name}
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        loading={actionLoading}
        onConfirm={handleDeleteUser}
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
