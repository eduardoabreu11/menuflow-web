export const menuSections = [
  { id: "dados", label: "Dados do restaurante" },
  { id: "banners", label: "Banners do cardápio" },
  { id: "contato", label: "Contato e localização" },
  { id: "aparencia", label: "Aparência do cardápio" },
] as const;

export const settingsSections = [
  { id: "dados", label: "Dados da conta" },
  { id: "seguranca", label: "Segurança" },
] as const;

export type MenuSection = (typeof menuSections)[number]["id"];
export type SettingsSection = (typeof settingsSections)[number]["id"];
export type AdminSection = MenuSection | SettingsSection;
export type SectionLink = { id: AdminSection; label: string };
export type MenuNavigation = {
  section: AdminSection;
  change: (section: AdminSection) => void;
};

export function settingsSection(value: string | null): SettingsSection {
  return settingsSections.find(item => item.id === value)?.id ?? "dados";
}

export function menuSection(value: string | null): MenuSection {
  return menuSections.find(item => item.id === value)?.id ?? "dados";
}

export function sectionHref(section: AdminSection, path = "/admin/cardapio") {
  return path + "?secao=" + section;
}
