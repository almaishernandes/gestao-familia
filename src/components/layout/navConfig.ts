import {
  LayoutDashboard,
  Radar,
  ShoppingCart,
  Salad,
  HeartPulse,
  Plane,
  Wallet,
  Rss,
  CalendarDays,
  FolderLock,
  TreePine,
  type LucideIcon,
} from "lucide-react";
import type { ModuleKey } from "@/types/domain";

export interface NavItem {
  key: ModuleKey;
  label: string;
  icon: LucideIcon;
  /** Quando presente, o item abre esse link externo em vez de trocar de módulo interno. */
  href?: string;
}

export const NAV_ITEMS: NavItem[] = [
  { key: "dashboard", label: "Início", icon: LayoutDashboard },
  { key: "crm", label: "CRM da família", icon: Radar },
  { key: "feed", label: "Mural", icon: Rss },
  { key: "calendario", label: "Agenda", icon: CalendarDays },
  { key: "compras", label: "Compras", icon: ShoppingCart },
  { key: "nutricao", label: "Dieta da Família", icon: Salad },
  { key: "saude", label: "Saúde da Família", icon: HeartPulse },
  { key: "viagens", label: "Viagens da Família", icon: Plane },
  { key: "financas", label: "Finanças da Família", icon: Wallet },
  { key: "documentos", label: "Documentos da Família", icon: FolderLock },
  {
    key: "genealogia",
    label: "Genealogia da Família",
    icon: TreePine,
    href: "https://genograma.institutohernandes.com.br",
  },
];

// Itens fixos na barra inferior mobile — os demais ficam atrás do botão "Mais"
export const MOBILE_TAB_KEYS: ModuleKey[] = ["dashboard", "feed", "calendario", "compras"];
