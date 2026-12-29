
"use client";

import { useFeedback } from "@/context/FeedbackContext";

import { Suspense, useEffect, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, getApiErrorMessage } from "@/services/api";
import { menuSection, menuSections } from "./sections";
import { MobileSections, useAdminSections } from "../_components/adminSections";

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

import MenuAppearance, { type AppearanceScope } from "./menuAppearance";
import AdminSidebar from "../_components/adminSidebar";
import PageHeader from "@/components/PageHeader";

import ConfirmDialog from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import WeekdayPicker, { ALL_WEEKDAYS, WEEKDAYS } from "../_components/WeekdayPicker";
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
  type Restaurant,
} from "@/services/restaurantService";

import { uploadImage } from "@/services/uploadService";

const allowedImageExtensions = [".jpg", ".jpeg", ".png", ".webp", ".gif"];

function hasTwoImages(banner: Banner) {
  return Boolean(banner.mobile_image_url && banner.mobile_image_url !== banner.image_url);
}

function BannerImageField({ label, url, fallback, onUpload, onRemove, busy, uploading }: {
  label: string; url: string; fallback: string; onUpload: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void; busy: boolean; uploading: boolean;
}) {
  const mobile = label === "Celular";
  const id = mobile ? "modal-banner-mobile" : "modal-banner-desktop";
  const ratio = mobile ? "aspect-[8/3]" : "aspect-[4/1]";
  return (
    <div className="min-w-0 space-y-3 rounded-2xl border border-border bg-background p-4">
      <div>
        <h3 className="font-semibold">{label}</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Recomendado: {mobile ? "1200 × 450 px (8:3)" : "1920 × 480 px (4:1)"}
        </p>
      </div>
      <div className={`relative grid ${ratio} place-items-center overflow-hidden rounded-xl bg-muted`}>
        {url || fallback ? <img src={url || fallback} alt={"Prévia para " + label}
          className="absolute inset-0 h-full w-full object-cover" /> : <ImagePlus className="text-muted-foreground" aria-hidden="true" />}
      </div>
      <p className="text-xs text-muted-foreground">
        {url ? "Imagem selecionada" : fallback ? "Usará a imagem da outra tela." : "Envie uma imagem para esta tela ou para a outra."}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Input id={id} type="file" accept="image/*" disabled={busy} onChange={onUpload} className="peer sr-only" />
        <Label htmlFor={id} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-border bg-card px-3 text-sm peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-disabled:pointer-events-none peer-disabled:opacity-60">
          {uploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
          {uploading ? "Enviando..." : url ? "Trocar imagem" : "Enviar imagem"}
        </Label>
        {url && <Button type="button" variant="ghost" disabled={busy} onClick={onRemove}
          aria-label={"Remover imagem de " + label} className="text-destructive">Remover</Button>}
      </div>
    </div>
  );
}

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
  return (
    <Suspense fallback={<main className="sv-panel"><section className="sv-page">
      <PageHeader title="Cardápio" description="Carregando restaurante..." />
    </section></main>}>
      <MenuSettings />
    </Suspense>
  );
}

