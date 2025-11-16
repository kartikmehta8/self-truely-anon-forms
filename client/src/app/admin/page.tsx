"use client";

import { useEffect, useMemo, useState } from "react";
import { API_BASE_URL } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";

type FieldType = "text" | "textarea" | "number";

interface FormField {
  id: string;
  label: string;
  type: FieldType;
  required: boolean;
}

interface FormSummary {
  id: number;
  title: string;
  description?: string;
  slug: string;
  theme: "light" | "dark";
  config: {
    fields: FormField[];
  };
  createdAt: string;
}

interface FormsIndexResponse {
  forms: FormSummary[];
}

const emptyField = (): FormField => ({
  id: Math.random().toString(36).slice(2),
  label: "",
  type: "text",
  required: true,
});

export default function AdminPage() {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [forms, setForms] = useState<FormSummary[]>([]);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [fields, setFields] = useState<FormField[]>([emptyField()]);

  useEffect(() => {
    const loadForms = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch(`${API_BASE_URL}/api/forms`);
        if (!res.ok) {
          throw new Error("Failed to load forms");
        }
        const data: FormsIndexResponse = await res.json();
        setForms(data.forms || []);
      } catch (e) {
        console.error(e);
        setError(
          e instanceof Error ? e.message : "Failed to load existing forms",
        );
      } finally {
        setLoading(false);
      }
    };

    void loadForms();
  }, []);

  useEffect(() => {
    if (!slug && title) {
      const derived = title
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
      setSlug(derived);
    }
  }, [title, slug]);

  const handleAddField = () => {
    setFields((prev) => [...prev, emptyField()]);
  };

  const handleRemoveField = (id: string) => {
    setFields((prev) => prev.filter((f) => f.id !== id));
  };

  const handleUpdateField = (id: string, patch: Partial<FormField>) => {
    setFields((prev) =>
      prev.map((field) => (field.id === id ? { ...field, ...patch } : field)),
    );
  };

  const handleResetBuilder = () => {
    setTitle("");
    setSlug("");
    setDescription("");
    setTheme("light");
    setFields([emptyField()]);
  };

  const handleCreateForm = async () => {
    setError(null);
    setSuccess(null);

    const trimmedFields = fields.filter((f) => f.label.trim().length > 0);
    if (!title.trim() || !slug.trim() || trimmedFields.length === 0) {
      setError("Title, slug, and at least one field label are required.");
      return;
    }

    try {
      setSaving(true);
      const res = await fetch(`${API_BASE_URL}/api/forms`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: title.trim(),
          slug: slug.trim(),
          description: description.trim(),
          theme,
          fields: trimmedFields,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        const message =
          data?.message || data?.error || "Failed to save form configuration.";
        throw new Error(message);
      }

      const data = await res.json();
      const created = data.form as FormSummary;
      setForms((prev) => [created, ...prev]);
      setSuccess("Form created successfully.");
      handleResetBuilder();
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : "Failed to create form.");
    } finally {
      setSaving(false);
    }
  };

  const previewThemeClass =
    theme === "light" ? "form-theme-light" : "form-theme-dark";

  const formPreview = useMemo(() => {
    return (
      <div
        className={cn(
          "rounded-lg border p-4 text-sm",
          theme === "light"
            ? "border-slate-200 bg-white text-slate-900"
            : "border-slate-700 bg-slate-900 text-slate-100",
        )}
      >
        <h3 className="mb-2 text-base font-semibold">
          {title || "Untitled form"}
        </h3>
        {description && (
          <p className="mb-4 text-xs text-slate-500">
            {description.slice(0, 120)}
          </p>
        )}
        <div className="space-y-3">
          {fields.map((field) => (
            <div key={field.id} className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">
                  {field.label || "Field label"}
                </span>
                {field.required && (
                  <span className="text-[10px] uppercase tracking-wide text-rose-500">
                    Required
                  </span>
                )}
              </div>
              <div
                className={cn(
                  "h-8 w-full rounded-md border text-xs opacity-70",
                  theme === "light"
                    ? "border-slate-200 bg-slate-50"
                    : "border-slate-700 bg-slate-800",
                )}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }, [description, fields, theme, title]);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <header className="flex flex-col items-start justify-between gap-3 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Self Forms · Admin
            </p>
            <h1 className="mt-1 text-xl font-semibold text-slate-900">
              Form builder
            </h1>
            <p className="mt-1 text-xs text-slate-600">
              Create shareable forms that require a Self identity verification
              step before users can submit responses.
            </p>
          </div>
          <Badge variant="outline">SQLite · Express backend</Badge>
        </header>

        <section className="grid gap-4 md:grid-cols-[3fr,2fr]">
          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900">
                Form configuration
              </h2>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResetBuilder}
              >
                Reset
              </Button>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="form-title">Title</Label>
                <Input
                  id="form-title"
                  placeholder="Customer feedback"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="form-slug">Slug</Label>
                <Input
                  id="form-slug"
                  placeholder="customer-feedback"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                />
                <p className="text-[10px] text-slate-500">
                  Used in the public form URL.
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="form-description">Description</Label>
              <Textarea
                id="form-description"
                placeholder="Short description shown above the form."
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="form-theme">Theme</Label>
                <Select
                  id="form-theme"
                  value={theme}
                  onChange={(e) =>
                    setTheme((e.target.value as "light" | "dark") || "light")
                  }
                >
                  <option value="light">Classic light</option>
                  <option value="dark">Midnight</option>
                </Select>
                <p className="text-[10px] text-slate-500">
                  Controls the visual theme for the public form.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Fields
                </h3>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddField}
                >
                  Add field
                </Button>
              </div>

              <div className="space-y-3">
                {fields.map((field, index) => (
                  <div
                    key={field.id}
                    className="rounded-md border border-slate-200 bg-slate-50/80 p-3"
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-slate-700">
                        Field {index + 1}
                      </p>
                      <div className="flex items-center gap-2">
                        <label className="flex items-center gap-1 text-[11px] text-slate-600">
                          <input
                            type="checkbox"
                            checked={field.required}
                            onChange={(e) =>
                              handleUpdateField(field.id, {
                                required: e.target.checked,
                              })
                            }
                            className="h-3 w-3 rounded border-slate-300 text-slate-900 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-400"
                          />
                          Required
                        </label>
                        {fields.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveField(field.id)}
                            className="text-[11px] text-rose-500 hover:text-rose-600"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-2 md:grid-cols-[2fr,1fr]">
                      <div className="space-y-1.5">
                        <Label className="text-[11px]">Label</Label>
                        <Input
                          placeholder="Your name"
                          value={field.label}
                          onChange={(e) =>
                            handleUpdateField(field.id, {
                              label: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-[11px]">Type</Label>
                        <Select
                          value={field.type}
                          onChange={(e) =>
                            handleUpdateField(field.id, {
                              type: (e.target.value as FieldType) || "text",
                            })
                          }
                        >
                          <option value="text">Short text</option>
                          <option value="textarea">Long text</option>
                          <option value="number">Number</option>
                        </Select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {error && (
              <p className="text-xs text-rose-600" role="alert">
                {error}
              </p>
            )}
            {success && <p className="text-xs text-emerald-600">{success}</p>}

            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                onClick={handleCreateForm}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save form"}
              </Button>
            </div>
          </Card>

          <div className="space-y-3">
            <Card className={previewThemeClass}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Live preview
              </p>
              {formPreview}
            </Card>

            <Card>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Existing forms
              </p>
              {loading ? (
                <p className="text-xs text-slate-600">Loading forms…</p>
              ) : forms.length === 0 ? (
                <p className="text-xs text-slate-600">
                  No forms created yet. Create your first form on the left.
                </p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {forms.map((form) => (
                    <li
                      key={form.id}
                      className="flex flex-col rounded-md border border-slate-200 bg-slate-50 px-3 py-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-medium text-slate-900">
                            {form.title}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            /forms/{form.slug}
                          </p>
                        </div>
                        <Badge variant="outline">
                          {form.theme === "light" ? "Light" : "Midnight"}
                        </Badge>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-600">
                        Link:{" "}
                        <span className="font-mono">
                          {typeof window !== "undefined"
                            ? `${window.location.origin}/forms/${form.slug}`
                            : `/forms/${form.slug}`}
                        </span>
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </section>
      </div>
    </main>
  );
}
