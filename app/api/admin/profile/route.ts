import { db } from "@/lib/db";
import {
  admin,
  body,
  failure,
  json,
  rateLimit,
  sameOrigin,
} from "@/lib/security";
import { profileInput } from "@/lib/validation";
export const runtime = "nodejs";
export async function GET() {
  if (!(await admin())) return failure("Unauthorized", 401);
  const data = await db.profile.findUnique({ where: { id: "main" } });
  return json({ data });
}
export async function PATCH(request: Request) {
  if (!(await admin())) return failure("Unauthorized", 401);
  if (!sameOrigin(request)) return failure("Invalid origin", 403);
  try {
    if (!(await rateLimit(request, "admin-profile", 30, 3600)))
      return failure("Too many requests", 429);
    // Partial: the profile editor sends everything, the settings page only its own
    // switches. Omitted fields are left untouched instead of being reset.
    const parsed = profileInput.partial().safeParse(await body(request, 65536));
    if (!parsed.success)
      return json(
        { error: "Invalid profile", issues: parsed.error.flatten() },
        400,
      );
    const { extras, ...fields } = parsed.data;
    const data = await db.profile.update({
      where: { id: "main" },
      data: {
        ...fields,
        ...(extras !== undefined && { extras: extras ?? {} }),
      },
    });
    return json({ data });
  } catch (error) {
    console.error("admin profile PATCH", error);
    // In development, surface the real cause (e.g. a stale Prisma client) in the editor.
    const detail =
      process.env.NODE_ENV !== "production" && error instanceof Error
        ? `: ${error.message.split("\n").filter(Boolean).at(-1)}`
        : "";
    return failure(`Could not save profile${detail}`, 503);
  }
}
