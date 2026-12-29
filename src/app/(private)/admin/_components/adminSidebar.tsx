"use client";

import { useEffect, useState } from "react";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  BookOpen,
  ChevronDown,
  CreditCard,
  ExternalLink,
  Folder,
  LayoutDashboard,
  LinkIcon,
  LogOut,
  Menu,
  Settings,
  ShoppingBag,
  Store,
  X,
} from "lucide-react";

import { menuSections, settingsSections, sectionHref, type MenuNavigation } from "../cardapio/sections";
import { useLogout } from "@/hooks/useLogout";

import {
  getSelectedRestaurant,
  type Restaurant,
} from "@/services/restaurantService";

const menuItems = [
  {
    label: "Dashboard",
    href: "/admin",
    icon: LayoutDashboard,
  },
  {
  label: "Meus Restaurantes",
  href: "/admin/restaurantes",
    icon: Store,
  },
  {
    label: "Cardápio",
    href: "/admin/cardapio",
    icon: BookOpen,
  },
  {
    label: "Categorias",
    href: "/admin/categorias",
    icon: Folder,
  },
  {
    label: "Produtos",
    href: "/admin/produtos",
    icon: ShoppingBag,
  },
  {
    label: "Link & QR Code",
    href: "/admin/link",
    icon: LinkIcon,
  },
  {
    label: "Assinatura",
    href: "/admin/assinatura",
    icon: CreditCard,
  },
  {
    label: "Configurações",
    href: "/admin/configuracoes",
    icon: Settings,
  },

];

type SidebarContentProps = {
  menuNavigation?: MenuNavigation;
  pathname: string;
  restaurant: Restaurant | null;
  logoutLoading: boolean;
  mobile?: boolean;
  onCloseMobile: () => void;
  onLogout: () => Promise<void>;
};

