"use client";

import { MasterSearch } from "../_components/MasterSearch";

import { MasterDialog } from "../_components/MasterDialog";

import { useFeedback } from "@/context/FeedbackContext";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  Eye,
  Lock,
  Pencil,
  Plus,
  Store,
  Trash2,
  Unlock,
  UserRound,
} from "lucide-react";

import { MasterConfirmation } from "../_components/MasterConfirmation";

import {
  Dialog,
  DialogBody,

  DialogFooter,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import PageHeader from "@/components/PageHeader";

import {
  activateRestaurant,
  blockRestaurant,
  createRestaurant,
  deleteRestaurant,
  getRestaurants,
  updateRestaurant,
  type Restaurant,
} from "@/services/restaurantService";

import { getUsers, type User } from "@/services/userService";

type StatusFilter = "ALL" | "ACTIVE" | "BLOCKED" | "INACTIVE";

const statusStyles = {
  ACTIVE: "sv-master-tone-ok",
  BLOCKED: "sv-master-tone-danger",
  INACTIVE: "sv-master-tone-neutral",
};

const statusLabels = {
  ACTIVE: "Ativo",
  BLOCKED: "Bloqueado",
  INACTIVE: "Inativo",
};

export default function MasterRestaurantsPage() {
  const feedback = useFeedback();
  const router = useRouter();

  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  const [selectedRestaurant, setSelectedRestaurant] =
    useState<Restaurant | null>(null);

  const [editingRestaurant, setEditingRestaurant] = useState<Restaurant | null>(
    null,
  );

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  const [blockDialogOpen, setBlockDialogOpen] = useState(false);
  const [activateDialogOpen, setActivateDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const [actionLoading, setActionLoading] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [editLoading, setEditLoading] = useState(false);

  const [createOwnerId, setCreateOwnerId] = useState("");
  const [createName, setCreateName] = useState("");
  const [createSlug, setCreateSlug] = useState("");
  const [createDescription, setCreateDescription] = useState("");

  const [editName, setEditName] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [editDescription, setEditDescription] = useState("");

  const ownerUsers = useMemo(() => {
    return users.filter((user) => user.role === "RESTAURANT_OWNER");
  }, [users]);

  async function loadRestaurants() {
    try {
      setLoading(true);

      const [restaurantsData, usersData] = await Promise.all([
        getRestaurants(),
        getUsers(),
      ]);

      setRestaurants(restaurantsData);
      setUsers(usersData);
    } catch (error) {
      console.error(error);

      feedback.reportError(error, "carregar os restaurantes");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    queueMicrotask(() => {
      void loadRestaurants();
    });
  }, []);

  function getOwnerById(ownerUserId: string) {
    return users.find((user) => user.id === ownerUserId) ?? null;
  }

  function getOwnerName(ownerUserId: string) {
    const owner = getOwnerById(ownerUserId);

    return owner?.name ?? "Dono não encontrado";
  }

  const filteredRestaurants = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return restaurants.filter((restaurant) => {
      const ownerName = getOwnerName(restaurant.owner_user_id).toLowerCase();

      const matchesSearch =
        restaurant.name.toLowerCase().includes(normalizedSearch) ||
        restaurant.slug.toLowerCase().includes(normalizedSearch) ||
        ownerName.includes(normalizedSearch);

      const matchesStatus =
        statusFilter === "ALL" || restaurant.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [restaurants, users, search, statusFilter]);

  function formatDate(value: string) {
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

  function resetCreateForm() {
    setCreateOwnerId(ownerUsers[0]?.id ?? "");
    setCreateName("");
    setCreateSlug("");
    setCreateDescription("");
  }

  function handleOpenCreateDialog() {
    resetCreateForm();
    setCreateDialogOpen(true);
  }

  function handleOpenEditDialog(restaurant: Restaurant) {
    setEditingRestaurant(restaurant);
    setEditName(restaurant.name);
    setEditSlug(restaurant.slug);
    setEditDescription(restaurant.description ?? "");
    setEditDialogOpen(true);
  }

  function handleViewRestaurant(restaurant: Restaurant) {
    router.push(`/master/restaurantes/${restaurant.id}`);
  }

  function handleViewOwner(ownerUserId: string) {
    router.push(`/master/usuarios/${ownerUserId}`);
  }

  function handleOpenBlockDialog(restaurant: Restaurant) {
    setSelectedRestaurant(restaurant);
    setBlockDialogOpen(true);
  }

  function handleOpenActivateDialog(restaurant: Restaurant) {
    setSelectedRestaurant(restaurant);
    setActivateDialogOpen(true);
  }

  function handleOpenDeleteDialog(restaurant: Restaurant) {
    setSelectedRestaurant(restaurant);
    setDeleteDialogOpen(true);
  }

  async function handleCreateRestaurant() {
    if (!createOwnerId) {
      feedback.warning("Confira os dados", "Selecione o responsável pelo restaurante.");
      return;
    }

    if (!createName.trim()) {
      feedback.warning("Confira os dados", "Informe o nome do restaurante.");
      return;
    }

    if (!createSlug.trim()) {
      feedback.warning("Confira os dados", "Informe o nome do link do cardápio.");
      return;
    }

    try {
      setCreateLoading(true);

      await createRestaurant({
        owner_user_id: createOwnerId,
        name: createName.trim(),
        slug: createSlug.trim(),
        description: createDescription.trim() || undefined,
      });

      await loadRestaurants();

      resetCreateForm();
      setCreateDialogOpen(false);
    } catch (error) {
      console.error(error);

      feedback.reportError(error, "criar o restaurante");
    } finally {
      setCreateLoading(false);
    }
  }

  async function handleUpdateRestaurant() {
    if (!editingRestaurant) return;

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

      await updateRestaurant(editingRestaurant.id, {
        name: editName.trim(),
        slug: editSlug.trim(),
        description: editDescription.trim() || undefined,
      });

      await loadRestaurants();

      setEditDialogOpen(false);
      setEditingRestaurant(null);
    } catch (error) {
      console.error(error);

      feedback.reportError(error, "atualizar o restaurante");
    } finally {
      setEditLoading(false);
    }
  }

  async function handleBlockRestaurant() {
    if (!selectedRestaurant) return;

    try {
      setActionLoading(true);

      await blockRestaurant(selectedRestaurant.id);
      await loadRestaurants();

      setBlockDialogOpen(false);
      setSelectedRestaurant(null);
    } catch (error) {
      console.error(error);

      feedback.reportError(error, "bloquear o restaurante");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleActivateRestaurant() {
    if (!selectedRestaurant) return;

    try {
      setActionLoading(true);

      await activateRestaurant(selectedRestaurant.id);
      await loadRestaurants();

      setActivateDialogOpen(false);
      setSelectedRestaurant(null);
    } catch (error) {
      console.error(error);

      feedback.reportError(error, "ativar o restaurante");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDeleteRestaurant() {
    if (!selectedRestaurant) return;

    try {
      setActionLoading(true);

      await deleteRestaurant(selectedRestaurant.id);
      await loadRestaurants();

      setDeleteDialogOpen(false);
      setSelectedRestaurant(null);
    } catch (error) {
      console.error(error);

      feedback.reportError(error, "excluir o restaurante");
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Restaurantes"
        description="O plano pertence à conta do dono, não a cada restaurante."
        actions={
          <button
          type="button"
          onClick={handleOpenCreateDialog}
          className="sv-action"
        >
          <Plus size={18} />
          Novo restaurante
        </button>
        }
      />

      <div className="sv-master-filters">
        <MasterSearch label="Buscar restaurante ou dono" placeholder="Buscar restaurante ou dono…" value={search} onChange={setSearch} />

        <div className="sv-master-filter-group">
          <select
            aria-label="Status do restaurante"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as StatusFilter)
            }
            className="sv-field"
          >
            <option value="ALL">Todos os status</option>
            <option value="ACTIVE">Ativos</option>
            <option value="BLOCKED">Bloqueados</option>
            <option value="INACTIVE">Inativos</option>
          </select>
        </div>
      </div>

      <div className="sv-surface">
        <div className="sv-master-table-scroll rounded-xl" role="region" aria-label="Restaurantes" tabIndex={0}>
          <table role="table" className="sv-records w-full text-left text-sm" data-columns="6">
            <thead role="rowgroup" className="border-b border-border bg-muted/40 text-muted-foreground">
              <tr role="row">
                <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Restaurante</th>
                <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Nome do link</th>
                <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Dono</th>
                <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Status</th>
                <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Cadastro</th>
                <th role="columnheader" scope="col" className="px-5 py-4 text-right font-medium">Ações</th>
              </tr>
            </thead>

            <tbody role="rowgroup" className="divide-y divide-border">
              {loading && (
                <tr role="row">
                  <td role="cell"
                    colSpan={6}
                    className="px-5 py-8 text-center text-muted-foreground"
                  >
                    Carregando restaurantes...
                  </td>
                </tr>
              )}

              {!loading && filteredRestaurants.length === 0 && (
                <tr role="row">
                  <td role="cell"
                    colSpan={6}
                    className="px-5 py-8 text-center text-muted-foreground"
                  >
                    Nenhum restaurante encontrado.
                  </td>
                </tr>
              )}

              {!loading &&
                filteredRestaurants.map((restaurant) => {
                  const owner = getOwnerById(restaurant.owner_user_id);

                  return (
                    <tr role="row"
                      key={restaurant.id}
                      className="transition hover:bg-accent/50"
                    >
                      <td role="cell" data-label="Restaurante" className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <Store size={18} />
                          </div>

                          <span className="font-medium text-foreground">
                            {restaurant.name}
                          </span>
                        </div>
                      </td>

                      <td role="cell" data-label="Nome do link" data-wide className="px-5 py-4 text-muted-foreground">
                        {restaurant.slug}
                      </td>

                      <td role="cell" data-label="Dono" data-wide className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div>
                            <p className="font-medium text-foreground">
                              {owner?.name ?? "Dono não encontrado"}
                            </p>

                            <p className="text-xs text-muted-foreground">
                              {owner?.email ?? restaurant.owner_user_id}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              handleViewOwner(restaurant.owner_user_id)
                            }
                            className="sv-master-icon-action"
                            aria-label="Ver dono" title="Ver dono"
                          >
                            <UserRound size={15} />
                          </button>
                        </div>
                      </td>

                      <td role="cell" data-label="Status" className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            statusStyles[
                              restaurant.status as keyof typeof statusStyles
                            ] ?? "sv-master-tone-neutral"
                          }`}
                        >
                          {statusLabels[
                            restaurant.status as keyof typeof statusLabels
                          ] ?? restaurant.status}
                        </span>
                      </td>

                      <td role="cell" data-label="Cadastro" className="px-5 py-4 text-muted-foreground">
                        {formatDate(restaurant.created_at)}
                      </td>

                      <td role="cell" data-label="Ações" data-actions className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleViewRestaurant(restaurant)}
                            className="sv-master-icon-action"
                            aria-label="Ver detalhes" title="Ver detalhes"
                          >
                            <Eye size={16} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenEditDialog(restaurant)}
                            className="sv-master-icon-action"
                            aria-label="Editar restaurante" title="Editar restaurante"
                          >
                            <Pencil size={16} />
                          </button>

                          {restaurant.status === "BLOCKED" ? (
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenActivateDialog(restaurant)
                              }
                              className="sv-master-icon-action"
                              aria-label="Ativar restaurante" title="Ativar restaurante"
                            >
                              <Unlock size={16} />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenBlockDialog(restaurant)
                              }
                              className="sv-master-icon-action"
                              aria-label="Bloquear restaurante" title="Bloquear restaurante"
                            >
                              <Lock size={16} />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              handleOpenDeleteDialog(restaurant)
                            }
                            className="sv-master-icon-action" data-danger
                            aria-label="Excluir restaurante" title="Excluir restaurante"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-border px-5 py-4">
          <p className="text-sm text-muted-foreground">
            Mostrando {filteredRestaurants.length} de {restaurants.length}{" "}
            {restaurants.length === 1 ? "restaurante" : "restaurantes"}
          </p>
        </div>
      </div>

      <Dialog open={createDialogOpen} onOpenChange={(next) => { if (!createLoading) setCreateDialogOpen(next); }}>
        <MasterDialog
          title="Novo restaurante"
          description="Selecione o responsável e preencha os dados do restaurante."
          busy={createLoading}
        >
          <DialogBody className="space-y-5">
            <div>
              <Label htmlFor="master-restaurantes-1">Dono do restaurante</Label>

              <select id="master-restaurantes-1"
                value={createOwnerId}
                onChange={(event) => setCreateOwnerId(event.target.value)}
                className="mt-2 w-full"
              >
                <option value="">Selecione um dono</option>

                {ownerUsers.map((owner) => (
                  <option key={owner.id} value={owner.id}>
                    {owner.name} — {owner.email}
                  </option>
                ))}
              </select>

              {ownerUsers.length === 0 && (
                <p className="mt-2 text-xs text-sv-danger-text">
                  Cadastre um usuário dono antes de criar um restaurante.
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="master-restaurantes-2">Nome</Label>

              <Input id="master-restaurantes-2"
                value={createName}
                onChange={(event) => {
                  const value = event.target.value;

                  setCreateName(value);

                  if (!createSlug.trim()) {
                    setCreateSlug(generateSlug(value));
                  }
                }}
                placeholder="Nome do restaurante"
                className="mt-2"
              />
            </div>

            <div>
              <Label htmlFor="master-restaurantes-3">Nome do link</Label>

              <Input id="master-restaurantes-3"
                value={createSlug}
                onChange={(event) =>
                  setCreateSlug(generateSlug(event.target.value))
                }
                placeholder="slug-do-restaurante"
                className="mt-2"
              />

              <p className="mt-2 text-xs text-muted-foreground">
                Será usado no link público do cardápio.
              </p>
            </div>

            <div>
              <Label htmlFor="master-restaurantes-4">Descrição</Label>

              <textarea id="master-restaurantes-4"
                value={createDescription}
                onChange={(event) => setCreateDescription(event.target.value)}
                placeholder="Descrição do restaurante"
                className="mt-2 w-full"
              />
            </div>
          </DialogBody>

          <DialogFooter>
            <Button
              variant="outline"
              disabled={createLoading}
              onClick={() => {
                resetCreateForm();
                setCreateDialogOpen(false);
              }}
            >
              Cancelar
            </Button>

            <Button
              disabled={createLoading || ownerUsers.length === 0}
              onClick={handleCreateRestaurant}
            >
              {createLoading ? "Criando..." : "Criar restaurante"}
            </Button>
          </DialogFooter>
        </MasterDialog>
      </Dialog>

      <Dialog open={editDialogOpen} onOpenChange={(next) => { if (!editLoading) setEditDialogOpen(next); }}>
        <MasterDialog
          title="Editar restaurante"
          description="Atualize os dados do restaurante e o endereço do cardápio."
          busy={editLoading}
        >
          <DialogBody className="space-y-5">
            <div>
              <Label htmlFor="master-restaurantes-5">Nome</Label>

              <Input id="master-restaurantes-5"
                value={editName}
                onChange={(event) => setEditName(event.target.value)}
                placeholder="Nome do restaurante"
                className="mt-2"
              />
            </div>

            <div>
              <Label htmlFor="master-restaurantes-6">Nome do link</Label>

              <Input id="master-restaurantes-6"
                value={editSlug}
                onChange={(event) =>
                  setEditSlug(generateSlug(event.target.value))
                }
                placeholder="slug-do-restaurante"
                className="mt-2"
              />
            </div>

            <div>
              <Label htmlFor="master-restaurantes-7">Descrição</Label>

              <textarea id="master-restaurantes-7"
                value={editDescription}
                onChange={(event) => setEditDescription(event.target.value)}
                placeholder="Descrição do restaurante"
                className="mt-2 w-full"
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
              onClick={() => {
                setEditDialogOpen(false);
                setEditingRestaurant(null);
              }}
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
        target={selectedRestaurant?.name}
        open={blockDialogOpen}
        onOpenChange={setBlockDialogOpen}
        loading={actionLoading}
        onConfirm={handleBlockRestaurant}
      />

      <MasterConfirmation
        action="activateRestaurant"
        target={selectedRestaurant?.name}
        open={activateDialogOpen}
        onOpenChange={setActivateDialogOpen}
        loading={actionLoading}
        onConfirm={handleActivateRestaurant}
      />

      <MasterConfirmation
        action="deleteRestaurant"
        target={selectedRestaurant?.name}
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        loading={actionLoading}
        onConfirm={handleDeleteRestaurant}
      />
    </>
  );
}
