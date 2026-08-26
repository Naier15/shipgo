import {
  Anchor,
  Barrel,
  Boxes,
  BrickWall,
  CircleHelp,
  Handshake,
  Package,
  Radio,
  Sailboat,
  Search,
  Ship,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export const CATEGORY_ICON_BY_ID: Record<number, LucideIcon> = {
  1: Anchor, // Бункеровка
  2: Handshake, // Услуги специалистов
  3: Wrench, // Ремонт
  4: Barrel, // Танки
  5: Radio, // Радио
  6: Search, // Сюрвей
  7: Sailboat, // Маломерные суда
  8: Package, // Запчасти
  9: Ship, // Рейдовые катера
  10: BrickWall, // Причальные стенки
  11: Boxes, // Судовое снабжение
};

export const DEFAULT_CATEGORY_ICON = CircleHelp;
