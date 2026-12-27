import type { Metadata } from "next";
import { sendReset } from "@/app/actions/auth";
import { AuthCard } from "@/components/auth-card";
import { ActionForm, Field } from "@/components/form";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <AuthCard title="Reset your password">
      <ActionForm action={sendReset} submit="Email me a link">
        <Field label="Email" name="email" type="email" required autoComplete="email" />
      </ActionForm>
    </AuthCard>
  );
}
