import type { Metadata } from "next";
import { setPassword } from "@/app/actions/auth";
import { AuthCard } from "@/components/auth-card";
import { ActionForm, Field } from "@/components/form";

export const metadata: Metadata = { title: "Set a new password" };

export default function NewPasswordPage() {
  return (
    <AuthCard title="Set a new password">
      <ActionForm action={setPassword} submit="Save password">
        <Field
          label="New password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          hint="At least 8 characters."
        />
      </ActionForm>
    </AuthCard>
  );
}
