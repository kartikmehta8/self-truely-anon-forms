"use client";

import { useEffect, useMemo, useState } from "react";
import { API_BASE_URL } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type FieldType = "text" | "textarea" | "number";
type TabKey = "builder" | "preview" | "responses";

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
  config: {
    fields: FormField[];
  };
  createdAt: string;
}

interface FormsIndexResponse {
  forms: FormSummary[];
}

interface FormResponseItem {
  id: number;
  createdAt: string;
  answers: Record<string, string>;
  selfVerification: {
    attestationId?: number;
    userIdentifier?: string;
    userDefinedData?: string;
  } | null;
}

interface FormResponsesPayload {
  form: {
    id: number;
    title: string;
    slug: string;
  };
  responses: FormResponseItem[];
}

const emptyField = (): FormField => ({
  id: Math.random().toString(36).slice(2),
  label: "",
  type: "text",
  required: true,
});

const Sidebar = ({
  forms,
  loadingForms,
  currentTab,
  onTabChange,
  selectedFormSlug,
  onSelectFormSlug,
  onClose,
}: {
  forms: FormSummary[];
  loadingForms: boolean;
  currentTab: TabKey;
  onTabChange: (tab: TabKey) => void;
  selectedFormSlug: string | null;
  onSelectFormSlug: (slug: string) => void;
  onClose?: () => void;
}) => {
  const tabs: { key: TabKey; label: string }[] = [
    { key: "builder", label: "Form builder" },
    { key: "preview", label: "Live preview" },
    { key: "responses", label: "Responses" },
  ];

  return (
    <div className="flex h-full flex-col bg-[color:var(--color-sidebar)] text-[color:var(--color-sidebar-foreground)]">
      <div className="flex items-center justify-between border-b border-[color:var(--color-sidebar-border)] px-4 py-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide">
            Self Forms
          </p>
          <p className="text-[11px] text-[color:var(--color-muted-foreground)]">
            Builder & responses
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[color:var(--color-sidebar-border)] px-2 py-1 text-[11px] hover:bg-[color:var(--color-sidebar-accent)] hover:text-[color:var(--color-sidebar-accent-foreground)]"
          >
            Close
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
        <div>
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[color:var(--color-muted-foreground)]">
            Views
          </p>
          <div className="space-y-1">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  onTabChange(tab.key);
                  if (onClose) onClose();
                }}
                className={cn(
                  "flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs transition-colors",
                  currentTab === tab.key
                    ? "bg-[color:var(--color-sidebar-primary)] text-[color:var(--color-sidebar-primary-foreground)]"
                    : "hover:bg-[color:var(--color-sidebar-accent)] hover:text-[color:var(--color-sidebar-accent-foreground)]",
                )}
              >
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[color:var(--color-muted-foreground)]">
              Forms
            </p>
            <span className="text-[10px] text-[color:var(--color-muted-foreground)]">
              {forms.length}
            </span>
          </div>
          <div className="mt-2 space-y-1">
            {loadingForms ? (
              <p className="text-[11px] text-[color:var(--color-muted-foreground)]">
                Loading…
              </p>
            ) : forms.length === 0 ? (
              <p className="text-[11px] text-[color:var(--color-muted-foreground)]">
                No forms yet. Save your first one.
              </p>
            ) : (
              forms.map((form) => (
                <button
                  key={form.id}
                  type="button"
                  onClick={() => {
                    onSelectFormSlug(form.slug);
                    if (onClose) onClose();
                  }}
                  className={cn(
                    "w-full rounded-md px-2 py-1.5 text-left text-xs transition-colors",
                    selectedFormSlug === form.slug
                      ? "bg-[color:var(--color-sidebar-primary)] text-[color:var(--color-sidebar-primary-foreground)]"
                      : "hover:bg-[color:var(--color-sidebar-accent)] hover:text-[color:var(--color-sidebar-accent-foreground)]",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{form.title}</span>
                  </div>
                  <p className="text-[10px] text-[color:var(--color-muted-foreground)]">
                    /forms/{form.slug}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>
      </nav>

      <div className="border-t border-[color:var(--color-sidebar-border)] px-4 py-3">
        <p className="text-[10px] text-[color:var(--color-muted-foreground)]">
          Powered by Self · SQLite · Express
        </p>
      </div>
    </div>
  );
};

export default function HomePage() {
  const [loadingForms, setLoadingForms] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [forms, setForms] = useState<FormSummary[]>([]);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [fields, setFields] = useState<FormField[]>([emptyField()]);

  const [currentTab, setCurrentTab] = useState<TabKey>("builder");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedFormSlug, setSelectedFormSlug] = useState<string | null>(null);

  const [responses, setResponses] = useState<FormResponseItem[]>([]);
  const [responsesLoading, setResponsesLoading] = useState(false);
  const [responsesError, setResponsesError] = useState<string | null>(null);

  useEffect(() => {
    const loadForms = async () => {
      try {
        setLoadingForms(true);
        setError(null);
        const res = await fetch(`${API_BASE_URL}/api/forms`);
        if (!res.ok) {
          throw new Error("Failed to load forms");
        }
        const data: FormsIndexResponse = await res.json();
        setForms(data.forms || []);
        if (data.forms && data.forms.length > 0) {
          setSelectedFormSlug((prev) => prev || data.forms[0].slug);
        }
      } catch (e) {
        console.error(e);
        setError(
          e instanceof Error ? e.message : "Failed to load existing forms",
        );
      } finally {
        setLoadingForms(false);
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

  const loadResponses = async (slugToLoad: string) => {
    try {
      setResponsesLoading(true);
      setResponsesError(null);
      const res = await fetch(
        `${API_BASE_URL}/api/forms/${slugToLoad}/responses`,
      );
      if (!res.ok) {
        throw new Error("Failed to load responses");
      }
      const data: FormResponsesPayload = await res.json();
      setResponses(data.responses || []);
    } catch (e) {
      console.error(e);
      setResponsesError(
        e instanceof Error ? e.message : "Failed to load responses",
      );
    } finally {
      setResponsesLoading(false);
    }
  };

  useEffect(() => {
    if (selectedFormSlug && currentTab === "responses") {
      void loadResponses(selectedFormSlug);
    }
  }, [selectedFormSlug, currentTab]);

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
    setFields([emptyField()]);
    setError(null);
    setSuccess(null);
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
      setSelectedFormSlug(created.slug);
      setSuccess("Form created successfully.");
      handleResetBuilder();
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : "Failed to create form.");
    } finally {
      setSaving(false);
    }
  };

  const formPreview = useMemo(() => {
    return (
      <div
        className={cn(
          "rounded-lg border p-4 text-sm shadow-sm",
          "border-border bg-card text-card-foreground",
        )}
      >
        <h3 className="mb-2 text-base font-semibold">
          {title || "Untitled form"}
        </h3>
        {description && (
          <p className="mb-4 text-xs text-muted-foreground">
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
                  <span className="text-[10px] uppercase tracking-wide text-destructive">
                    Required
                  </span>
                )}
              </div>
              <div
                className={cn(
                  "h-8 w-full rounded-md border text-xs opacity-70",
                  "border-border bg-muted",
                )}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }, [description, fields, title]);

  const selectedForm =
    selectedFormSlug && forms.length > 0
      ? forms.find((f) => f.slug === selectedFormSlug) || null
      : null;

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex h-screen max-w-6xl flex-col md:flex-row">
        {/* Mobile top bar */}
        <div className="flex items-center justify-between border-b border-border px-4 py-3 md:hidden">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Self Forms
            </p>
            <p className="text-xs text-muted-foreground">Form builder</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSidebarOpen(true)}
          >
            Menu
          </Button>
        </div>

        {/* Desktop sidebar */}
        <aside className="hidden w-64 border-r border-border md:block">
          <Sidebar
            forms={forms}
            loadingForms={loadingForms}
            currentTab={currentTab}
            onTabChange={setCurrentTab}
            selectedFormSlug={selectedFormSlug}
            onSelectFormSlug={(slugValue) => {
              setSelectedFormSlug(slugValue);
              if (currentTab === "responses") {
                void loadResponses(slugValue);
              }
            }}
          />
        </aside>

        {/* Mobile sidebar drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 flex md:hidden">
            <div
              className="fixed inset-0 bg-black/40"
              onClick={() => setSidebarOpen(false)}
            />
            <div className="relative z-50 flex h-full w-64">
              <Sidebar
                forms={forms}
                loadingForms={loadingForms}
                currentTab={currentTab}
                onTabChange={setCurrentTab}
                selectedFormSlug={selectedFormSlug}
                onSelectFormSlug={(slugValue) => {
                  setSelectedFormSlug(slugValue);
                  if (currentTab === "responses") {
                    void loadResponses(slugValue);
                  }
                }}
                onClose={() => setSidebarOpen(false)}
              />
            </div>
          </div>
        )}

        {/* Main content */}
        <section className="flex-1 overflow-y-auto bg-background px-4 py-4 md:px-6 md:py-6">
          <header className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Self Forms · Builder
              </p>
              <h1 className="text-xl font-semibold">Form builder</h1>
              <p className="mt-1 text-xs text-muted-foreground">
                Create shareable forms that require Self human verification
                before users can submit responses.
              </p>
            </div>
            <Badge variant="outline" className="self-start">
              SQLite · Express backend
            </Badge>
          </header>

          {currentTab === "builder" && (
            <div className="space-y-4">
              <Card className="space-y-4">
                <div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
                  <h2 className="text-sm font-semibold">Form configuration</h2>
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
                    <p className="text-[10px] text-muted-foreground">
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

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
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
                        className="rounded-md border border-border bg-muted/60 p-3"
                      >
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <p className="text-xs font-medium text-foreground">
                            Field {index + 1}
                          </p>
                          <div className="flex items-center gap-2">
                            <label className="flex items-center gap-1 text-[11px] text-muted-foreground">
                              <input
                                type="checkbox"
                                checked={field.required}
                                onChange={(e) =>
                                  handleUpdateField(field.id, {
                                    required: e.target.checked,
                                  })
                                }
                                className="h-3 w-3 rounded border-border text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                              />
                              Required
                            </label>
                            {fields.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveField(field.id)}
                                className="text-[11px] text-destructive hover:underline"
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
                            <select
                              className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60"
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
                            </select>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {error && (
                  <p className="text-xs text-destructive" role="alert">
                    {error}
                  </p>
                )}
                {success && (
                  <p className="text-xs text-emerald-600">{success}</p>
                )}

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
            </div>
          )}

          {currentTab === "preview" && (
            <div className="space-y-3">
              <Card>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Live preview
                </p>
                {formPreview}
              </Card>
            </div>
          )}

          {currentTab === "responses" && (
            <div className="space-y-3">
              <Card>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold">Form responses</h2>
                  {selectedForm && (
                    <p className="text-[11px] text-muted-foreground">
                      /forms/{selectedForm.slug}
                    </p>
                  )}
                </div>

                {!selectedForm && (
                  <p className="text-xs text-muted-foreground">
                    Select a form from the sidebar to view responses.
                  </p>
                )}

                {selectedForm && (
                  <div className="space-y-3">
                    {responsesLoading ? (
                      <p className="text-xs text-muted-foreground">
                        Loading responses…
                      </p>
                    ) : responsesError ? (
                      <p className="text-xs text-destructive">
                        {responsesError}
                      </p>
                    ) : responses.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        No responses yet for this form.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {responses.map((response) => (
                          <Card
                            key={response.id}
                            className="space-y-2 border border-border bg-card text-sm"
                          >
                            <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
                              <p className="text-[11px] text-muted-foreground">
                                Submitted{" "}
                                {new Date(response.createdAt).toLocaleString()}
                              </p>
                              <p className="text-[11px] font-mono text-muted-foreground">
                                User:{" "}
                                {response.selfVerification?.userIdentifier ||
                                  "unknown"}
                              </p>
                            </div>
                            <dl className="grid gap-2 text-xs sm:grid-cols-2">
                              {selectedForm.config.fields.map((field) => (
                                <div key={field.id}>
                                  <dt className="text-[11px] text-muted-foreground">
                                    {field.label}
                                  </dt>
                                  <dd className="font-medium break-words">
                                    {response.answers[field.id] || "–"}
                                  </dd>
                                </div>
                              ))}
                            </dl>
                          </Card>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </Card>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
