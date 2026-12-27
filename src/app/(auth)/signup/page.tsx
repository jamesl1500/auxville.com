import type { Metadata } from "next";
import Link from "next/link";
import { signUp } from "@/app/actions/auth";
import { AuthCard } from "@/components/auth-card";
import { ActionForm, Field } from "@/components/form";

export const metadata: Metadata = { title: "Sign up" };

export default function SignUpPage() {
  return (
    <AuthCard title="Get your crib">
      <ActionForm action={signUp} submit="Sign up">
        <Field label="Name" name="display_name" required maxLength={40} autoComplete="nickname" />
        <Field
          label="Username"
          name="username"
          required
          minLength={3}
          maxLength={20}
          pattern="[A-Za-z0-9_]+"
          autoCapitalize="none"
          autoComplete="username"
          hint="Your crib's address. Letters, numbers and underscores. You can't change it later."
        />
        <Field label="Email" name="email" type="email" required autoComplete="email" />
        <Field
          label="Password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          hint="At least 8 characters."
        />
        <label className="flex items-center gap-2">
          <input type="checkbox" name="age" required className="size-5" />
          I’m 13 or older
        </label>
      </ActionForm>
      <p>
        Already a neighbor?{" "}
        <Link href="/login" className="link">
          Log in
        </Link>
      </p>
    </AuthCard>
  );
}
