
"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";

import {
  Clock,
  ImagePlus,
  Loader2,
  MapPin,
  Monitor,
  Phone,
  Plus,
  Save,
  Smartphone,
  Store,
  Trash2,
  Upload,
  X,
} from "lucide-react";

import AdminSidebar from "../_components/adminSidebar";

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
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";

import {
  createBanner,
  deleteBanner,
  getBanners,
  updateBanner,
  type Banner,
} from "@/services/bannerService";

import {
  getSelectedRestaurant,
  saveSelectedRestaurant,
  updateRestaurant,
  type Restaurant,
} from "@/services/restaurantService";

import { uploadImage } from "@/services/uploadService";

const allowedImageExtensions = [".jpg", ".jpeg", ".png", ".webp", ".gif"];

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

type BannerModalMode = "create" | "desktop" | "mobile";

function hasAllowedImageExtension(fileName: string) {
  const normalizedFileName = fileName.toLowerCase();

  return allowedImageExtensions.some((extension) =>
    normalizedFileName.endsWith(extension),
  );
}

function getImageValidationError(file: File) {
  const isImage =
    file.type.startsWith("image/") || hasAllowedImageExtension(file.name);

  if (!isImage) {
    return "Envie apenas arquivos de imagem.";
  }

  return null;
}

function formatAvailableWeekdays(days?: number[]) {
  const normalized =
    Array.isArray(days) && days.length > 0 ? days.map(Number) : ALL_WEEKDAYS;

  if (normalized.length === 7) {
    return "Todos os dias";
  }

  return WEEKDAYS.filter((day) => normalized.includes(day.value))
    .map((day) => day.short)
    .join(", ");
}

