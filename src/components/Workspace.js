import Link from "next/link";
import { Pencil, BookOpen, Video, Megaphone, CalendarDays, ChevronRight, UserCog } from "lucide-react";
import { connectDB } from "@/lib/db";
import { Models } from "@/models";
import { RESOURCES } from "@/lib/resources";
import { Badge, fmtDate, DocumentList } from "./ui";

const DAY = 86400000;

function utcToday() {
  const n = new Date();
  return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()));
}

// Next date an announcement happens: weekly ones repeat on the same weekday.
function nextDate(a, today) {
  const d = new Date(a.date);
  if (a.repeat === "Weekly") {
    if (d > today) return d;
    return new Date(today.getTime() + ((d.getUTCDay() - today.getUTCDay() + 7) % 7) * DAY);
  }
  return d;
}

function whenLabel(date, today) {
  const diff = Math.round((date - today) / DAY);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  return fmtDate(date, { weekday: "short", month: "short", day: "numeric" });
}

export async function upcomingAnnouncements(user, { all = false, days = 30, limit = 8 } = {}) {
  await connectDB();
  const today = utcToday();
  const rows = await Models.announcements.find({ $or: [{ repeat: "Weekly" }, { date: { $gte: today } }] }).lean();
  return rows
    .filter((a) => all || !a.batch || !user?.batch || a.batch.trim().toLowerCase() === user.batch.trim().toLowerCase())
    .map((a) => ({ ...a, next: nextDate(a, today) }))
    .filter((a) => a.next - today <= days * DAY)
    .sort((a, b) => a.next - b.next)
    .slice(0, limit);
}

export function Announcements({ items, isAdmin }) {
  const today = utcToday();
  return (
    <section className="card p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-semibold text-navy-900">
          <Megaphone className="h-5 w-5 text-gold-600" /> Holidays &amp; Announcements
        </h2>
        {isAdmin && (
          <Link href="/announcements" className="text-sm font-medium text-royal-600 hover:underline">
            Manage
          </Link>
        )}
      </div>
      {items.length ? (
        <ul className="space-y-2">
          {items.map((a) => {
            const isToday = a.next - today === 0;
            return (
              <li key={a._id} className={`flex gap-3 rounded-xl border p-3 ${isToday ? "border-sky-300 bg-sky-50" : "border-slate-200 bg-white"}`}>
                <div className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg text-center ${isToday ? "bg-sky-600 text-white" : "bg-navy-900 text-white"}`}>
                  <span className="text-[10px] font-semibold uppercase">{a.next.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" })}</span>
                  <span className="text-lg font-bold leading-none">{a.next.getUTCDate()}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-navy-900">{a.title}</p>
                    <Badge value={a.type} />
                    {a.repeat === "Weekly" && <span className="rounded-full bg-royal-100 px-2 py-0.5 text-[11px] font-semibold text-royal-600">Weekly</span>}
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-slate-500">
                    <CalendarDays className="mr-1 inline h-3.5 w-3.5" />
                    {whenLabel(a.next, today)}
                    {a.batch ? ` · ${a.batch}` : ""}
                  </p>
                  {a.description && <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{a.description}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-lg bg-slate-50 px-3 py-6 text-center text-sm text-slate-500">No holidays or announcements in the next 30 days.</p>
      )}
    </section>
  );
}

// The trainee workspace: welcome banner, profile, documents, training modules and announcements.
export default async function Workspace({ userId, isAdmin }) {
  await connectDB();
  const [u, syllabusCount, lectureCount] = await Promise.all([
    Models.users.findById(userId).lean(),
    Models.syllabus.countDocuments(),
    Models.lectures.countDocuments(),
  ]);
  if (!u) return <p>Profile not found.</p>;
  const announcements = await upcomingAnnouncements(u, { all: isAdmin });

  const info = [
    ["Name", u.name],
    ["Phone", u.phone],
    ["Email", u.email],
    ["Joining Date", fmtDate(u.joiningDate)],
    ["Father Name", u.fatherName],
    ["Mother Name", u.motherName],
    ["User ID", u.employeeId],
    ["Batch", u.batch],
  ];
  const docs = RESOURCES.users.sections.find((s) => s.title === "Documents").fields.map((f) => [f.label, u[f.name]]);

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl p-6 text-white shadow-lg sm:p-8">
        <div className="absolute inset-0 bg-[linear-gradient(110deg,#0a1a45_0%,#0f2560_45%,#1d4fd1_75%,#d4a017_125%)]" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
              {u.role === "student" ? "Dispatcher trainee workspace" : "My workspace"}
            </p>
            <h1 className="mt-2 text-3xl font-bold">Welcome back, {u.name}</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-200">
              Use this dashboard to practice the dispatcher workflow, keep your profile current, and get ready for the next training modules.
            </p>
            <div className="mt-3 flex gap-2">
              <Badge value={u.role} />
              {u.status && <Badge value={u.status} />}
            </div>
          </div>
          <Link href="/profile/edit" className="btn-gold self-start">
            <Pencil className="h-4 w-4" /> Edit Profile
          </Link>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card p-5 sm:p-6 lg:col-span-2">
          <h2 className="mb-4 font-semibold text-navy-900">Profile Overview</h2>
          <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            {info.map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{k}</dt>
                <dd className="mt-1 break-words text-sm text-slate-900">{v || <span className="text-slate-400">—</span>}</dd>
              </div>
            ))}
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Address</dt>
              <dd className="mt-1 whitespace-pre-line text-sm text-slate-900">{u.address || <span className="text-slate-400">—</span>}</dd>
            </div>
          </dl>
        </section>

        <section className="card flex flex-col p-5 sm:p-6">
          <h2 className="mb-2 font-semibold text-navy-900">Documents</h2>
          <DocumentList docs={docs} />
          <Link href="/profile/edit" className="btn-gold mt-4 w-full">
            <UserCog className="h-4 w-4" /> Update Profile Details
          </Link>
        </section>
      </div>

      <section className="card p-5 sm:p-6">
        <h2 className="mb-4 font-semibold text-navy-900">Training Modules</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            ["/syllabus", BookOpen, "Syllabus", "View topics and available PDFs.", `${syllabusCount} topics`],
            ["/lectures", Video, "Daily Lectures", "Open lectures shared for your batches.", `${lectureCount} lectures`],
          ].map(([href, Icon, title, text, count]) => (
            <Link key={href} href={href} className="group flex items-center gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-royal-500 hover:bg-royal-50/50">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-royal-100 text-royal-600">
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-navy-900">{title}</span>
                <span className="block text-sm text-slate-500">{text}</span>
              </span>
              <span className="hidden text-xs font-semibold text-slate-400 sm:block">{count}</span>
              <ChevronRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-royal-600" />
            </Link>
          ))}
        </div>
      </section>

      <Announcements items={announcements} isAdmin={isAdmin} />
    </div>
  );
}
