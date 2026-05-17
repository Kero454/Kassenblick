export interface Profile {
  id: string;
  username: string;
  created_at: string;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  icon: string;
  color: string;
  created_at: string;
}

export interface Expense {
  id: string;
  user_id: string;
  category_id: string;
  amount: number;
  description: string;
  place: string;
  date: string;
  created_at: string;
  category?: Category;
}

export interface Budget {
  id: string;
  user_id: string;
  category_id: string;
  amount: number;
  period: "weekly" | "monthly";
  month_year?: string;
  week_year?: string;
  created_at: string;
  category?: Category;
}

export interface SpendingSummary {
  category_id: string;
  category_name: string;
  category_color: string;
  category_icon: string;
  total_spent: number;
  budget_amount: number;
  budget_period: string;
}

export const DEFAULT_CATEGORIES = [
  { name: "Housing", icon: "Home", color: "#6366f1" },
  { name: "Transportation", icon: "Car", color: "#f59e0b" },
  { name: "Groceries", icon: "ShoppingCart", color: "#10b981" },
  { name: "Dining Out", icon: "UtensilsCrossed", color: "#ef4444" },
  { name: "Entertainment", icon: "Gamepad2", color: "#8b5cf6" },
  { name: "Shopping", icon: "ShoppingBag", color: "#ec4899" },
  { name: "Health", icon: "Heart", color: "#14b8a6" },
  { name: "Utilities", icon: "Zap", color: "#f97316" },
  { name: "Subscriptions", icon: "CreditCard", color: "#6b7280" },
  { name: "Education", icon: "GraduationCap", color: "#3b82f6" },
  { name: "Personal Care", icon: "Sparkles", color: "#d946ef" },
  { name: "Other", icon: "MoreHorizontal", color: "#78716c" },
];
