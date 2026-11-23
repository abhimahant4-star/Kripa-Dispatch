import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { Models } from "@/models";
import { json, errorResponse } from "@/lib/api";

// What a logged-in person may change on their own profile (role, status, User ID and batch stay admin-only).
const SELF_FIELDS = ["name", "phone", "email", "fatherName", "motherName", "address", "matricFile", "tenthFile", "aadhaarFile"];

export async function GET() {
  const session = await getSession();
  if (!session) return json({ error: "Unauthorized" }, 401);
  await connectDB();
  const item = await Models.users.findById(session.sub).lean();
  if (!item) return json({ error: "Not found" }, 404);
  return json({ item });
}

export async function PUT(req) {
  const session = await getSession();
  if (!session) return json({ error: "Unauthorized" }, 401);
  try {
    await connectDB();
    const body = await req.json();
    const update = {};
    for (const k of SELF_FIELDS) if (k in body) update[k] = typeof body[k] === "string" ? body[k].trim() : body[k];
    if (!update.name) delete update.name;
    if (!update.email) delete update.email;
    if (body.newPassword) {
      if (String(body.newPassword).length < 6) return json({ error: "New password must be at least 6 characters" }, 400);
      update.password = await bcrypt.hash(String(body.newPassword), 10);
    }
    const doc = await Models.users.findById(session.sub);
    if (!doc) return json({ error: "Not found" }, 404);
    doc.set(update);
    await doc.save();
    return json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
