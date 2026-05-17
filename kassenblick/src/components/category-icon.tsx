"use client";

import {
  Home, Car, ShoppingCart, UtensilsCrossed, Gamepad2,
  ShoppingBag, Heart, Zap, CreditCard, GraduationCap,
  Sparkles, MoreHorizontal, type LucideProps,
} from "lucide-react";

const iconMap: Record<string, React.ComponentType<LucideProps>> = {
  Home, Car, ShoppingCart, UtensilsCrossed, Gamepad2,
  ShoppingBag, Heart, Zap, CreditCard, GraduationCap,
  Sparkles, MoreHorizontal,
};

interface CategoryIconProps extends LucideProps {
  iconName: string;
}

export function CategoryIcon({ iconName, ...props }: CategoryIconProps) {
  const Icon = iconMap[iconName] || MoreHorizontal;
  return <Icon {...props} />;
}

export const availableIcons = Object.keys(iconMap);