function normalizeSlug(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export default function MenuSettingsPage() {
  const router = useRouter();

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [openingHours, setOpeningHours] = useState("");

  const [banners, setBanners] = useState<Banner[]>([]);
  const [selectedBanner, setSelectedBanner] = useState<Banner | null>(null);

  const [bannerModalOpen, setBannerModalOpen] = useState(false);
  const [bannerModalMode, setBannerModalMode] =
    useState<BannerModalMode>("create");

  const [bannerImageUrl, setBannerImageUrl] = useState("");
  const [bannerMobileImageUrl, setBannerMobileImageUrl] = useState("");
  const [bannerAvailableWeekdays, setBannerAvailableWeekdays] =
    useState<number[]>(ALL_WEEKDAYS);

  const [loadingRestaurant, setLoadingRestaurant] = useState(false);
  const [loadingContact, setLoadingContact] = useState(false);
  const [loadingBanners, setLoadingBanners] = useState(false);
  const [savingBanner, setSavingBanner] = useState(false);
  const [deletingBanner, setDeletingBanner] = useState(false);
  const [deleteBannerOpen, setDeleteBannerOpen] = useState(false);

  const [logoUploading, setLogoUploading] = useState(false);
  const [bannerUploading, setBannerUploading] = useState(false);
  const [bannerMobileUploading, setBannerMobileUploading] = useState(false);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogTitle, setDialogTitle] = useState("");
  const [dialogDescription, setDialogDescription] = useState("");

  const restaurantIsBlocked = restaurant?.status === "BLOCKED";

  const isUploading = logoUploading || bannerUploading || bannerMobileUploading;

  async function loadBanners(restaurantId: string) {
    try {
      setLoadingBanners(true);

      const data = await getBanners(restaurantId);
      setBanners(data);
    } catch (error) {
      console.error(error);

      if (error instanceof Error) {
        alert(error.message);
        return;
      }

      alert("Erro ao carregar banners");
    } finally {
      setLoadingBanners(false);
    }
  }

  function fillRestaurantForm(selectedRestaurant: Restaurant) {
    setRestaurant(selectedRestaurant);
    setName(selectedRestaurant.name);
    setSlug(selectedRestaurant.slug);
    setDescription(selectedRestaurant.description ?? "");
    setLogoUrl(selectedRestaurant.logo_url ?? "");
    setWhatsapp(selectedRestaurant.whatsapp ?? "");
    setPhone(selectedRestaurant.phone ?? "");
    setAddress(selectedRestaurant.address ?? "");
    setOpeningHours(selectedRestaurant.opening_hours ?? "");
  }

  useEffect(() => {
    const selectedRestaurant = getSelectedRestaurant();

    if (!selectedRestaurant) {
      router.push("/admin/restaurantes/selecionar");
      return;
    }

    queueMicrotask(() => {
      fillRestaurantForm(selectedRestaurant);
      void loadBanners(selectedRestaurant.id);
    });
  }, [router]);

  function openSuccessDialog(title: string, description: string) {
    setDialogTitle(title);
    setDialogDescription(description);
    setDialogOpen(true);
  }

  function getFullRestaurantPayload() {
    if (!restaurant) {
      throw new Error("Restaurante não selecionado");
    }

    return {
      name: name.trim(),
      slug: slug.trim(),
      description: description.trim() || null,
      logo_url: logoUrl.trim() || null,
      whatsapp: whatsapp.trim() || null,
      phone: phone.trim() || null,
      address: address.trim() || null,
      opening_hours: openingHours.trim() || null,
    };
  }

  async function handleLogoFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (restaurantIsBlocked) {
      alert("Restaurante bloqueado. Não é possível alterar a logo.");
      event.target.value = "";
      return;
    }

    const validationError = getImageValidationError(file);

    if (validationError) {
      alert(validationError);
      event.target.value = "";
      return;
    }

    try {
      setLogoUploading(true);

      const uploadedImage = await uploadImage({
        file,
        folder: "serviu/logos",
      });

      setLogoUrl(uploadedImage.secure_url);
    } catch (error) {
      console.error(error);

      if (error instanceof Error) {
        alert(error.message);
        return;
      }

      alert("Erro ao enviar logo");
    } finally {
      setLogoUploading(false);
      event.target.value = "";
    }
  }

  async function handleBannerFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    const validationError = getImageValidationError(file);

    if (validationError) {
      alert(validationError);
      event.target.value = "";
      return;
    }

    try {
      setBannerUploading(true);

      const uploadedImage = await uploadImage({
        file,
        folder: "serviu/banners",
      });

      setBannerImageUrl(uploadedImage.secure_url);
    } catch (error) {
      console.error(error);

      if (error instanceof Error) {
        alert(error.message);
        return;
      }

      alert("Erro ao enviar banner desktop");
    } finally {
      setBannerUploading(false);
      event.target.value = "";
    }
  }

  async function handleBannerMobileFileChange(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    const validationError = getImageValidationError(file);

    if (validationError) {
      alert(validationError);
      event.target.value = "";
      return;
    }

    try {
      setBannerMobileUploading(true);

      const uploadedImage = await uploadImage({
        file,
        folder: "serviu/banners/mobile",
      });

      setBannerMobileImageUrl(uploadedImage.secure_url);
    } catch (error) {
      console.error(error);

      if (error instanceof Error) {
        alert(error.message);
        return;
      }

      alert("Erro ao enviar banner mobile");
    } finally {
      setBannerMobileUploading(false);
      event.target.value = "";
    }
  }

  function toggleBannerWeekday(day: number) {
    setBannerAvailableWeekdays((current) => {
      if (current.includes(day)) {
        return current.filter((item) => item !== day);
      }

      return [...current, day].sort((a, b) => a - b);
    });
  }

  function selectAllBannerWeekdays() {
    setBannerAvailableWeekdays(ALL_WEEKDAYS);
  }

  function selectBusinessBannerWeekdays() {
    setBannerAvailableWeekdays([1, 2, 3, 4, 5]);
  }

  async function handleSaveRestaurantData() {
    if (!restaurant) return;

    if (restaurantIsBlocked) {
      alert("Restaurante bloqueado. Não é possível editar o cardápio.");
      return;
    }

    if (!name.trim()) {
      alert("Informe o nome do restaurante");
      return;
    }

    if (slug.trim().length < 3) {
      alert("O nome do link deve ter pelo menos 3 caracteres.");
      return;
    }

    try {
      setLoadingRestaurant(true);

      const updatedRestaurant = await updateRestaurant(
        restaurant.id,
        getFullRestaurantPayload(),
      );

      saveSelectedRestaurant(updatedRestaurant);
      fillRestaurantForm(updatedRestaurant);

      openSuccessDialog(
        "Restaurante atualizado",
        "Os dados do restaurante foram salvos com sucesso.",
      );
    } catch (error) {
      console.error(error);

      if (error instanceof Error) {
        alert(error.message);
        return;
      }

      alert("Erro ao salvar dados do restaurante");
    } finally {
      setLoadingRestaurant(false);
    }
  }

  async function handleSaveContactData() {
    if (!restaurant) return;

    if (restaurantIsBlocked) {
      alert(
        "Restaurante bloqueado. Não é possível editar contato e localização.",
      );
      return;
    }

    try {
      setLoadingContact(true);

      const updatedRestaurant = await updateRestaurant(
        restaurant.id,
        getFullRestaurantPayload(),
      );

      saveSelectedRestaurant(updatedRestaurant);
      fillRestaurantForm(updatedRestaurant);

      openSuccessDialog(
        "Contato atualizado",
        "Contato e localização foram salvos com sucesso.",
      );
    } catch (error) {
      console.error(error);

      if (error instanceof Error) {
        alert(error.message);
        return;
      }

      alert("Erro ao salvar contato e localização");
    } finally {
      setLoadingContact(false);
    }
  }

  function resetBannerModal() {
    setSelectedBanner(null);
    setBannerImageUrl("");
    setBannerMobileImageUrl("");
    setBannerAvailableWeekdays(ALL_WEEKDAYS);
    setBannerModalMode("create");
  }

  function openCreateBannerModal() {
    if (restaurantIsBlocked) {
      alert("Restaurante bloqueado. Não é possível cadastrar banners.");
      return;
    }

    resetBannerModal();
    setBannerModalMode("create");
    setBannerModalOpen(true);
  }

  function openDesktopBannerModal(banner: Banner) {
    if (restaurantIsBlocked) {
      alert("Restaurante bloqueado. Não é possível editar banners.");
      return;
    }

    setSelectedBanner(banner);
    setBannerModalMode("desktop");
    setBannerImageUrl(banner.image_url);
    setBannerMobileImageUrl(banner.mobile_image_url ?? "");
    setBannerAvailableWeekdays(
      Array.isArray(banner.available_weekdays) &&
        banner.available_weekdays.length > 0
        ? banner.available_weekdays.map(Number)
        : ALL_WEEKDAYS,
    );
    setBannerModalOpen(true);
  }

  function openMobileBannerModal(banner: Banner) {
    if (restaurantIsBlocked) {
      alert("Restaurante bloqueado. Não é possível editar banners.");
      return;
    }

    setSelectedBanner(banner);
    setBannerModalMode("mobile");
    setBannerImageUrl(banner.image_url);
    setBannerMobileImageUrl(banner.mobile_image_url ?? "");
    setBannerAvailableWeekdays(
      Array.isArray(banner.available_weekdays) &&
        banner.available_weekdays.length > 0
        ? banner.available_weekdays.map(Number)
        : ALL_WEEKDAYS,
    );
    setBannerModalOpen(true);
  }

  function closeBannerModal() {
    if (savingBanner || isUploading) return;

    setBannerModalOpen(false);
    resetBannerModal();
  }

  async function handleSaveBanner() {
    if (!restaurant) return;

    if (restaurantIsBlocked) {
      alert("Restaurante bloqueado. Não é possível editar banners.");
      return;
    }

    if (bannerAvailableWeekdays.length === 0) {
      alert("Selecione pelo menos um dia da semana");
      return;
    }

    if (
      (bannerModalMode === "create" || bannerModalMode === "desktop") &&
      !bannerImageUrl.trim()
    ) {
      alert("Envie a imagem desktop");
      return;
    }

    try {
      setSavingBanner(true);

      if (bannerModalMode === "create") {
        await createBanner({
          restaurant_id: restaurant.id,
          image_url: bannerImageUrl.trim(),
          mobile_image_url: bannerMobileImageUrl.trim() || null,
          available_weekdays: bannerAvailableWeekdays,
          desktop_is_active: true,
          mobile_is_active: Boolean(bannerMobileImageUrl.trim()),
        });

        openSuccessDialog(
          "Banner cadastrado",
          "O banner foi cadastrado com sucesso.",
        );
      }

      if (bannerModalMode === "desktop" && selectedBanner) {
        await updateBanner(selectedBanner.id, {
          image_url: bannerImageUrl.trim(),
          available_weekdays: bannerAvailableWeekdays,
        });

        openSuccessDialog(
          "Desktop atualizado",
          "A versão desktop do banner foi atualizada.",
        );
      }

      if (bannerModalMode === "mobile" && selectedBanner) {
        await updateBanner(selectedBanner.id, {
          mobile_image_url: bannerMobileImageUrl.trim() || null,
          mobile_is_active: bannerMobileImageUrl.trim()
            ? selectedBanner.mobile_is_active
            : false,
          available_weekdays: bannerAvailableWeekdays,
        });

        openSuccessDialog(
          "Mobile atualizado",
          bannerMobileImageUrl.trim()
            ? "A versão mobile do banner foi atualizada."
            : "A imagem mobile foi removida.",
        );
      }

      await loadBanners(restaurant.id);

      setBannerModalOpen(false);
      resetBannerModal();
    } catch (error) {
      console.error(error);

      if (error instanceof Error) {
        alert(error.message);
        return;
      }

      alert("Erro ao salvar banner");
    } finally {
      setSavingBanner(false);
    }
  }

  async function handleToggleDesktop(banner: Banner) {
    if (!restaurant) return;

    try {
      await updateBanner(banner.id, {
        desktop_is_active: !banner.desktop_is_active,
      });

      await loadBanners(restaurant.id);
    } catch (error) {
      console.error(error);

      alert(
        error instanceof Error
          ? error.message
          : "Erro ao alterar status desktop",
      );
    }
  }

  async function handleToggleMobile(banner: Banner) {
    if (!restaurant) return;

    if (!banner.mobile_image_url) {
      alert("Adicione uma imagem mobile antes de ativar essa versão.");
      return;
    }

    try {
      await updateBanner(banner.id, {
        mobile_is_active: !banner.mobile_is_active,
      });

      await loadBanners(restaurant.id);
    } catch (error) {
      console.error(error);

      alert(
        error instanceof Error
          ? error.message
          : "Erro ao alterar status mobile",
      );
    }
  }

  function handleOpenDeleteBanner(banner: Banner) {
    if (restaurantIsBlocked) {
      alert("Restaurante bloqueado. Não é possível excluir banners.");
      return;
    }

    setSelectedBanner(banner);
    setDeleteBannerOpen(true);
  }

  async function handleDeleteBanner() {
    if (!restaurant || !selectedBanner) return;

    try {
      setDeletingBanner(true);

      await deleteBanner(selectedBanner.id);
      await loadBanners(restaurant.id);

      setDeleteBannerOpen(false);
      setSelectedBanner(null);

      openSuccessDialog(
        "Banner excluído",
        "O banner e suas versões desktop/mobile foram excluídos.",
      );
    } catch (error) {
      console.error(error);

      if (error instanceof Error) {
        alert(error.message);
        return;
      }

      alert("Erro ao excluir banner");
    } finally {
      setDeletingBanner(false);
    }
  }

  if (!restaurant) {
    return (
      <main className="min-h-screen bg-background">
        <AdminSidebar />

        <section className="min-h-screen px-4 pb-8 pt-20 sm:px-6 lg:ml-64 lg:px-8 lg:pt-8">
          <div className="mx-auto w-full max-w-[1600px]">
            <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
              Cardápio
            </h1>

            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              Carregando restaurante...
            </p>
          </div>
        </section>
      </main>
    );
  }

  const modalTitle =
    bannerModalMode === "create"
      ? "Novo banner"
      : bannerModalMode === "desktop"
        ? "Editar versão desktop"
        : "Editar versão mobile";

  const modalDescription =
    bannerModalMode === "create"
      ? "Cadastre o desktop e, se quiser, uma versão mobile vinculada ao mesmo banner."
      : bannerModalMode === "desktop"
        ? "Altere somente a imagem desktop e os dias de exibição deste banner."
        : "Altere somente a imagem mobile e os dias de exibição deste banner.";

  return (
    <main className="min-h-screen bg-muted/30">
      <AdminSidebar />

      <section className="min-w-0 min-h-screen px-4 pb-8 pt-20 sm:px-6 lg:ml-64 lg:px-8 lg:pt-7">
        <div className="mx-auto w-full max-w-[1600px]">
        <div className="mb-5 rounded-2xl border border-border bg-card p-4 shadow-sm sm:mb-7 sm:rounded-3xl sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm font-medium text-primary">
                Configurações públicas
              </p>

              <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Cardápio
              </h1>

              <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                Configure as informações exibidas no cardápio público.
              </p>
            </div>

            <div className="min-w-0 rounded-2xl border border-border bg-background px-4 py-3 text-sm lg:max-w-[420px]">
              <p className="break-words font-semibold text-foreground">{restaurant.name}</p>

              <p className="mt-1 break-all text-xs text-muted-foreground">
                /cardapio/{restaurant.id}/{restaurant.slug}
              </p>
            </div>
          </div>

          {restaurantIsBlocked && (
            <p className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              Este restaurante está bloqueado. Você pode visualizar as
              informações, mas não pode realizar alterações.
            </p>
          )}
        </div>

        <div className="w-full space-y-6">
          {/* DADOS DO RESTAURANTE */}
          <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
            <div className="mb-5 flex items-start gap-2 sm:mb-6">
              <Store className="mt-0.5 h-5 w-5 text-primary" />

              <div>
                <h2 className="text-xl font-semibold text-card-foreground">
                  Dados do restaurante
                </h2>

                <p className="text-sm text-muted-foreground">
                  Nome, descrição e identidade visual do cardápio.
                </p>
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <Label>Nome do restaurante *</Label>

                <Input
                  value={name}
                  disabled={restaurantIsBlocked}
                  onChange={(event) => setName(event.target.value)}
                  className="mt-2 border-border bg-background"
                />
              </div>

              <div>
                <Label htmlFor="restaurant-slug">Nome do link *</Label>

                <div className="mt-2 flex min-w-0 overflow-hidden rounded-xl border border-border bg-background focus-within:ring-2 focus-within:ring-primary/20">
                  <div className="hidden shrink-0 items-center border-r border-border bg-muted/40 px-3 text-sm text-muted-foreground sm:flex">
                    /cardapio/
                  </div>

                  <Input
                    id="restaurant-slug"
                    value={slug}
                    maxLength={80}
                    disabled={restaurantIsBlocked}
                    onChange={(event) =>
                      setSlug(normalizeSlug(event.target.value))
                    }
                    placeholder="meu-restaurante"
                    className="min-w-0 flex-1 border-0 bg-transparent shadow-none focus-visible:ring-0"
                  />
                </div>

                <p className="mt-2 break-all text-xs text-muted-foreground">
                  Seu cardápio: /cardapio/{restaurant.id}/{slug || "meu-restaurante"}
                </p>

                {slug !== restaurant.slug && (
                  <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-700">
                    Ao salvar um novo link, o endereço e os QR Codes antigos
                    deixarão de apontar para este cardápio.
                  </p>
                )}
              </div>

              <div>
                <Label>Descrição do restaurante</Label>

                <Textarea
                  value={description}
                  disabled={restaurantIsBlocked}
                  onChange={(event) => setDescription(event.target.value)}
                  className="mt-2 h-[110px] resize-none border-border bg-background sm:h-[140px]"
                />
              </div>

              <div className="border-t border-border pt-6">
                <div className="flex flex-col items-center text-center">
                  <Label className="text-base font-semibold">
                    Logo do restaurante
                  </Label>

                  <p className="mt-1 text-sm text-muted-foreground">
                    Essa imagem será exibida no seu cardápio público.
                  </p>

                  {/* PREVIEW */}
                  <div className="mt-5 flex h-28 w-28 items-center justify-center overflow-hidden rounded-3xl border border-border bg-muted/40 shadow-sm sm:h-32 sm:w-32">
                    {logoUrl ? (
                      <img
                        src={logoUrl}
                        alt="Logo do restaurante"
                        className="h-full w-full object-contain p-2"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-muted-foreground">
                        <Store className="h-8 w-8" />

                        <span className="mt-2 text-xs">Sem logo</span>
                      </div>
                    )}
                  </div>

                  {/* BOTÕES */}
                  <div className="mt-5 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center">
                    <Label
                      htmlFor="restaurant-logo-upload"
                      className={`inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-medium transition hover:border-primary/30 hover:bg-brand-soft sm:w-auto ${
                        restaurantIsBlocked || logoUploading
                          ? "pointer-events-none opacity-60"
                          : ""
                      }`}
                    >
                      {logoUploading ? (
                        <>
                          <Loader2 size={16} className="animate-spin" />
                          Enviando...
                        </>
                      ) : (
                        <>
                          <Upload size={16} />

                          {logoUrl ? "Alterar logo" : "Enviar logo"}
                        </>
                      )}
                    </Label>

                    <Input
                      id="restaurant-logo-upload"
                      type="file"
                      accept="image/*"
                      disabled={restaurantIsBlocked || logoUploading}
                      onChange={handleLogoFileChange}
                      className="hidden"
                    />

                    {logoUrl && (
                      <Button
                        type="button"
                        variant="outline"
                        disabled={restaurantIsBlocked || logoUploading}
                        onClick={() => setLogoUrl("")}
                        className="h-10 w-full rounded-xl border-red-200 bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700 sm:w-auto"
                      >
                        <X size={16} />
                        Remover logo
                      </Button>
                    )}
                  </div>

                  <p className="mt-4 text-xs text-muted-foreground">
                    PNG, JPG, JPEG, WEBP ou GIF.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-center">
              <Button
                onClick={handleSaveRestaurantData}
                disabled={
                  loadingRestaurant || restaurantIsBlocked || logoUploading
                }
                className="w-full sm:w-auto sm:min-w-[240px]"
              >
                <Save size={16} />
                {loadingRestaurant
                  ? "Salvando..."
                  : "Salvar dados do restaurante"}
              </Button>
            </div>
          </div>

          {/* BANNERS */}
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:rounded-3xl sm:p-6">
            <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <ImagePlus className="h-5 w-5" />
                </div>

                <div>
                  <h2 className="text-xl font-semibold text-card-foreground">
                    Banners do cardápio
                  </h2>

                  <p className="text-sm text-muted-foreground">
                    Cada banner possui uma versão desktop e uma versão mobile
                    vinculadas.
                  </p>

                  {!loadingBanners && (
                    <p className="mt-1 text-xs font-medium text-primary">
                      {banners.length}{" "}
                      {banners.length === 1
                        ? "banner cadastrado"
                        : "banners cadastrados"}
                    </p>
                  )}
                </div>
              </div>

              <Button
                type="button"
                onClick={openCreateBannerModal}
                disabled={restaurantIsBlocked}
                className="w-full sm:w-auto"
              >
                <Plus size={16} />
                Novo banner
              </Button>
            </div>

            {loadingBanners && (
              <p className="text-sm text-muted-foreground">
                Carregando banners...
              </p>
            )}

            {!loadingBanners && banners.length === 0 && (
              <div className="rounded-2xl border border-dashed border-border bg-background p-6 text-center sm:p-10">
                <ImagePlus className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />

                <p className="font-medium text-foreground">
                  Nenhum banner cadastrado
                </p>

                <p className="mt-1 text-sm text-muted-foreground">
                  Clique em Novo banner para adicionar o primeiro.
                </p>
              </div>
            )}

            <div className="max-h-[720px] space-y-4 overflow-y-auto pr-1 sm:pr-2 [scrollbar-color:var(--primary)_transparent] [scrollbar-width:thin]">
              {banners.map((banner, index) => (
                <div
                  key={banner.id}
                  className="overflow-hidden rounded-2xl border border-border bg-background shadow-sm"
                >
                  <div className="flex flex-col gap-3 border-b border-border bg-card px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
                    <div>
                      <p className="font-semibold text-foreground">
                        Banner {index + 1}
                      </p>

                      <p className="mt-1 text-xs text-muted-foreground">
                        Dias:{" "}
                        {formatAvailableWeekdays(banner.available_weekdays)}
                      </p>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={restaurantIsBlocked}
                      onClick={() => handleOpenDeleteBanner(banner)}
                      className="w-full border-red-500/20 bg-red-500/10 text-red-500 hover:bg-red-500/20 sm:w-auto"
                    >
                      <Trash2 size={15} />
                      Excluir banner
                    </Button>
                  </div>

                  <div className="grid lg:grid-cols-2">
                    {/* DESKTOP */}
                    <div className="border-b border-border p-3 sm:p-4 lg:border-b-0 lg:border-r">
                      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-2">
                          <Monitor className="h-5 w-5 text-primary" />

                          <div>
                            <p className="font-semibold text-foreground">
                              Desktop
                            </p>

                            <p className="text-xs text-muted-foreground">
                              A partir de 768px
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Switch
                            checked={banner.desktop_is_active}
                            disabled={restaurantIsBlocked}
                            onCheckedChange={() => handleToggleDesktop(banner)}
                          />

                          <span className="text-xs text-muted-foreground">
                            {banner.desktop_is_active ? "Ativo" : "Inativo"}
                          </span>
                        </div>
                      </div>

                      <div className="overflow-hidden rounded-xl border border-border bg-card">
                        <img
                          src={banner.image_url}
                          alt={`Banner desktop ${index + 1}`}
                          className="h-32 w-full object-cover sm:h-40"
                        />
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        className="mt-3 h-9 w-full rounded-xl"
                        disabled={restaurantIsBlocked}
                        onClick={() => openDesktopBannerModal(banner)}
                      >
                        <Upload size={15} />
                        Editar desktop
                      </Button>
                    </div>

                    {/* MOBILE */}
                    <div className="p-3 sm:p-4">
                      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-2">
                          <Smartphone className="h-5 w-5 text-primary" />

                          <div>
                            <p className="font-semibold text-foreground">
                              Mobile
                            </p>

                            <p className="text-xs text-muted-foreground">
                              Abaixo de 768px
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Switch
                            checked={banner.mobile_is_active}
                            disabled={
                              restaurantIsBlocked || !banner.mobile_image_url
                            }
                            onCheckedChange={() => handleToggleMobile(banner)}
                          />

                          <span className="text-xs text-muted-foreground">
                            {banner.mobile_is_active ? "Ativo" : "Inativo"}
                          </span>
                        </div>
                      </div>

                      {banner.mobile_image_url ? (
                        <div className="overflow-hidden rounded-xl border border-border bg-card">
                          <img
                            src={banner.mobile_image_url}
                            alt={`Banner mobile ${index + 1}`}
                            className="h-32 w-full object-cover sm:h-40"
                          />
                        </div>
                      ) : (
                        <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-border bg-card px-4 text-center sm:h-40 sm:px-6">
                          <div>
                            <Smartphone className="mx-auto mb-2 h-7 w-7 text-muted-foreground" />

                            <p className="text-sm font-medium text-foreground">
                              Sem versão mobile
                            </p>

                            <p className="mt-1 text-xs text-muted-foreground">
                              Adicione uma imagem mobile para ativar essa
                              versão.
                            </p>
                          </div>
                        </div>
                      )}

                      <Button
                        type="button"
                        variant="outline"
                        className="mt-3 h-9 w-full rounded-xl"
                        disabled={restaurantIsBlocked}
                        onClick={() => openMobileBannerModal(banner)}
                      >
                        <Upload size={15} />
                        {banner.mobile_image_url
                          ? "Editar mobile"
                          : "Adicionar mobile"}
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* CONTATO */}
          <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
            <div className="mb-5 flex items-start gap-2 sm:mb-6">
              <Phone className="mt-0.5 h-5 w-5 text-primary" />

              <div>
                <h2 className="text-xl font-semibold text-card-foreground">
                  Contato e localização
                </h2>

                <p className="text-sm text-muted-foreground">
                  Informações usadas pelo cliente para entrar em contato com o
                  restaurante.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:gap-5 md:grid-cols-2">
              <div>
                <Label>WhatsApp do restaurante *</Label>

                <div className="relative mt-2">
                  <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                  <Input
                    value={whatsapp}
                    disabled={restaurantIsBlocked}
                    onChange={(event) => setWhatsapp(event.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div>
                <Label>Telefone</Label>

                <div className="relative mt-2">
                  <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                  <Input
                    value={phone}
                    disabled={restaurantIsBlocked}
                    onChange={(event) => setPhone(event.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div>
                <Label>Endereço</Label>

                <div className="relative mt-2">
                  <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                  <Input
                    value={address}
                    disabled={restaurantIsBlocked}
                    onChange={(event) => setAddress(event.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div>
                <Label>Horário de funcionamento</Label>

                <div className="relative mt-2">
                  <Clock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                  <Input
                    value={openingHours}
                    disabled={restaurantIsBlocked}
                    onChange={(event) => setOpeningHours(event.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-center">
              <Button
                onClick={handleSaveContactData}
                disabled={loadingContact || restaurantIsBlocked}
                className="w-full sm:w-auto sm:min-w-[240px]"
              >
                <Save size={16} />
                {loadingContact
                  ? "Salvando..."
                  : "Salvar contato e localização"}
              </Button>
            </div>
          </div>
        </div>
        </div>
      </section>

      {/* MODAL BANNER */}
      <Dialog
        open={bannerModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            closeBannerModal();
          }
        }}
      >
        <DialogContent className="!flex h-[calc(100dvh-1rem)] max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] flex-col overflow-hidden rounded-2xl border-border bg-card p-0 sm:h-auto sm:max-h-[92vh] sm:w-[calc(100vw-2rem)] sm:rounded-3xl sm:!max-w-4xl">
          {/* CABEÇALHO */}
          <DialogHeader className="shrink-0 border-b border-border px-4 pb-4 pt-5 sm:px-8 sm:pb-5 sm:pt-6">
            <DialogTitle className="pr-8 text-xl font-bold sm:text-2xl">
              {modalTitle}
            </DialogTitle>

            <DialogDescription className="max-w-2xl">
              {modalDescription}
            </DialogDescription>
          </DialogHeader>

          {/* CONTEÚDO COM SCROLL */}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-8 sm:py-6">
            <div className="space-y-7">
              {/* DESKTOP + MOBILE */}
              <div
                className={
                  bannerModalMode === "create"
                    ? "grid gap-4 md:grid-cols-2 sm:gap-5"
                    : "grid gap-5"
                }
              >
                {/* DESKTOP */}
                {(bannerModalMode === "create" ||
                  bannerModalMode === "desktop") && (
                  <div className="rounded-2xl border border-border bg-background p-4 sm:p-5">
                    <div className="mb-4 flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-primary">
                        <Monitor className="h-5 w-5" />
                      </div>

                      <div>
                        <p className="font-semibold text-foreground">
                          Versão desktop
                        </p>

                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Exibida em telas com 768px ou mais.
                        </p>
                      </div>
                    </div>

                    {bannerImageUrl ? (
                      <div className="relative overflow-hidden rounded-2xl border border-border bg-card">
                        <img
                          src={bannerImageUrl}
                          alt="Prévia desktop"
                          className="aspect-[16/6] w-full object-cover"
                        />

                        <div className="absolute right-3 top-3">
                          <Label
                            htmlFor="modal-banner-desktop"
                            className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-xl bg-black/75 px-3 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-black"
                          >
                            <Upload size={14} />
                            Alterar
                          </Label>
                        </div>
                      </div>
                    ) : (
                      <Label
                        htmlFor="modal-banner-desktop"
                        className={`flex min-h-[150px] w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border bg-card px-4 py-5 text-center transition hover:border-primary/40 hover:bg-brand-soft/30 sm:aspect-[16/6] sm:min-h-0 sm:px-6 ${
                          bannerUploading
                            ? "pointer-events-none opacity-60"
                            : ""
                        }`}
                      >
                        {bannerUploading ? (
                          <>
                            <Loader2 className="mb-3 h-6 w-6 animate-spin text-primary" />

                            <p className="text-sm font-semibold">
                              Enviando imagem...
                            </p>
                          </>
                        ) : (
                          <>
                            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-primary">
                              <Upload className="h-5 w-5" />
                            </div>

                            <p className="text-sm font-semibold text-foreground">
                              Escolher imagem desktop
                            </p>

                            <p className="mt-1 text-xs text-muted-foreground">
                              PNG, JPG, JPEG, WEBP ou GIF
                            </p>
                          </>
                        )}
                      </Label>
                    )}

                    <Input
                      id="modal-banner-desktop"
                      type="file"
                      accept="image/*"
                      onChange={handleBannerFileChange}
                      className="hidden"
                    />
                  </div>
                )}

                {/* MOBILE */}
                {(bannerModalMode === "create" ||
                  bannerModalMode === "mobile") && (
                  <div className="rounded-2xl border border-border bg-background p-4 sm:p-5">
                    <div className="mb-4 flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-primary">
                          <Smartphone className="h-5 w-5" />
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-foreground">
                              Versão mobile
                            </p>

                            {bannerModalMode === "create" && (
                              <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                                Opcional
                              </span>
                            )}
                          </div>

                          <p className="mt-0.5 text-xs text-muted-foreground">
                            Exibida em telas abaixo de 768px.
                          </p>
                        </div>
                      </div>
                    </div>

                    {bannerMobileImageUrl ? (
                      <>
                        <div className="relative overflow-hidden rounded-2xl border border-border bg-card">
                          <img
                            src={bannerMobileImageUrl}
                            alt="Prévia mobile"
                            className="aspect-[16/6] w-full object-cover"
                          />

                          <div className="absolute right-3 top-3 flex gap-2">
                            <Label
                              htmlFor="modal-banner-mobile"
                              className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-xl bg-black/75 px-3 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-black"
                            >
                              <Upload size={14} />
                              Alterar
                            </Label>

                            <button
                              type="button"
                              onClick={() => setBannerMobileImageUrl("")}
                              className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-600 text-white transition hover:bg-red-700"
                            >
                              <X size={15} />
                            </button>
                          </div>
                        </div>
                      </>
                    ) : (
                      <Label
                        htmlFor="modal-banner-mobile"
                        className={`flex min-h-[150px] w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border bg-card px-4 py-5 text-center transition hover:border-primary/40 hover:bg-brand-soft/30 sm:aspect-[16/6] sm:min-h-0 sm:px-6 ${
                          bannerMobileUploading
                            ? "pointer-events-none opacity-60"
                            : ""
                        }`}
                      >
                        {bannerMobileUploading ? (
                          <>
                            <Loader2 className="mb-3 h-6 w-6 animate-spin text-primary" />

                            <p className="text-sm font-semibold">
                              Enviando imagem...
                            </p>
                          </>
                        ) : (
                          <>
                            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-primary">
                              <Smartphone className="h-5 w-5" />
                            </div>

                            <p className="text-sm font-semibold text-foreground">
                              Adicionar imagem mobile
                            </p>

                            <p className="mt-1 text-xs text-muted-foreground">
                              Recomendado para uma melhor experiência no celular
                            </p>
                          </>
                        )}
                      </Label>
                    )}

                    <Input
                      id="modal-banner-mobile"
                      type="file"
                      accept="image/*"
                      onChange={handleBannerMobileFileChange}
                      className="hidden"
                    />
                  </div>
                )}
              </div>

              {/* DIAS */}
              <div className="rounded-2xl border border-border bg-background p-4 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <Label className="text-base font-semibold">
                      Dias de exibição <span className="text-red-500">*</span>
                    </Label>

                    <p className="mt-1 text-sm text-muted-foreground">
                      Esses dias valem para o banner inteiro.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={selectAllBannerWeekdays}
                    >
                      Todos os dias
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={selectBusinessBannerWeekdays}
                    >
                      Segunda a sexta
                    </Button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-7">
                  {WEEKDAYS.map((day) => {
                    const selected = bannerAvailableWeekdays.includes(
                      day.value,
                    );

                    return (
                      <button
                        key={day.value}
                        type="button"
                        onClick={() => toggleBannerWeekday(day.value)}
                        className={`rounded-xl border px-2 py-3 text-sm font-semibold transition ${
                          selected
                            ? "border-primary bg-primary text-primary-foreground shadow-sm"
                            : "border-border bg-card text-muted-foreground hover:border-primary/30 hover:bg-brand-soft/40 hover:text-foreground"
                        }`}
                      >
                        {day.short}
                      </button>
                    );
                  })}
                </div>

                <p className="mt-3 text-xs text-muted-foreground">
                  {bannerAvailableWeekdays.length}{" "}
                  {bannerAvailableWeekdays.length === 1
                    ? "dia selecionado"
                    : "dias selecionados"}
                </p>
              </div>
            </div>
          </div>

          {/* RODAPÉ */}
          <div className="shrink-0 border-t border-border bg-card px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-8 sm:py-4">
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={closeBannerModal}
                disabled={savingBanner || isUploading}
                className="h-11 w-full rounded-xl px-5 sm:w-auto"
              >
                Cancelar
              </Button>

              <Button
                type="button"
                onClick={handleSaveBanner}
                disabled={
                  savingBanner ||
                  isUploading ||
                  bannerAvailableWeekdays.length === 0
                }
                className="h-11 w-full rounded-xl px-5 sm:w-auto"
              >
                <Save size={16} />

                {savingBanner
                  ? "Salvando..."
                  : bannerModalMode === "create"
                    ? "Cadastrar banner"
                    : "Salvar alterações"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteBannerOpen}
        onOpenChange={setDeleteBannerOpen}
        title="Excluir banner"
        description="Tem certeza que deseja excluir este banner? As versões desktop e mobile serão removidas juntas."
        type="danger"
        confirmText="Excluir"
        loading={deletingBanner}
        onConfirm={handleDeleteBanner}
      />

      <ConfirmDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={dialogTitle}
        description={dialogDescription}
        type="success"
      />
    </main>
  );
}