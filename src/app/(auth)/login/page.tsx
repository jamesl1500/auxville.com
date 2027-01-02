import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { logIn } from "@/app/actions/auth";
import { AuthCard } from "@/components/auth-card";
import { ActionForm, Field, Message } from "@/components/form";
import { Loading } from "@/components/loading";
import { localPath } from "@/lib/paths";

export const metadata: Metadata = { title: "Log in" };

export default function LogInPage(props: PageProps<"/login">) {
  return (
    <Suspense fallback={<Loading />}>
      <LogInContent {...props} />
    </Suspense>
  );
}

async function LogInContent({ searchParams }: PageProps<"/login">) {
  const { next, link } = await searchParams;
  return (
    <AuthCard title="Welcome home">
      {link === "expired" && (
        <Message
          state={{
            error:
              "That email link expired or was opened in a different browser. If you just signed up, try logging in.",
          }}
        />
      )}
      <ActionForm action={logIn} submit="Log in">
        <input type="hidden" name="next" value={localPath(next)} />
        <Field label="Email" name="email" type="email" required autoComplete="email" />
        <Field
          label="Password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
        />
      </ActionForm>
      <p className="flex flex-wrap justify-between gap-2">
        <Link href="/forgot-password" className="link">
          Forgot your password?
        </Link>
        <Link href="/signup" className="link">
          Sign up
        </Link>
      </p>
    </AuthCard>
  );
}
