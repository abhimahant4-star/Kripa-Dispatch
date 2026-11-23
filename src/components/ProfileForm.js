"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { api } from "@/lib/client";
import { RESOURCES, allFields } from "@/lib/resources";
import { PageHeader } from "./ui";
import { FieldInput } from "./fields";

const fieldsByName = Object.fromEntries(allFields(RESOURCES.users).map((f) => [f.name, f]));
const SECTIONS = [
  { title: "Personal details", fields: ["name", "phone", "email", "fatherName", "motherName", "address"] },
  { title: "Documents", subtitle: "Upload a PDF or a clear photo of each document.", fields: ["matricFile", "tenthFile", "aadhaarFile"] },
];

export default function ProfileForm() {
  const router = useRouter();
  const [d, setD] = useState(null);
  const [pw, setPw] = useState({ newPassword: "", confirm: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api("/api/profile")
      .then(({ item }) => setD(item))
      .catch((e) => setError(e.message));
  }, []);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (pw.newPassword && pw.newPassword !== pw.confirm) return setError("The two new passwords don't match.");
    setSaving(true);
    try {
      await api("/api/profile", { method: "PUT", body: { ...d, newPassword: pw.newPassword || undefined } });
      router.push("/profile");
      router.refresh();
    } catch (err) {
      setError(err.message);
      setSaving(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  if (!d) return error ? <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : <Loader2 className="mx-auto mt-20 h-6 w-6 animate-spin text-royal-600" />;

  return (
    <>
      <PageHeader title="Update Profile Details" subtitle="Keep your details and documents up to date." back={{ href: "/profile", label: "Back to my profile" }} />
      <form onSubmit={submit} className="space-y-6">
        {error && <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        {SECTIONS.map((s) => (
          <section key={s.title} className="card p-5 sm:p-6">
            <h2 className="text-sm font-bold uppercase tracking-wider text-navy-800">{s.title}</h2>
            {s.subtitle && <p className="mt-0.5 text-xs text-slate-500">{s.subtitle}</p>}
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {s.fields.map((name) => {
                const f = fieldsByName[name];
                return (
                  <div key={name} className={f.type === "textarea" ? "sm:col-span-2 lg:col-span-3" : ""}>
                    <label className="label" htmlFor={name}>
                      {f.label} {f.required && <span className="text-red-500">*</span>}
                    </label>
                    <FieldInput field={f} value={d[name]} onChange={(v) => setD((x) => ({ ...x, [name]: v }))} />
                  </div>
                );
              })}
            </div>
          </section>
        ))}
        <section className="card p-5 sm:p-6">
          <h2 className="text-sm font-bold uppercase tracking-wider text-navy-800">Change password</h2>
          <p className="mt-0.5 text-xs text-slate-500">Leave blank to keep your current password.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="label" htmlFor="newPassword">New password</label>
              <input id="newPassword" type="password" autoComplete="new-password" className="input" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="confirm">Confirm new password</label>
              <input id="confirm" type="password" autoComplete="new-password" className="input" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
            </div>
          </div>
        </section>
        <div className="flex gap-2">
          <button className="btn-gold" disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save Profile
          </button>
          <button type="button" className="btn-ghost" onClick={() => router.back()}>
            Cancel
          </button>
        </div>
      </form>
    </>
  );
}
