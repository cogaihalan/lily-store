import type { User } from "@supabase/supabase-js";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";

export async function syncSupabaseUserToDb(user: User) {
  const email = user.email ?? `${user.id}@no-email.local`;
  const metadata = user.user_metadata ?? {};
  const name =
    (metadata.full_name as string | undefined) ??
    (metadata.name as string | undefined) ??
    email.split("@")[0];
  const avatarUrl =
    (metadata.avatar_url as string | undefined) ??
    (metadata.picture as string | undefined) ??
    null;
  const provider =
    (user.app_metadata?.provider as string | undefined) ?? "google";

  await db
    .insert(users)
    .values({
      id: user.id,
      email,
      name,
      avatarUrl,
      provider,
    })
    .onConflictDoUpdate({
      target: users.id,
      set: {
        email: sql`excluded.email`,
        name: sql`excluded.name`,
        avatarUrl: sql`excluded.avatar_url`,
        provider: sql`excluded.provider`,
        updatedAt: sql`now()`,
      },
    });
}
