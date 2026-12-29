"use client";

import Link from "next/link";
import { Settings } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export function MasterTopbar() {
  const { user } = useAuth();
  const name = user?.name?.trim() || user?.email?.trim() || "Conta Master";

  const account = (
    <>
      <span className="sv-master-avatar" aria-hidden="true">
        {Array.from(name)[0]?.toLocaleUpperCase("pt-BR")}
      </span>
      <span className="min-w-0">
        <span className="sv-master-account-name block truncate">{name}</span>
        <span className="sv-caption block">Administrador Serviu</span>
      </span>
    </>
  );

  return (
    <header className="sv-master-topbar">
      <div className="sv-master-topbar-inner">
        <Link href="/master" className="sv-master-account lg:hidden"
          title="Início do painel" aria-label={`Início do painel de ${name}`}>
          {account}
        </Link>
        <Link href="/master/configuracoes" className="sv-master-account hidden lg:flex"
          title="Configurações da conta" aria-label={`Configurações da conta de ${name}`}>
          {account}
          <Settings size={18} className="shrink-0 text-muted-foreground" aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}
