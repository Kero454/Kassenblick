"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CategoryIcon, availableIcons } from "@/components/category-icon";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { useLanguage } from "@/lib/language-context";
import type { Category } from "@/lib/types";
import { Plus, Pencil, Trash2, Tags } from "lucide-react";

const colorOptions = [
  "#6366f1", "#f59e0b", "#10b981", "#ef4444", "#8b5cf6",
  "#ec4899", "#14b8a6", "#f97316", "#6b7280", "#3b82f6",
  "#d946ef", "#78716c", "#0ea5e9", "#84cc16", "#e11d48",
];

export default function CategoriesPage() {
  const supabase = createClient();
  const { t } = useLanguage();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: "",
    icon: "MoreHorizontal",
    color: "#6b7280",
  });

  const loadData = useCallback(async () => {
    const { data } = await supabase.from("categories").select("*").order("name");
    if (data) setCategories(data);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openCreate() {
    setEditing(null);
    setForm({ name: "", icon: "MoreHorizontal", color: "#6b7280" });
    setDialogOpen(true);
  }

  function openEdit(cat: Category) {
    setEditing(cat);
    setForm({ name: cat.name, icon: cat.icon, color: cat.color });
    setDialogOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    if (editing) {
      await supabase
        .from("categories")
        .update({ name: form.name, icon: form.icon, color: form.color })
        .eq("id", editing.id);
    } else {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return;
      await supabase.from("categories").insert({
        user_id: userData.user.id,
        name: form.name,
        icon: form.icon,
        color: form.color,
      });
    }

    setSaving(false);
    setDialogOpen(false);
    loadData();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this category? Expenses in this category won't be deleted but will become uncategorized.")) return;
    await supabase.from("categories").delete().eq("id", id);
    setCategories((prev) => prev.filter((c) => c.id !== id));
  }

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
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t("cat_title")}</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {t("cat_subtitle")}
          </p>
        </div>
        <Button onClick={openCreate} className="w-full sm:w-auto">
          <Plus className="h-4 w-4" />
          {t("cat_add")}
        </Button>
      </div>

      {categories.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <Card key={cat.id} className="group">
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className="h-11 w-11 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: cat.color + "20" }}
                  >
                    <CategoryIcon
                      iconName={cat.icon}
                      className="h-5 w-5"
                      style={{ color: cat.color }}
                    />
                  </div>
                  <div>
                    <p className="font-medium text-sm">{cat.name}</p>
                    <p className="text-xs text-muted-foreground">{cat.icon}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => openEdit(cat)}
                    className="h-8 w-8 rounded-md flex items-center justify-center hover:bg-muted transition-colors cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                  <button
                    onClick={() => handleDelete(cat.id)}
                    className="h-8 w-8 rounded-md flex items-center justify-center hover:bg-destructive/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-16 text-center">
            <Tags className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
            <p className="text-muted-foreground">{t("cat_no_categories")}</p>
          </CardContent>
        </Card>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? t("cat_edit_title") : t("cat_add_title")}</DialogTitle>
            <DialogDescription>
              {t("cat_subtitle")}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="cat-name">{t("cat_name")}</Label>
              <Input
                id="cat-name"
                placeholder={t("cat_name_placeholder")}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Icon</Label>
              <div className="grid grid-cols-6 gap-2">
                {availableIcons.map((icon) => (
                  <button
                    key={icon}
                    type="button"
                    onClick={() => setForm({ ...form, icon })}
                    className={`h-10 w-full rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                      form.icon === icon
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "bg-muted hover:bg-muted/80"
                    }`}
                  >
                    <CategoryIcon iconName={icon} className="h-4 w-4" />
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Color</Label>
              <div className="flex flex-wrap gap-2">
                {colorOptions.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setForm({ ...form, color })}
                    className={`h-8 w-8 rounded-full transition-all cursor-pointer ${
                      form.color === color
                        ? "ring-2 ring-offset-2 ring-foreground scale-110"
                        : "hover:scale-110"
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
              <div
                className="h-10 w-10 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: form.color + "20" }}
              >
                <CategoryIcon
                  iconName={form.icon}
                  className="h-5 w-5"
                  style={{ color: form.color }}
                />
              </div>
              <span className="font-medium text-sm">{form.name || "Preview"}</span>
            </div>

            <Button type="submit" className="w-full" disabled={saving || !form.name}>
              {saving ? t("common_loading") : editing ? t("common_save") : t("cat_add")}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
