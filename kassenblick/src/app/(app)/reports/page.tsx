"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CategoryIcon } from "@/components/category-icon";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils";
import { useLanguage } from "@/lib/language-context";
import type { Category, Expense } from "@/lib/types";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line,
} from "recharts";

import { TrendingUp, MapPin, CalendarRange } from "lucide-react";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const currencyFormatter = (value: any) => formatCurrency(Number(value));

export default function ReportsPage() {
  const supabase = createClient();
  const { t } = useLanguage();
  const [categories, setCategories] = useState<Category[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });

  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const val = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    return { value: val, label };
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    const startDate = `${selectedMonth}-01`;
    const endDate = new Date(
      parseInt(selectedMonth.split("-")[0]),
      parseInt(selectedMonth.split("-")[1]),
      0
    );
    const endStr = endDate.toISOString().split("T")[0];

    const [catRes, expRes] = await Promise.all([
      supabase.from("categories").select("*").order("name"),
      supabase
        .from("expenses")
        .select("*, category:categories(*)")
        .gte("date", startDate)
        .lte("date", endStr)
        .order("date"),
    ]);

    if (catRes.data) setCategories(catRes.data);
    if (expRes.data) setExpenses(expRes.data);
    setLoading(false);
  }, [selectedMonth, supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totalSpent = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const avgPerDay = expenses.length > 0
    ? totalSpent / new Date(
        parseInt(selectedMonth.split("-")[0]),
        parseInt(selectedMonth.split("-")[1]),
        0
      ).getDate()
    : 0;

  // Category breakdown
  const categoryBreakdown = categories
    .map((cat) => {
      const catExpenses = expenses.filter((e) => e.category_id === cat.id);
      const total = catExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
      return {
        name: cat.name,
        color: cat.color,
        icon: cat.icon,
        total,
        count: catExpenses.length,
        percentage: totalSpent > 0 ? (total / totalSpent) * 100 : 0,
      };
    })
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);

  // Top places
  const placeMap: Record<string, { total: number; count: number }> = {};
  expenses.forEach((e) => {
    const place = e.place || "Unknown";
    if (!placeMap[place]) placeMap[place] = { total: 0, count: 0 };
    placeMap[place].total += Number(e.amount);
    placeMap[place].count += 1;
  });
  const topPlaces = Object.entries(placeMap)
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 10);

  // Daily spending
  const dailyMap: Record<string, number> = {};
  const daysInMonth = new Date(
    parseInt(selectedMonth.split("-")[0]),
    parseInt(selectedMonth.split("-")[1]),
    0
  ).getDate();

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${selectedMonth}-${String(d).padStart(2, "0")}`;
    dailyMap[dateStr] = 0;
  }
  expenses.forEach((e) => {
    if (dailyMap[e.date] !== undefined) {
      dailyMap[e.date] += Number(e.amount);
    }
  });

  const dailyData = Object.entries(dailyMap).map(([date, amount]) => ({
    day: parseInt(date.split("-")[2]),
    amount,
  }));

  // Weekly breakdown
  const weeklyData: { week: string; amount: number }[] = [];
  const weeksMap: Record<string, number> = {};
  expenses.forEach((e) => {
    const d = new Date(e.date + "T00:00:00");
    const weekStart = new Date(d);
    weekStart.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    const key = `Week of ${weekStart.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
    weeksMap[key] = (weeksMap[key] || 0) + Number(e.amount);
  });
  Object.entries(weeksMap).forEach(([week, amount]) => {
    weeklyData.push({ week, amount });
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
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t("rep_title")}</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {t("rep_subtitle")}
          </p>
        </div>
        <Select value={selectedMonth} onValueChange={setSelectedMonth}>
          <SelectTrigger className="w-full sm:w-56">
            <CalendarRange className="h-4 w-4 mr-2" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {months.map((m) => (
              <SelectItem key={m.value} value={m.value}>
                {m.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Summary Row */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5 text-center">
            <p className="text-sm text-muted-foreground">{t("rep_total_spent")}</p>
            <p className="text-2xl font-bold mt-1">{formatCurrency(totalSpent)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 text-center">
            <p className="text-sm text-muted-foreground">{t("dash_transactions")}</p>
            <p className="text-2xl font-bold mt-1">{expenses.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 text-center">
            <p className="text-sm text-muted-foreground">{t("rep_daily_average")}</p>
            <p className="text-2xl font-bold mt-1">{formatCurrency(avgPerDay)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Daily Spending Trend */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            {t("rep_spending_trend")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                <YAxis tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                <Tooltip
                  formatter={currencyFormatter}
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid var(--border)",
                    background: "var(--card)",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="amount"
                  stroke="var(--primary)"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Category Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle>{t("rep_category_breakdown")}</CardTitle>
          </CardHeader>
          <CardContent>
            {categoryBreakdown.length > 0 ? (
              <>
                <div className="h-56 mb-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryBreakdown}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={90}
                        dataKey="total"
                        stroke="none"
                      >
                        {categoryBreakdown.map((entry, i) => (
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
                </div>
                <div className="space-y-3">
                  {categoryBreakdown.map((cat) => (
                    <div key={cat.name} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div
                          className="h-8 w-8 rounded-lg flex items-center justify-center"
                          style={{ backgroundColor: cat.color + "20" }}
                        >
                          <CategoryIcon
                            iconName={cat.icon}
                            className="h-4 w-4"
                            style={{ color: cat.color }}
                          />
                        </div>
                        <div>
                          <p className="text-sm font-medium">{cat.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {cat.count} transaction{cat.count !== 1 ? "s" : ""}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold">{formatCurrency(cat.total)}</p>
                        <p className="text-xs text-muted-foreground">
                          {cat.percentage.toFixed(1)}%
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-muted-foreground text-sm text-center py-12">
                No spending data for this month.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Top Places */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              {t("rep_top_places")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {topPlaces.length > 0 ? (
              <div className="space-y-3">
                {topPlaces.map((place, i) => (
                  <div key={place.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-muted-foreground w-6">
                        #{i + 1}
                      </span>
                      <div>
                        <p className="text-sm font-medium">{place.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {place.count} visit{place.count !== 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold">
                      {formatCurrency(place.total)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-sm text-center py-12">
                No data for this month.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Weekly Comparison */}
      {weeklyData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>{t("rep_weekly_comparison")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="week" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                  <YAxis tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                  <Tooltip
                    formatter={currencyFormatter}
                    contentStyle={{
                      borderRadius: "8px",
                      border: "1px solid var(--border)",
                      background: "var(--card)",
                    }}
                  />
                  <Bar dataKey="amount" fill="var(--primary)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
