"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { ethers } from "ethers";
import {
  SelfAppBuilder,
  SelfQRcodeWrapper,
  type SelfApp,
} from "@selfxyz/qrcode";
import { getUniversalLink } from "@selfxyz/core";

import { API_BASE_URL } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { SelfVerificationDetails, SelfUserData } from "@/types/self";

type FieldType = "text" | "textarea" | "number";

interface FormField {
  id: string;
  label: string;
  type: FieldType;
  required: boolean;
}

interface FormDetail {
  id: number;
  title: string;
  description?: string;
  slug: string;
  theme: "light" | "dark";
  config: {
    fields: FormField[];
  };
}

interface GetFormResponse {
  form: FormDetail;
}

type Step = "loading" | "verify" | "fill" | "submitted";

export default function PublicFormPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;

  const [form, setForm] = useState<FormDetail | null>(null);
  const [step, setStep] = useState<Step>("loading");
  const [status, setStatus] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [selfApp, setSelfApp] = useState<SelfApp | null>(null);
  const [universalLink, setUniversalLink] = useState("");
  const [verificationDetails, setVerificationDetails] =
    useState<SelfVerificationDetails | null>(null);
  const [showQr, setShowQr] = useState(true);

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const loadForm = async () => {
      if (!slug) return;
      try {
        setStep("loading");
        const res = await fetch(`${API_BASE_URL}/api/forms/${slug}`);
        if (!res.ok) {
          throw new Error("Form not found");
        }
        const data: GetFormResponse = await res.json();
        setForm(data.form);
        setStep("verify");
      } catch (e) {
        console.error(e);
        setError(e instanceof Error ? e.message : "Failed to load form");
      }
    };

    void loadForm();
  }, [slug]);

  useEffect(() => {
    try {
      const userId = ethers.ZeroAddress;

      const app = new SelfAppBuilder({
        version: 2,
        appName:
          process.env.NEXT_PUBLIC_SELF_APP_NAME || "Self Forms Verification",
        scope: process.env.NEXT_PUBLIC_SELF_SCOPE || "demo-scope",
        endpoint:
          process.env.NEXT_PUBLIC_SELF_ENDPOINT ||
          "http://localhost:3001/api/verify",
        logoBase64: "https://i.postimg.cc/mrmVf9hm/self.png",
        userId,
        endpointType: "staging_https",
        userIdType: "hex",
        userDefinedData: `form:${slug || "unknown"}`,
        disclosures: {
          minimumAge: 18,
          excludedCountries: [],
          ofac: true,
          nationality: false,
          gender: false,
        },
      }).build();

      setSelfApp(app);
      setUniversalLink(getUniversalLink(app));
    } catch (err) {
      console.error("Failed to initialize Self app:", err);
      setStatus("Failed to initialize Self QR code. Check console.");
    }
  }, [slug]);

  const handleSuccessfulVerification = async () => {
    setShowQr(false);
    setStatus("Verification succeeded! Loading details...");

    try {
      const debugEndpoint =
        process.env.NEXT_PUBLIC_SELF_DEBUG_ENDPOINT ||
        "http://localhost:3001/debug/last-result";

      const res = await fetch(debugEndpoint);
      if (!res.ok) {
        setStatus("Verified, but failed to load details.");
        return;
      }

      const data = await res.json();
      if (data && data.verificationResult) {
        setVerificationDetails(
          data.verificationResult as SelfVerificationDetails,
        );
        setStatus("Verification details loaded.");
        setStep("fill");
      } else {
        setStatus("Verified, but no details available.");
      }
    } catch (err) {
      console.error("Failed to fetch verification details:", err);
      setStatus("Verified, but failed to load details.");
    }
  };

  const handleVerificationError = (data?: {
    error_code?: string;
    reason?: string;
  }) => {
    console.error("Verification failed:", data);
    setStatus(data?.reason || "Verification failed");
  };

  const openSelfApp = () => {
    if (!universalLink) return;
    window.open(universalLink, "_blank");
  };

  const handleAnswerChange = (fieldId: string, value: string) => {
    setAnswers((prev) => ({
      ...prev,
      [fieldId]: value,
    }));
  };

  const handleSubmitForm = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form) return;

    setError(null);
    if (!verificationDetails) {
      setError("Please complete Self verification before submitting.");
      return;
    }

    const userData = verificationDetails?.userData as SelfUserData | undefined;

    if (!userData?.userIdentifier) {
      setError("Missing verified user identifier from Self.");
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch(
        `${API_BASE_URL}/api/forms/${form.slug}/responses`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            answers,
            selfVerification: {
              attestationId: verificationDetails.attestationId,
              userIdentifier: userData.userIdentifier,
              userDefinedData: userData.userDefinedData,
            },
          }),
        },
      );

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        const message =
          data?.message || data?.error || "Failed to submit form response.";
        throw new Error(message);
      }

      setStep("submitted");
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error ? err.message : "Failed to submit form response.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const heading = useMemo(() => {
    if (!form) return "Loading form…";
    return form.title;
  }, [form]);

  return (
    <main className={cn("min-h-screen px-4 py-10 bg-background")}>
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <header className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Self Forms · Public
          </p>
          <h1 className="text-xl font-semibold text-foreground">{heading}</h1>
          {form?.description && (
            <p className="text-xs text-muted-foreground">{form.description}</p>
          )}
        </header>

        {error && (
          <Card className="border-destructive/40 bg-destructive/10 text-xs text-destructive">
            {error}
          </Card>
        )}

        {step === "loading" && (
          <p className="text-xs text-muted-foreground">Loading form…</p>
        )}

        {step === "verify" && (
          <section className="grid gap-4 md:grid-cols-[3fr,2fr]">
            <Card>
              <h2 className="text-sm font-semibold text-foreground">
                Verify your identity
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                This form requires a one-time human verification step using the
                Self app. Your verified identity is attached to your response.
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-muted-foreground">
                <li>Open the Self app (staging) on your phone.</li>
                <li>Scan the QR code shown on the right.</li>
                <li>
                  After verification succeeds, the form fields will unlock.
                </li>
              </ul>
              {status && (
                <p className="mt-3 text-xs font-medium text-foreground">
                  {status}
                </p>
              )}
            </Card>
            <Card className="flex flex-col items-center justify-center">
              {selfApp && showQr ? (
                <>
                  <SelfQRcodeWrapper
                    selfApp={selfApp}
                    onSuccess={handleSuccessfulVerification}
                    onError={handleVerificationError}
                    type="websocket"
                    size={230}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={openSelfApp}
                    className="mt-3 w-full"
                  >
                    Open Self app
                  </Button>
                </>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Initializing QR code…
                </p>
              )}
            </Card>
          </section>
        )}

        {step === "fill" && form && (
          <section className="space-y-4">
            <Card>
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">
                  Form fields
                </h2>
                <Badge variant="outline">Verified with Self</Badge>
              </div>
              <form onSubmit={handleSubmitForm} className="space-y-4">
                {form.config.fields.map((field) => (
                  <div key={field.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor={field.id}>{field.label}</Label>
                      {field.required && (
                        <span className="text-[10px] uppercase tracking-wide text-destructive">
                          Required
                        </span>
                      )}
                    </div>
                    {field.type === "textarea" ? (
                      <Textarea
                        id={field.id}
                        required={field.required}
                        value={answers[field.id] || ""}
                        onChange={(e) =>
                          handleAnswerChange(field.id, e.target.value)
                        }
                      />
                    ) : (
                      <Input
                        id={field.id}
                        type={field.type === "number" ? "number" : "text"}
                        required={field.required}
                        value={answers[field.id] || ""}
                        onChange={(e) =>
                          handleAnswerChange(field.id, e.target.value)
                        }
                      />
                    )}
                  </div>
                ))}

                <div className="flex items-center justify-end gap-2">
                  <Button type="submit" disabled={submitting}>
                    {submitting ? "Submitting..." : "Submit response"}
                  </Button>
                </div>
              </form>
            </Card>
          </section>
        )}

        {step === "submitted" && (
          <Card className="space-y-2">
            <h2 className="text-sm font-semibold text-foreground">
              Response submitted
            </h2>
            <p className="text-xs text-muted-foreground">
              Thank you. Your response has been recorded, along with your Self
              verification data.
            </p>
          </Card>
        )}
      </div>
    </main>
  );
}