function MenuSettings() {
  const navigation = useAdminSections("/admin/cardapio", menuSection);
  const { section } = navigation;
  const [appearanceScope, setAppearanceScope] = useState<AppearanceScope>("Restaurante");

  const feedback = useFeedback();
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
  const [togglingBanner, setTogglingBanner] = useState(false);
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

      feedback.reportError(error, "carregar os banners");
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

  async function saveSection(section: "dados" | "contato") {
    if (!restaurant) throw new Error("Restaurante não selecionado.");
    const data = section === "dados" ? {
      name: name.trim(),
      slug: slug.trim(),
      description: description.trim() || null,
      logo_url: logoUrl.trim() || null,
    } : {
      whatsapp: whatsapp.trim() || null,
      phone: phone.trim() || null,
      address: address.trim() || null,
      opening_hours: openingHours.trim() || null,
    };
    const response = await apiFetch("/restaurants/" + encodeURIComponent(restaurant.id) + "/menu-settings", {
      method: "PATCH",
      body: JSON.stringify({ section, ...data }),
    });
    if (!response.ok) throw new Error(await getApiErrorMessage(response, "Não foi possível salvar esta seção."));
    const updated: Restaurant = await response.json();
    if (updated.id !== restaurant.id) throw new Error("Não foi possível confirmar o salvamento.");
    saveSelectedRestaurant(updated);
    setRestaurant(updated);
    if (section === "dados") {
      setName(updated.name);
      setSlug(updated.slug);
      setDescription(updated.description ?? "");
      setLogoUrl(updated.logo_url ?? "");
    } else {
      setWhatsapp(updated.whatsapp ?? "");
      setPhone(updated.phone ?? "");
      setAddress(updated.address ?? "");
      setOpeningHours(updated.opening_hours ?? "");
    }
  }

  async function handleLogoFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (restaurantIsBlocked) {
      feedback.warning("Restaurante bloqueado", "Não é possível alterar o logotipo.");
      event.target.value = "";
      return;
    }

    const validationError = getImageValidationError(file);

    if (validationError) {
      feedback.warning("Imagem inválida", validationError);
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

      feedback.reportError(error, "enviar o logotipo");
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
      feedback.warning("Imagem inválida", validationError);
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

      feedback.reportError(error, "enviar o banner para computador");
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
      feedback.warning("Imagem inválida", validationError);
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

      feedback.reportError(error, "enviar o banner para celular");
    } finally {
      setBannerMobileUploading(false);
      event.target.value = "";
    }
  }

  async function handleSaveRestaurantData() {
    if (!restaurant) return;

    if (restaurantIsBlocked) {
      feedback.warning("Restaurante bloqueado", "Não é possível editar o cardápio.");
      return;
    }

    if (loadingRestaurant || loadingContact || logoUploading) return;
    if (name.trim().length < 2) {
      feedback.warning("Confira os dados", "O nome do restaurante deve ter pelo menos 2 caracteres.");
      return;
    }

    if (slug.trim().length < 3) {
      feedback.warning("Confira os dados", "O nome do link deve ter pelo menos 3 caracteres.");
      return;
    }

    try {
      setLoadingRestaurant(true);

      await saveSection("dados");

      openSuccessDialog(
        "Restaurante atualizado",
        "Os dados do restaurante foram salvos com sucesso.",
      );
    } catch (error) {
      console.error(error);

      feedback.reportError(error, "salvar os dados do restaurante");
    } finally {
      setLoadingRestaurant(false);
    }
  }

  async function handleSaveContactData() {
    if (!restaurant) return;

    if (restaurantIsBlocked) {
      feedback.warning("Restaurante bloqueado", "Não é possível editar contato e localização.");
      return;
    }

    try {
      if (loadingContact || loadingRestaurant) return;
      setLoadingContact(true);

      await saveSection("contato");

      openSuccessDialog(
        "Contato atualizado",
        "Contato e localização foram salvos com sucesso.",
      );
    } catch (error) {
      console.error(error);

      feedback.reportError(error, "salvar o contato e a localização");
    } finally {
      setLoadingContact(false);
    }
  }

  function resetBannerModal() {
    setSelectedBanner(null);
    setBannerImageUrl("");
    setBannerMobileImageUrl("");
    setBannerAvailableWeekdays(ALL_WEEKDAYS);
  }

  function openCreateBannerModal() {
    if (togglingBanner) return;
    if (restaurantIsBlocked) {
      feedback.warning("Restaurante bloqueado", "Não é possível cadastrar banners.");
      return;
    }

    resetBannerModal();
    setBannerModalOpen(true);
  }

  function openEditBannerModal(banner: Banner) {
    if (restaurantIsBlocked || togglingBanner) return;
    setSelectedBanner(banner);
    setBannerImageUrl(banner.image_url);
    setBannerMobileImageUrl(hasTwoImages(banner) ? banner.mobile_image_url ?? "" : "");
    setBannerAvailableWeekdays(banner.available_weekdays?.length ? banner.available_weekdays.map(Number) : ALL_WEEKDAYS);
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
      feedback.warning("Restaurante bloqueado", "Não é possível editar banners.");
      return;
    }

    if (bannerAvailableWeekdays.length === 0) {
      feedback.warning("Confira os dados", "Selecione pelo menos um dia da semana.");
      return;
    }

    const desktop = bannerImageUrl.trim();
    const mobile = bannerMobileImageUrl.trim();
    if (!desktop && !mobile) {
      feedback.warning("Imagem necessária", "Envie pelo menos uma imagem para o banner.");
      return;
    }
    if (savingBanner || isUploading || togglingBanner) return;
    const images = {
      image_url: desktop || mobile,
      mobile_image_url: desktop && mobile && desktop !== mobile ? mobile : null,
      available_weekdays: bannerAvailableWeekdays,
    };
    try {
      setSavingBanner(true);
      if (selectedBanner) {
        await updateBanner(selectedBanner.id, images);
      } else {
        await createBanner({ restaurant_id: restaurant.id, ...images, desktop_is_active: true, mobile_is_active: true });
      }
      openSuccessDialog(
        selectedBanner ? "Banner atualizado" : "Banner cadastrado",
        images.mobile_image_url ? "Cada tela usará sua própria imagem." : "A mesma imagem será usada no celular e no computador.",
      );
      await loadBanners(restaurant.id);

      setBannerModalOpen(false);
      resetBannerModal();
    } catch (error) {
      console.error(error);

      feedback.reportError(error, "salvar o banner");
    } finally {
      setSavingBanner(false);
    }
  }

  async function toggleBanner(banner: Banner, device: "desktop" | "mobile" | "both", active: boolean) {
    if (!restaurant || restaurantIsBlocked || togglingBanner) return;
    setTogglingBanner(true);
    try {
      await updateBanner(banner.id, device === "both" ? { desktop_is_active: active, mobile_is_active: active } :
        device === "desktop" ? { desktop_is_active: active } : { mobile_is_active: active });
      await loadBanners(restaurant.id);
    } catch (error) {
      feedback.reportError(error, "alterar a exibição do banner");
    } finally {
      setTogglingBanner(false);
    }
  }

  function handleOpenDeleteBanner(banner: Banner) {
    if (togglingBanner) return;
    if (restaurantIsBlocked) {
      feedback.warning("Restaurante bloqueado", "Não é possível excluir banners.");
      return;
    }

    setSelectedBanner(banner);
    setDeleteBannerOpen(true);
  }

  async function handleDeleteBanner() {
    if (!restaurant || !selectedBanner || deletingBanner) return;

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

      feedback.reportError(error, "excluir o banner");
    } finally {
      setDeletingBanner(false);
    }
  }

  if (!restaurant) {
    return (
      <main className="sv-panel">
        <AdminSidebar />

        <section className="sv-page">
          <div className="sv-content">
            <PageHeader title="Cardápio" description="Carregando restaurante..." />
          </div>
        </section>
      </main>
    );
  }

  const modalTitle = selectedBanner ? "Editar banner" : "Novo banner";
  const modalDescription = "Uma imagem serve para as duas telas. Para usar artes diferentes, envie uma para cada tela.";

  return (
    <main className="sv-panel">
      <AdminSidebar menuNavigation={navigation} currentRestaurant={restaurant} />

      <section className="sv-page">
        <div className="sv-content">
          <PageHeader
            title="Cardápio"
            description="Configure as informações exibidas no cardápio público."
            actions={
              <div className="sv-surface px-4 py-3 text-sm sm:max-w-[20rem] lg:max-w-[26rem]">
                <p className="break-words font-semibold text-foreground">{restaurant.name}</p>

                <p className="mt-1 break-all text-xs text-muted-foreground">
                  /cardapio/{restaurant.id}/{restaurant.slug}
                </p>
              </div>
            }
          />
          {restaurantIsBlocked && (
            <p className="sv-notice-danger" role="status">
              Este restaurante está bloqueado. Você pode visualizar as informações, mas não pode realizar alterações.
            </p>
          )}

          <MobileSections label="Seção do cardápio" items={menuSections} navigation={navigation} />
          <div className="w-full">
            <div hidden={section !== "aparencia"}>
              <MenuAppearance key={restaurant.id} restaurantId={restaurant.id} blocked={restaurantIsBlocked}
                name={restaurant.name} description={restaurant.description}
                scope={appearanceScope} setScope={setAppearanceScope} />
            </div>
            {/* DADOS DO RESTAURANTE */}
            <div hidden={section !== "dados"} className="sv-surface sv-card">
              <div className="mb-5 flex items-start gap-2 sm:mb-6">
                <Store className="mt-0.5 h-5 w-5 text-primary" />

                <div>
                  <h2 className="sv-section-title">
                    Dados do restaurante
                  </h2>

                  <p className="text-sm text-muted-foreground">
                    Nome, descrição e identidade visual do cardápio.
                  </p>
                </div>
              </div>

              <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(16rem,0.5fr)]">
                <div className="min-w-0 space-y-5">
                <div>
                  <Label htmlFor="restaurant-name">Nome do restaurante *</Label>

                  <Input
                    id="restaurant-name"
                    maxLength={100}
                    value={name}
                    disabled={restaurantIsBlocked || loadingRestaurant}
                    onChange={(event) => setName(event.target.value)}
                    className="mt-2"
                  />
                </div>

                <div>
                  <Label htmlFor="restaurant-slug">Nome do link *</Label>

                  <div className="mt-2 flex min-w-0 overflow-hidden rounded-xl border border-border bg-card focus-within:ring-2 focus-within:ring-primary/20">
                    <div className="hidden shrink-0 items-center border-r border-border bg-muted/40 px-3 text-sm text-muted-foreground sm:flex">
                      /cardapio/
                    </div>

                    <Input
                      id="restaurant-slug"
                      value={slug}
                      maxLength={80}
                      disabled={restaurantIsBlocked || loadingRestaurant}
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
                      Ao salvar, o nome do link muda. Atualize o endereço divulgado e confira os QR Codes já impressos.
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="restaurant-description">Descrição do restaurante</Label>

                  <Textarea
                    id="restaurant-description"
                    maxLength={500}
                    value={description}
                    disabled={restaurantIsBlocked || loadingRestaurant}
                    onChange={(event) => setDescription(event.target.value)}
                    className="mt-2 h-[110px] resize-none border-border bg-background sm:h-[140px]"
                  />
                </div>

                </div>
                <div className="border-t border-border pt-6 xl:border-t-0 xl:border-l xl:pt-0 xl:pl-6">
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
                          restaurantIsBlocked || loadingRestaurant || logoUploading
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
                        disabled={restaurantIsBlocked || loadingRestaurant || logoUploading}
                        onChange={handleLogoFileChange}
                        className="hidden"
                      />

                      {logoUrl && (
                        <Button
                          type="button"
                          variant="outline"
                          disabled={restaurantIsBlocked || loadingRestaurant || logoUploading}
                          onClick={() => setLogoUrl("")}
                          className="h-10 w-full rounded-xl border-sv-danger-border bg-sv-danger-soft text-red-600 hover:bg-red-100 hover:text-sv-danger-text sm:w-auto"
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

              <div className="mt-6 flex justify-center sm:justify-start">
                <Button
                  onClick={handleSaveRestaurantData}
                  disabled={
                    loadingRestaurant || loadingContact || restaurantIsBlocked || logoUploading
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
            <div hidden={section !== "banners"} className="sv-surface sv-card">
              <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <ImagePlus className="h-5 w-5" />
                  </div>

                  <div>
                    <h2 className="sv-section-title">
                      Banners do cardápio
                    </h2>

                    <p className="text-sm text-muted-foreground">
                      Uma imagem vale para celular e computador. Com duas imagens, cada tela usa a sua.
                    </p>

                    <button type="button" onClick={() => {
                      setAppearanceScope("Fundos");
                      navigation.change("aparencia");
                    }} className="min-h-11 text-left text-sm font-medium text-primary underline underline-offset-4">
                      Alterar fundo sem imagem
                    </button>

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
                  disabled={restaurantIsBlocked || togglingBanner}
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

              <div className="space-y-4 sm:max-h-[720px] sm:overflow-y-auto sm:pr-2 [scrollbar-color:var(--primary)_transparent] [scrollbar-width:thin]">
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

                      <div className="flex flex-wrap gap-2">
                        <Button type="button" variant="outline" size="sm" disabled={restaurantIsBlocked || togglingBanner}
                          onClick={() => openEditBannerModal(banner)}>Editar banner</Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={restaurantIsBlocked || togglingBanner}
                          onClick={() => handleOpenDeleteBanner(banner)}
                          className="w-full border-sv-danger-border bg-sv-danger-soft text-sv-danger-text sm:w-auto"
                        >
                          <Trash2 size={15} />
                          Excluir banner
                        </Button>
                      </div>
                    </div>
                    <div className="grid gap-4 p-4 sm:grid-cols-2">
                      {(hasTwoImages(banner) ? ["desktop", "mobile"] as const : ["both"] as const).map(device => {
                        const shared = device === "both";
                        const mobile = device === "mobile";
                        const active = shared ? banner.desktop_is_active || banner.mobile_is_active :
                          mobile ? banner.mobile_is_active : banner.desktop_is_active;
                        const label = shared ? "Computador e celular" : mobile ? "Celular" : "Computador";
                        const Icon = mobile ? Smartphone : Monitor;
                        return (
                          <div key={device} className="min-w-0 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="flex items-center gap-2 text-sm font-medium">
                                <Icon size={18} className="text-primary" aria-hidden="true" />{label}
                              </span>
                              <div className="flex items-center gap-2">
                                <Switch checked={active} disabled={restaurantIsBlocked || togglingBanner}
                                  aria-label={"Exibir banner " + (index + 1) + " em " + label}
                                  onCheckedChange={value => toggleBanner(banner, device, value)} />
                                <span className="text-xs text-muted-foreground">{active ? "Ativo" : "Inativo"}</span>
                              </div>
                            </div>
                            <img src={mobile ? banner.mobile_image_url ?? banner.image_url : banner.image_url}
                              alt={"Banner " + (index + 1) + " — " + label}
                              className={`w-full rounded-xl border border-border bg-muted object-cover ${mobile ? "aspect-[8/3]" : "aspect-[4/1]"}`} />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* CONTATO */}
            <div hidden={section !== "contato"} className="sv-surface sv-card">
              <div className="mb-5 flex items-start gap-2 sm:mb-6">
                <Phone className="mt-0.5 h-5 w-5 text-primary" />

                <div>
                  <h2 className="sv-section-title">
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
                  <Label htmlFor="restaurant-whatsapp">WhatsApp do restaurante</Label>

                  <div className="relative mt-2">
                    <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                    <Input
                      id="restaurant-whatsapp"
                      maxLength={20}
                      type="tel"
                      value={whatsapp}
                      disabled={restaurantIsBlocked || loadingContact}
                      onChange={(event) => setWhatsapp(event.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="restaurant-phone">Telefone</Label>

                  <div className="relative mt-2">
                    <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                    <Input
                      id="restaurant-phone"
                      maxLength={20}
                      type="tel"
                      value={phone}
                      disabled={restaurantIsBlocked || loadingContact}
                      onChange={(event) => setPhone(event.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="restaurant-address">Endereço</Label>

                  <div className="relative mt-2">
                    <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                    <Input
                      id="restaurant-address"
                      maxLength={200}
                      value={address}
                      disabled={restaurantIsBlocked || loadingContact}
                      onChange={(event) => setAddress(event.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="restaurant-openingHours">Horário de funcionamento</Label>

                  <div className="relative mt-2">
                    <Clock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                    <Input
                      id="restaurant-openingHours"
                      maxLength={150}
                      value={openingHours}
                      disabled={restaurantIsBlocked || loadingContact}
                      onChange={(event) => setOpeningHours(event.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-center sm:justify-start">
                <Button
                  onClick={handleSaveContactData}
                  disabled={loadingContact || loadingRestaurant || restaurantIsBlocked}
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
          if (!open && !savingBanner && !isUploading) {
            closeBannerModal();
          }
        }}
      >
        <DialogContent width="wide">
          {/* CABEÇALHO */}
          <DialogHeader>
            <DialogTitle>
              {modalTitle}
            </DialogTitle>

            <DialogDescription className="max-w-2xl">
              {modalDescription}
            </DialogDescription>
          </DialogHeader>

          {/* CONTEÚDO COM SCROLL */}
          <DialogBody>
            <div className="space-y-7">
              <p className="text-sm text-muted-foreground">
                A imagem preenche a largura da tela e pode sofrer cortes. Centralize textos e deixe a parte inferior esquerda livre para o logo.
              </p>
              <div className="grid gap-4 md:grid-cols-2">
                <BannerImageField label="Computador" url={bannerImageUrl} fallback={bannerMobileImageUrl}
                  busy={isUploading || savingBanner} uploading={bannerUploading}
                  onUpload={handleBannerFileChange} onRemove={() => setBannerImageUrl("")} />
                <BannerImageField label="Celular" url={bannerMobileImageUrl} fallback={bannerImageUrl}
                  busy={isUploading || savingBanner} uploading={bannerMobileUploading}
                  onUpload={handleBannerMobileFileChange} onRemove={() => setBannerMobileImageUrl("")} />
              </div>

              <div className="rounded-2xl border border-border bg-background p-4">
                <WeekdayPicker value={bannerAvailableWeekdays} onChange={setBannerAvailableWeekdays}
                  disabled={savingBanner || isUploading} description="Os dias selecionados valem para as duas versões do banner." />
              </div>
            </div>
          </DialogBody>
          <DialogFooter>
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
                  (!bannerImageUrl && !bannerMobileImageUrl) ||
                  bannerAvailableWeekdays.length === 0
                }
                className="h-11 w-full rounded-xl px-5 sm:w-auto"
              >
                <Save size={16} />

                {savingBanner
                  ? "Salvando..."
                  : !selectedBanner
                    ? "Cadastrar banner"
                    : "Salvar alterações"}
              </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteBannerOpen}
        onOpenChange={open => {
          setDeleteBannerOpen(open);
          if (!open && !deletingBanner) setSelectedBanner(null);
        }}
        title="Excluir banner"
        description="Tem certeza de que deseja excluir este banner? As versões desktop e mobile serão removidas juntas."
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