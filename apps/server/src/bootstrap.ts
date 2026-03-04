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
 * On first run (no org in DB), create org and admin from env vars.
 * Idempotent: skips when org already exists.
 */
export async function bootstrapOrgAndAdmin(): Promise<void> {
  const orgCount = await db.select().from(organization).limit(1);
  if (orgCount.length > 0) {
    console.log("Bootstrap skipped — org already exists");
    return;
  }

  const email = env.ADMIN_EMAIL;
  const password = env.ADMIN_PASSWORD;
  const orgName = env.ORG_NAME;

  if (!email || !password || !orgName) {
    console.warn(
      "Bootstrap skipped — ADMIN_EMAIL, ADMIN_PASSWORD, and ORG_NAME must be set when no organization exists"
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
    });

    if (!user) {
      console.error("Bootstrap failed — could not create admin user");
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

    console.log("Bootstrap complete: org and admin created");
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (
      message.includes("already exists") ||
      message.includes("duplicate") ||
      message.toLowerCase().includes("unique")
    ) {
      console.warn("Bootstrap skipped — user or org may already exist:", message);
      return;
    }
    console.error("Bootstrap failed:", err);
  }
}
