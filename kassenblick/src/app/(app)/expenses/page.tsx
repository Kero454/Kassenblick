"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CategoryIcon } from "@/components/category-icon";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { formatCurrency, getMonthYear } from "@/lib/utils";
import { useLanguage } from "@/lib/language-context";
import type { Category, Expense, Budget } from "@/lib/types";
import { Plus, Trash2, Search, Filter, AlertTriangle } from "lucide-react";

export default function ExpensesPage() {
  const supabase = createClient();
  const { t, locale } = useLanguage();
  const [categories, setCategories] = useState<Category[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [overBudgetWarning, setOverBudgetWarning] = useState(false);

  const [form, setForm] = useState({
    amount: "",
    description: "",
    place: "",
    category_id: "",
    date: new Date().toISOString().split("T")[0],
  });

  const loadData = useCallback(async () => {
    const [catRes, expRes, budRes] = await Promise.all([
      supabase.from("categories").select("*").order("name"),
      supabase
        .from("expenses")
        .select("*, category:categories(*)")
        .order("date", { ascending: false })
        .limit(200),
      supabase.from("budgets").select("*"),
    ]);
    if (catRes.data) setCategories(catRes.data);
    if (expRes.data) setExpenses(expRes.data);
    if (budRes.data) setBudgets(budRes.data);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function checkOverBudget() {
    if (!form.category_id || !form.amount) {
      setOverBudgetWarning(false);
      return;
    }
    const budget = budgets.find(
      (b) => b.category_id === form.category_id && b.period === "monthly"
    );
    if (!budget) {
      setOverBudgetWarning(false);
      return;
    }
    const currentMonth = getMonthYear();
    const monthExpenses = expenses
      .filter((e) => e.category_id === form.category_id && e.date.startsWith(currentMonth))
      .reduce((sum, e) => sum + Number(e.amount), 0);
    const newTotal = monthExpenses + parseFloat(form.amount || "0");
    setOverBudgetWarning(newTotal > Number(budget.amount));
  }

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;

    const { error } = await supabase.from("expenses").insert({
      user_id: userData.user.id,
      category_id: form.category_id,
      amount: parseFloat(form.amount),
      description: form.description,
      place: form.place,
      date: form.date,
    });

    if (!error) {
      setForm({
        amount: "",
        description: "",
        place: "",
        category_id: "",
        date: new Date().toISOString().split("T")[0],
      });
      setOverBudgetWarning(false);
      setDialogOpen(false);
      loadData();
    }
    setSaving(false);
  }

  async function handleDelete(id: string) {
    await supabase.from("expenses").delete().eq("id", id);
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  }

  const filtered = expenses.filter((exp) => {
    const matchesSearch =
      !searchQuery ||
      exp.place?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      exp.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      exp.category?.name?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      filterCategory === "all" || exp.category_id === filterCategory;
    return matchesSearch && matchesCategory;
  });

  const groupedByDate: Record<string, Expense[]> = {};
  filtered.forEach((exp) => {
    const d = exp.date;
    if (!groupedByDate[d]) groupedByDate[d] = [];
    groupedByDate[d].push(exp);
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t("exp_title")}</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {t("exp_subtitle")}
          </p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="w-full sm:w-auto">
              <Plus className="h-4 w-4" />
              {t("exp_add")}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("exp_add_title")}</DialogTitle>
              <DialogDescription>
                {t("exp_add_desc")}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddExpense} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="amount">{t("exp_amount")} (€)</Label>
                  <Input
                    id="amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="0.00"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="date">{t("exp_date")}</Label>
                  <Input
                    id="date"
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="place">{t("exp_place")}</Label>
                <Input
                  id="place"
                  placeholder={t("exp_place_placeholder")}
                  value={form.place}
                  onChange={(e) => setForm({ ...form, place: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">{t("exp_description")}</Label>
                <Input
                  id="description"
                  placeholder={t("exp_desc_placeholder")}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label>{t("exp_category")}</Label>
                <Select
                  value={form.category_id}
                  onValueChange={(val) => {
                    setForm({ ...form, category_id: val });
                    setTimeout(checkOverBudget, 0);
                  }}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t("exp_select_category")} />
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

              {overBudgetWarning && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <p className="text-sm text-amber-700">{t("exp_over_budget_warning")}</p>
                </div>
              )}

              <Button type="submit" className="w-full" disabled={saving || !form.category_id}>
                {saving ? t("common_loading") : overBudgetWarning ? t("exp_over_budget_continue") : t("exp_add")}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t("exp_search_placeholder")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={filterCategory} onValueChange={setFilterCategory}>
          <SelectTrigger className="w-full sm:w-48">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("common_all")}</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat.id} value={cat.id}>
                {cat.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Expenses List */}
      {Object.keys(groupedByDate).length > 0 ? (
        Object.entries(groupedByDate).map(([date, exps]) => (
          <div key={date} className="space-y-2">
            <h3 className="text-sm font-semibold text-muted-foreground sticky top-0 bg-background py-1">
              {new Date(date + "T00:00:00").toLocaleDateString(locale === "de" ? "de-DE" : "en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </h3>
            <Card>
              <CardContent className="p-0 divide-y">
                {exps.map((exp) => (
                  <div
                    key={exp.id}
                    className="flex items-center justify-between px-4 py-3 hover:bg-muted/50 transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="h-10 w-10 rounded-lg flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: (exp.category?.color || "#6b7280") + "20",
                        }}
                      >
                        <CategoryIcon
                          iconName={exp.category?.icon || "MoreHorizontal"}
                          className="h-5 w-5"
                          style={{ color: exp.category?.color || "#6b7280" }}
                        />
                      </div>
                      <div>
                        <p className="text-sm font-medium">
                          {exp.place || exp.description || "Expense"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {exp.category?.name}
                          {exp.description && exp.place ? ` — ${exp.description}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-destructive">
                        -{formatCurrency(Number(exp.amount))}
                      </span>
                      <button
                        onClick={() => handleDelete(exp.id)}
                        className="opacity-0 group-hover:opacity-100 h-8 w-8 rounded-md flex items-center justify-center hover:bg-destructive/10 transition-all cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        ))
      ) : (
        <Card>
          <CardContent className="py-16 text-center">
            <p className="text-muted-foreground">{t("exp_no_expenses_desc")}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
