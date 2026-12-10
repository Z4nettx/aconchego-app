import {
  CreditCard,
  Droplet,
  Flame,
  HeartPulse,
  House,
  Receipt,
  ShoppingCart,
  Wifi,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';

import type { Categoria } from './organizar';

/** Ícone de cada tipo de conta (RN-73). Decorativo: o nome do tipo vem sempre escrito ao lado. */
export const ICONE_CATEGORIA: Record<Categoria, LucideIcon> = {
  luz: Zap,
  agua: Droplet,
  gas: Flame,
  telefone_internet: Wifi,
  cartao: CreditCard,
  mercado: ShoppingCart,
  moradia: House,
  saude: HeartPulse,
  outros: Receipt,
};
