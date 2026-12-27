"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { localPath } from "@/lib/paths";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/lib/types";

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

async function confirmUrl(next: string) {
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? (await headers()).get("origin");
  return `${origin}/auth/confirm?next=${encodeURIComponent(next)}`;
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const username = text(form, "username").toLowerCase();
  const displayName = text(form, "display_name");
  const email = text(form, "email");
  const password = String(form.get("password") ?? "");

  if (!/^[a-z0-9_]{3,20}$/.test(username)) {
    return { error: "Usernames are 3 to 20 letters, numbers or underscores." };
  }
  if (!displayName || displayName.length > 40) return { error: "Add a name, up to 40 characters." };
  if (password.length < 8) return { error: "Use at least 8 characters for your password." };
  if (form.get("age") !== "on") return { error: "You need to be 13 or older to join." };

  const supabase = await createClient();
  const { data: taken } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", username)
    .maybeSingle();
  if (taken) return { error: `@${username} is taken. Try another username.` };

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { username, display_name: displayName },
      emailRedirectTo: await confirmUrl("/edit"),
    },
  });
  if (error) {
    // The profile trigger refuses reserved names and ones taken a moment ago.
    if (error.message.includes("Database error")) {
      return { error: `@${username} isn't available. Try another username.` };
    }
    return { error: error.message };
  }
  if (!data.session) return { notice: `Check ${email} for a link to finish signing up.` };
  redirect("/edit");
}

export async function logIn(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: text(form, "email"),
    password: String(form.get("password") ?? ""),
  });
  if (error?.code === "invalid_credentials")
    return { error: "That email and password don't match." };
  if (error) return { error: error.message };
  redirect(localPath(form.get("next")));
}

export async function logOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}

export async function sendReset(_: FormState, form: FormData): Promise<FormState> {
  const email = text(form, "email");
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: await confirmUrl("/new-password"),
  });
  if (error) return { error: error.message };
  return { notice: `If ${email} has an account, a reset link is on its way.` };
}

export async function setPassword(_: FormState, form: FormData): Promise<FormState> {
  const password = String(form.get("password") ?? "");
  if (password.length < 8) return { error: "Use at least 8 characters for your password." };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };
  redirect("/home");
}
