"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

import {
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu, X,
  Settings,
  Store,
  Users,
  Wallet,
  UtensilsCrossed,
} from "lucide-react";

import { useLogout } from "@/hooks/useLogout";

const menuItems = [
  {
    label: "Dashboard",
    href: "/master",
    icon: LayoutDashboard,
  },
  {
    label: "Restaurantes",
    href: "/master/restaurantes",
    icon: Store,
  },
  {
    label: "Usuários",
    href: "/master/usuarios",
    icon: Users,
  },
  {
    label: "Planos",
    href: "/master/planos",
    icon: CreditCard,
  },
  {
    label: "Financeiro",
    href: "/master/financeiro",
    icon: Wallet,
  },
  {
    label: "Configurações",
    href: "/master/configuracoes",
    icon: Settings,
  },
];

export function MasterSidebar() {
  const pathname = usePathname();
  const { loading: logoutLoading, handleLogout } = useLogout();
  const [expanded, setExpanded] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => { setExpanded(false); }, [pathname]);

  return (
    <aside className="sv-master-sidebar" onKeyDown={(event) => {
      if (expanded && event.key === "Escape") {
        setExpanded(false);
        toggle.current?.focus();
      }
    }}>
      <div className="sv-master-brand">
        <Link href="/master" onClick={() => setExpanded(false)}>
          <span className="sv-master-avatar"><UtensilsCrossed size={20} aria-hidden="true" /></span>
          <span>Serviu<span className="sv-caption block">Painel Master</span></span>
        </Link>
        <button ref={toggle} type="button" className="sv-master-toggle"
          aria-expanded={expanded} aria-controls="master-navigation"
          aria-label={expanded ? "Fechar menu" : "Abrir menu"}
          onClick={() => setExpanded(!expanded)}>
          {expanded ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      <nav className="sv-master-nav" id="master-navigation" aria-label="Painel Master" data-expanded={expanded}>
        <ul>
          {menuItems.map(({ label, href, icon: Icon }) => {
            const active = pathname === href || (href !== "/master" && pathname.startsWith(href + "/"));
            return (
              <li key={href}>
                <Link href={href} aria-current={active ? "page" : undefined}
                  className="sv-master-nav-link" onClick={() => setExpanded(false)}>
                  <Icon size={18} aria-hidden="true" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
        <button type="button" className="sv-master-nav-link" onClick={handleLogout} disabled={logoutLoading}>
          <LogOut size={18} aria-hidden="true" />
          {logoutLoading ? "Saindo…" : "Sair"}
        </button>
      </nav>
    </aside>
  );
}
