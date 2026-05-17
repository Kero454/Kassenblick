"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { CategoryIcon } from "@/components/category-icon";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { formatCurrency, getMonthYear } from "@/lib/utils";
import { useLanguage } from "@/lib/language-context";
import type { Category, Budget, Expense } from "@/lib/types";
import { PiggyBank, Plus, Pencil, Trash2 } from "lucide-react";

export default function BudgetsPage() {
  const supabase = createClient();
  const { t } = useLanguage();
  const [categories, setCategories] = useState<Category[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    category_id: "",
    amount: "",
    period: "monthly" as "weekly" | "monthly",
  });

  const currentMonth = getMonthYear();

  const loadData = useCallback(async () => {
    const startOfMonth = `${currentMonth}-01`;
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + 1);
    endDate.setDate(0);
    const endOfMonth = endDate.toISOString().split("T")[0];

    const now = new Date();
    const dayOfWeek = now.getDay();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - ((dayOfWeek + 6) % 7));
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);

    const [catRes, budRes, expMonthRes] = await Promise.all([
      supabase.from("categories").select("*").order("name"),
      supabase.from("budgets").select("*, category:categories(*)"),
      supabase
        .from("expenses")
        .select("*, category:categories(*)")
        .gte("date", startOfMonth)
        .lte("date", endOfMonth),
    ]);

    if (catRes.data) setCategories(catRes.data);
    if (budRes.data) setBudgets(budRes.data);
    if (expMonthRes.data) setExpenses(expMonthRes.data);
    setLoading(false);
  }, [currentMonth, supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openEdit(budget: Budget) {
    setEditingBudget(budget);
    setForm({
      category_id: budget.category_id,
      amount: String(budget.amount),
      period: budget.period,
    });
    setDialogOpen(true);
  }

  function openCreate() {
    setEditingBudget(null);
    setForm({ category_id: "", amount: "", period: "monthly" });
    setDialogOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;

    if (editingBudget) {
      await supabase
        .from("budgets")
        .update({ amount: parseFloat(form.amount), period: form.period })
        .eq("id", editingBudget.id);
    } else {
      await supabase.from("budgets").insert({
        user_id: userData.user.id,
        category_id: form.category_id,
        amount: parseFloat(form.amount),
        period: form.period,
      });
    }

    setSaving(false);
    setDialogOpen(false);
    loadData();
  }

  async function handleDelete(id: string) {
    await supabase.from("budgets").delete().eq("id", id);
    setBudgets((prev) => prev.filter((b) => b.id !== id));
  }

  function getSpentForCategory(categoryId: string, period: "weekly" | "monthly") {
    let filtered = expenses.filter((e) => e.category_id === categoryId);

    if (period === "weekly") {
      const now = new Date();
      const dayOfWeek = now.getDay();
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - ((dayOfWeek + 6) % 7));
      const startStr = startOfWeek.toISOString().split("T")[0];
      filtered = filtered.filter((e) => e.date >= startStr);
    }

    return filtered.reduce((sum, e) => sum + Number(e.amount), 0);
  }

  const monthlyBudgets = budgets.filter((b) => b.period === "monthly");
  const weeklyBudgets = budgets.filter((b) => b.period === "weekly");

  const existingCategoryIds = budgets.map((b) => `${b.category_id}-${b.period}`);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  function BudgetCard({ budget }: { budget: Budget }) {
    const spent = getSpentForCategory(budget.category_id, budget.period);
    const pct = Number(budget.amount) > 0 ? (spent / Number(budget.amount)) * 100 : 0;
    const over = pct > 100;
    const remaining = Math.max(Number(budget.amount) - spent, 0);
    const cat = budget.category;

    return (
      <Card className="group relative overflow-hidden">
        <CardContent className="p-5">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div
                className="h-10 w-10 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: (cat?.color || "#6b7280") + "20" }}
              >
                <CategoryIcon
                  iconName={cat?.icon || "MoreHorizontal"}
                  className="h-5 w-5"
                  style={{ color: cat?.color || "#6b7280" }}
                />
              </div>
              <div>
                <p className="font-semibold text-sm">{cat?.name || "Unknown"}</p>
                <p className="text-xs text-muted-foreground capitalize">{budget.period}</p>
              </div>
            </div>
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => openEdit(budget)}
                className="h-8 w-8 rounded-md flex items-center justify-center hover:bg-muted transition-colors cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
              <button
                onClick={() => handleDelete(budget.id)}
                className="h-8 w-8 rounded-md flex items-center justify-center hover:bg-destructive/10 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5 text-destructive" />
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className={over ? "text-destructive font-semibold" : "text-muted-foreground"}>
                {formatCurrency(spent)} {t("bud_spent")}
              </span>
              <span className="text-muted-foreground">
                {formatCurrency(Number(budget.amount))}
              </span>
            </div>
            <Progress
              value={pct}
              indicatorColor={over ? "var(--destructive)" : cat?.color || "var(--primary)"}
            />
            <p className="text-xs text-muted-foreground">
              {over
                ? `${formatCurrency(spent - Number(budget.amount))} ${t("bud_over")}`
                : `${formatCurrency(remaining)} ${t("bud_remaining")}`}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t("bud_title")}</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {t("bud_subtitle")}
          </p>
        </div>
        <Button onClick={openCreate} className="w-full sm:w-auto">
          <Plus className="h-4 w-4" />
          {t("bud_set")}
        </Button>
      </div>

      <Tabs defaultValue="monthly">
        <TabsList>
          <TabsTrigger value="monthly">{t("period_monthly")}</TabsTrigger>
          <TabsTrigger value="weekly">{t("period_weekly")}</TabsTrigger>
        </TabsList>

        <TabsContent value="monthly">
          {monthlyBudgets.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {monthlyBudgets.map((b) => (
                <BudgetCard key={b.id} budget={b} />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="py-16 text-center">
                <PiggyBank className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">{t("bud_no_budgets")}</p>
                <Button variant="outline" className="mt-4" onClick={openCreate}>
                  <Plus className="h-4 w-4" /> {t("bud_set")}
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="weekly">
          {weeklyBudgets.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {weeklyBudgets.map((b) => (
                <BudgetCard key={b.id} budget={b} />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="py-16 text-center">
                <PiggyBank className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">{t("bud_no_budgets")}</p>
                <Button variant="outline" className="mt-4" onClick={openCreate}>
                  <Plus className="h-4 w-4" /> {t("bud_set")}
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingBudget ? t("bud_edit_title") : t("bud_add_title")}</DialogTitle>
            <DialogDescription>
              {editingBudget
                ? t("bud_edit_title")
                : t("bud_subtitle")}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            {!editingBudget && (
              <div className="space-y-2">
                <Label>{t("bud_category")}</Label>
                <Select
                  value={form.category_id}
                  onValueChange={(val) => setForm({ ...form, category_id: val })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t("bud_select_category")} />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        <div className="flex items-center gap-2">
                          <div
                            className="h-4 w-4 rounded-full"
                            style={{ backgroundColor: cat.color }}
                          />
                          {cat.name}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="budget-amount">{t("bud_amount")} (€)</Label>
              <Input
                id="budget-amount"
                type="number"
                step="0.01"
                min="1"
                placeholder="500.00"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>{t("bud_period")}</Label>
              <Select
                value={form.period}
                onValueChange={(val: "weekly" | "monthly") =>
                  setForm({ ...form, period: val })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">{t("period_monthly")}</SelectItem>
                  <SelectItem value="weekly">{t("period_weekly")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={saving || (!editingBudget && !form.category_id)}
            >
              {saving ? t("common_loading") : editingBudget ? t("common_save") : t("bud_set")}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
