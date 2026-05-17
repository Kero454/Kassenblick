"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CategoryIcon } from "@/components/category-icon";
import { formatCurrency, getMonthYear } from "@/lib/utils";
import type { Category, Expense, Budget } from "@/lib/types";
import {
  TrendingDown, TrendingUp, Wallet, CalendarDays,
  ArrowRight, Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from "recharts";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const currencyFormatter = (value: any) => formatCurrency(Number(value));

export default function DashboardPage() {
  const supabase = createClient();
  const [categories, setCategories] = useState<Category[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);
  const currentMonth = getMonthYear();

  const loadData = useCallback(async () => {
    const startOfMonth = `${currentMonth}-01`;
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + 1);
    endDate.setDate(0);
    const endOfMonth = endDate.toISOString().split("T")[0];

    const [catRes, expRes, budRes] = await Promise.all([
      supabase.from("categories").select("*").order("name"),
      supabase
        .from("expenses")
        .select("*, category:categories(*)")
        .gte("date", startOfMonth)
        .lte("date", endOfMonth)
        .order("date", { ascending: false }),
      supabase.from("budgets").select("*, category:categories(*)"),
    ]);

    if (catRes.data) setCategories(catRes.data);
    if (expRes.data) setExpenses(expRes.data);
    if (budRes.data) setBudgets(budRes.data);
    setLoading(false);
  }, [currentMonth, supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totalSpent = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const totalBudget = budgets
    .filter((b) => b.period === "monthly")
    .reduce((sum, b) => sum + Number(b.amount), 0);
  const transactionCount = expenses.length;

  const spendingByCategory = categories.map((cat) => {
    const spent = expenses
      .filter((e) => e.category_id === cat.id)
      .reduce((sum, e) => sum + Number(e.amount), 0);
    const budget = budgets.find(
      (b) => b.category_id === cat.id && b.period === "monthly"
    );
    return {
      ...cat,
      spent,
      budgetAmount: budget ? Number(budget.amount) : 0,
    };
  }).filter((c) => c.spent > 0 || c.budgetAmount > 0);

  const pieData = spendingByCategory
    .filter((c) => c.spent > 0)
    .map((c) => ({
      name: c.name,
      value: c.spent,
      color: c.color,
    }));

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dateStr = d.toISOString().split("T")[0];
    const dayExpenses = expenses.filter((e) => e.date === dateStr);
    const total = dayExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
    return {
      day: d.toLocaleDateString("en-US", { weekday: "short" }),
      amount: total,
    };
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
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            Overview for {new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })}
          </p>
        </div>
        <Link href="/expenses" className="sm:self-auto">
          <Button className="w-full sm:w-auto">
            <Plus className="h-4 w-4" />
            Add Expense
          </Button>
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-muted-foreground truncate">Total Spent</p>
                <p className="text-xl sm:text-2xl font-bold mt-1 truncate">{formatCurrency(totalSpent)}</p>
              </div>
              <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl bg-destructive/10 flex items-center justify-center shrink-0">
                <TrendingDown className="h-5 w-5 sm:h-6 sm:w-6 text-destructive" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-muted-foreground truncate">Monthly Budget</p>
                <p className="text-xl sm:text-2xl font-bold mt-1 truncate">{formatCurrency(totalBudget)}</p>
              </div>
              <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <Wallet className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-muted-foreground truncate">Remaining</p>
                <p className="text-xl sm:text-2xl font-bold mt-1 truncate">
                  {formatCurrency(Math.max(totalBudget - totalSpent, 0))}
                </p>
              </div>
              <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl bg-emerald-500/10 flex items-center justify-center shrink-0">
                <TrendingUp className="h-5 w-5 sm:h-6 sm:w-6 text-emerald-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-muted-foreground truncate">Transactions</p>
                <p className="text-xl sm:text-2xl font-bold mt-1">{transactionCount}</p>
              </div>
              <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl bg-violet-500/10 flex items-center justify-center shrink-0">
                <CalendarDays className="h-5 w-5 sm:h-6 sm:w-6 text-violet-500" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Spending by Category Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Spending by Category</CardTitle>
          </CardHeader>
          <CardContent>
            {pieData.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      dataKey="value"
                      stroke="none"
                    >
                      {pieData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={currencyFormatter}
                      contentStyle={{
                        borderRadius: "8px",
                        border: "1px solid var(--border)",
                        background: "var(--card)",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex flex-wrap gap-3 justify-center mt-2">
                  {pieData.map((d) => (
                    <div key={d.name} className="flex items-center gap-1.5 text-xs">
                      <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                      {d.name}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground text-sm text-center py-12">
                No spending data yet this month.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Last 7 Days Bar Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Last 7 Days</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={last7Days}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} stroke="var(--muted-foreground)" />
                  <YAxis tick={{ fontSize: 12 }} stroke="var(--muted-foreground)" />
                  <Tooltip
                    formatter={currencyFormatter}
                    contentStyle={{
                      borderRadius: "8px",
                      border: "1px solid var(--border)",
                      background: "var(--card)",
                    }}
                  />
                  <Bar dataKey="amount" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Budget Progress */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Budget Progress</CardTitle>
          <Link href="/budgets">
            <Button variant="ghost" size="sm">
              View All <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {spendingByCategory.length > 0 ? (
            <div className="space-y-5">
              {spendingByCategory.slice(0, 6).map((cat) => {
                const pct = cat.budgetAmount > 0 ? (cat.spent / cat.budgetAmount) * 100 : 0;
                const over = pct > 100;
                return (
                  <div key={cat.id} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div
                          className="h-8 w-8 rounded-lg flex items-center justify-center"
                          style={{ backgroundColor: cat.color + "20" }}
                        >
                          <CategoryIcon iconName={cat.icon} className="h-4 w-4" style={{ color: cat.color }} />
                        </div>
                        <span className="font-medium">{cat.name}</span>
                      </div>
                      <span className={over ? "text-destructive font-semibold" : "text-muted-foreground"}>
                        {formatCurrency(cat.spent)}
                        {cat.budgetAmount > 0 && (
                          <span className="text-muted-foreground font-normal">
                            {" / "}{formatCurrency(cat.budgetAmount)}
                          </span>
                        )}
                      </span>
                    </div>
                    {cat.budgetAmount > 0 && (
                      <Progress
                        value={pct}
                        indicatorColor={over ? "var(--destructive)" : cat.color}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-muted-foreground text-sm text-center py-8">
              Set up budgets and add expenses to see your progress.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Recent Transactions */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Transactions</CardTitle>
          <Link href="/expenses">
            <Button variant="ghost" size="sm">
              View All <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {expenses.length > 0 ? (
            <div className="space-y-3">
              {expenses.slice(0, 5).map((exp) => (
                <div
                  key={exp.id}
                  className="flex items-center justify-between py-2 border-b last:border-0"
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
                      <p className="text-sm font-medium">{exp.place || exp.description || "Expense"}</p>
                      <p className="text-xs text-muted-foreground">
                        {exp.category?.name} &middot; {new Date(exp.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-destructive">
                    -{formatCurrency(Number(exp.amount))}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-sm text-center py-8">
              No transactions yet. Start by adding an expense!
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
