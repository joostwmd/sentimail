import { auth } from "@sentimail/auth";
import { db } from "@sentimail/db";
import { organization } from "@sentimail/db/schema/auth";
import { env } from "@sentimail/env/server";

/**
 * Slugify: lowercase, replace spaces/special chars with hyphens, collapse multiple hyphens.
 */
function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "") || "organization";
}

/**
 * On first run (no org in DB), seed org and admin from env vars.
 * Idempotent: skips when org already exists.
 *
 * Admin creation uses auth.api.signUpEmail with an X-Seed header set to BETTER_AUTH_SECRET.
 * The invite-only hook in auth checks for this header and allows the request when it matches,
 * so seeding can create the first admin without a pending invitation. This is an explicit
 * opt-in: only our server (which holds the secret) can send valid seed requests.
 */
export async function seedOrgAndAdmin(): Promise<void> {
  const orgCount = await db.select().from(organization).limit(1);
  if (orgCount.length > 0) {
    console.log("Seed skipped — org already exists");
    return;
  }

  const email = env.ADMIN_EMAIL;
  const password = env.ADMIN_PASSWORD;
  const orgName = env.ORG_NAME;

  if (!email || !password || !orgName) {
    console.warn(
      "Seed skipped — ADMIN_EMAIL, ADMIN_PASSWORD, and ORG_NAME must be set when no organization exists"
    );
    return;
  }

  try {
    const { user } = await auth.api.signUpEmail({
      body: {
        email,
        password,
        name: email.split("@")[0] || "Admin",
      },
      headers: new Headers({
        "X-Seed": env.BETTER_AUTH_SECRET,
      }),
    });

    if (!user) {
      console.error("Seed failed — could not create admin user");
      return;
    }

    const slug = slugify(orgName);
    await auth.api.createOrganization({
      body: {
        name: orgName,
        slug,
        userId: user.id,
        keepCurrentActiveOrganization: false,
      },
    });
    // createOrganization adds userId as owner by default (creatorRole)

    console.log("Seed complete: org and admin created");
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (
      message.includes("already exists") ||
      message.includes("duplicate") ||
      message.toLowerCase().includes("unique")
    ) {
      console.warn("Seed skipped — user or org may already exist:", message);
      return;
    }
    console.error("Seed failed:", err);
  }
}