function SidebarContent({
  menuNavigation,
  pathname,
  restaurant,
  logoutLoading,
  mobile = false,
  onCloseMobile,
  onLogout,
}: SidebarContentProps) {
  const [expandedGroup, setExpandedGroup] = useState<string | null>(pathname);
  const publicMenuHref = restaurant
    ? `/cardapio/${restaurant.id}/${restaurant.slug}`
    : null;

  const publicMenuLabel = restaurant
    ? `serviu.com.br/cardapio/${restaurant.id}/${restaurant.slug}`
    : "Nenhum restaurante selecionado";

  const logo = (
    <Image
      src="/logo.png"
      alt="Serviu"
      width={150}
      height={60}
      priority
      className="h-auto w-[142px] object-contain"
    />
  );

  function isItemActive(href: string) {
    if (href === "/admin") {
      return pathname === "/admin";
    }

    return pathname.startsWith(href);
  }

  return (
    <>
      {/* LOGO */}
      <div className="flex h-[72px] shrink-0 items-center justify-between px-2">
        <Link href="/admin" aria-label="Serviu — início do painel" onClick={onCloseMobile}
          className="flex min-h-11 items-center rounded-lg focus-visible:outline-2 focus-visible:outline-primary">
          {logo}
        </Link>

        {mobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground"
            aria-label="Fechar menu"
          >
            <X size={21} />
          </button>
        )}
      </div>

      {/* MENU */}
      <nav className="mt-5 flex flex-1 flex-col gap-1.5 overflow-y-auto [@media(max-height:480px)]:flex-none">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const active =
            isItemActive(item.href);

          const sections = item.href === "/admin/cardapio" ? menuSections :
            item.href === "/admin/configuracoes" ? settingsSections : null;
          if (sections) {
            const submenuId = item.href.split("/").pop() + (mobile ? "-submenu-mobile" : "-submenu-desktop");
            const parentClass = "flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-colors";
            const expanded = expandedGroup === item.href;
            return (
              <div key={item.href} className="shrink-0">
                <button type="button" aria-expanded={expanded} aria-controls={submenuId}
                  onClick={() => setExpandedGroup(current => current === item.href ? null : item.href)}
                  className={parentClass + (active
                    ? " bg-primary text-primary-foreground shadow-sm"
                    : " text-muted-foreground hover:bg-brand-soft hover:text-brand-soft-foreground")}>
                  <Icon size={18} aria-hidden="true" />
                  {item.label}
                  <ChevronDown size={16} aria-hidden="true"
                    className={expanded ? "ml-auto rotate-180" : "ml-auto"} />
                </button>
                <ul id={submenuId} hidden={!expanded} className="ml-5 mt-1.5 space-y-1 border-l border-border pl-2">
                  {sections.map(({ id, label }) => (
                    <li key={id}>
                      <Link href={sectionHref(id, item.href)}
                        aria-current={active && menuNavigation?.section === id ? "page" : undefined}
                        className="flex min-h-10 items-center rounded-lg px-3 py-2 text-sm leading-snug text-muted-foreground hover:bg-muted aria-[current=page]:bg-brand-soft aria-[current=page]:font-semibold aria-[current=page]:text-brand-soft-foreground"
                        onClick={event => {
                          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                          if (menuNavigation && pathname === item.href) {
                            event.preventDefault();
                            menuNavigation.change(id);
                          }
                          onCloseMobile();
                        }}>
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onCloseMobile}
              className={`group flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-all ${
                active
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-brand-soft hover:text-brand-soft-foreground"
              }`}
            >
              <Icon
                size={18}
                strokeWidth={2}
                className={
                  active
                    ? "text-white"
                    : "transition-colors group-hover:text-primary"
                }
              />

              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* RODAPÉ */}
      <div className="shrink-0 space-y-3 border-t border-sidebar-border pt-4 pb-[env(safe-area-inset-bottom)]">
        <div className="rounded-2xl border border-sidebar-border bg-muted/60 p-4">
          <div className="mb-2 flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-soft text-primary">
              <ExternalLink size={14} />
            </div>

            <span className="text-xs font-semibold text-sidebar-foreground">
              Seu cardápio online
            </span>
          </div>

          {publicMenuHref ? (
            <Link
              href={publicMenuHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onCloseMobile}
              className="group flex items-center justify-between gap-2"
            >
              <span className="truncate text-xs font-medium text-primary">
                {publicMenuLabel}
              </span>

              <ExternalLink
                size={13}
                className="shrink-0 text-primary transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </Link>
          ) : (
            <p className="text-xs text-muted-foreground">
              {publicMenuLabel}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onLogout}
          disabled={logoutLoading}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium text-muted-foreground transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <LogOut size={18} />

          {logoutLoading
            ? "Saindo..."
            : "Sair"}
        </button>
      </div>
    </>
  );
}

export default function AdminSidebar({ menuNavigation, currentRestaurant }: {
  menuNavigation?: MenuNavigation;
  currentRestaurant?: Restaurant;
} = {}) {
  const pathname = usePathname();

  const {
    loading: logoutLoading,
    handleLogout,
  } = useLogout();

  const [restaurant, setRestaurant] =
    useState<Restaurant | null>(null);

  const [mobileOpen, setMobileOpen] =
    useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      setRestaurant(
        getSelectedRestaurant(),
      );
    });
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) {
      return;
    }

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow =
      "hidden";

    return () => {
      document.body.style.overflow =
        previousOverflow;
    };
  }, [mobileOpen]);

  async function handleSidebarLogout() {
    setMobileOpen(false);
    await handleLogout();
  }

  const closeMobileMenu = () => {
    setMobileOpen(false);
  };

  return (
    <>
      {/* DESKTOP */}
      <aside className="fixed left-0 top-0 z-40 hidden h-dvh w-64 overflow-y-auto flex-col border-r border-sidebar-border bg-sidebar px-4 py-5 lg:flex">
        <SidebarContent
          key={pathname}
          pathname={pathname}
          restaurant={currentRestaurant ?? restaurant}
          menuNavigation={menuNavigation}
          logoutLoading={logoutLoading}
          onCloseMobile={closeMobileMenu}
          onLogout={handleSidebarLogout}
        />
      </aside>

      {/* TOPO MOBILE / TABLET */}
      <header className="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-sidebar-border bg-sidebar/95 px-4 backdrop-blur lg:hidden">
        <Link href="/admin" aria-label="Serviu — início do painel"
          className="flex min-h-11 items-center rounded-lg focus-visible:outline-2 focus-visible:outline-primary">
          <Image
            src="/logo.png"
            alt="Serviu"
            width={120}
            height={48}
            priority
            className="h-auto w-[112px] object-contain"
          />
        </Link>

        <button
          type="button"
          onClick={() =>
            setMobileOpen(true)
          }
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-background text-foreground shadow-sm transition hover:bg-muted"
          aria-label="Abrir menu"
          aria-expanded={mobileOpen}
        >
          <Menu size={21} />
        </button>
      </header>

      {/* FUNDO ESCURO */}
      <button
        type="button"
        aria-label="Fechar menu"
        tabIndex={mobileOpen ? 0 : -1}
        onClick={closeMobileMenu}
        className={`fixed inset-0 z-50 bg-black/45 backdrop-blur-[1px] transition-opacity duration-200 lg:hidden ${
          mobileOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
      />

      {/* DRAWER MOBILE */}
      <aside
        className={`fixed inset-y-0 left-0 z-[60] flex w-[min(86vw,320px)] flex-col overflow-y-auto overscroll-contain border-r border-sidebar-border bg-sidebar px-4 py-4 shadow-2xl transition-transform duration-200 ease-out lg:hidden ${
          mobileOpen
            ? "translate-x-0"
            : "-translate-x-full"
        }`}
        aria-hidden={!mobileOpen}
        inert={!mobileOpen}
      >
        <SidebarContent
          key={mobileOpen ? pathname : "closed"}
          pathname={pathname}
          restaurant={currentRestaurant ?? restaurant}
          menuNavigation={menuNavigation}
          logoutLoading={logoutLoading}
          mobile
          onCloseMobile={closeMobileMenu}
          onLogout={handleSidebarLogout}
        />
      </aside>
    </>
  );
}
