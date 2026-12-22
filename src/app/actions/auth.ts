"use server";

import { redirect } from "next/navigation";
import { createSession, destroySession, verifyCredentials } from "@/lib/auth";

export interface LoginState {
  error?: string;
  fieldErrors?: {
    identifier?: string;
    password?: string;
  };
}

export async function loginAction(
  _prevState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const identifier = String(formData.get("identifier") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const rememberMe = formData.get("remember") === "on";

  const fieldErrors: LoginState["fieldErrors"] = {};
  if (!identifier) {
    fieldErrors.identifier = "Masukkan email atau nomor HP yang terdaftar.";
  }
  if (!password) {
    fieldErrors.password = "Masukkan kata sandi Anda.";
  }

  if (fieldErrors.identifier || fieldErrors.password) {
    return { fieldErrors };
  }

  const user = verifyCredentials(identifier, password);
  if (!user) {
    return {
      error: "Email / No. HP atau kata sandi tidak sesuai. Silakan periksa kembali.",
    };
  }

  await createSession(user, rememberMe);
  redirect("/dashboard");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/login");
}

export async function idleLogoutAction(): Promise<void> {
  await destroySession();
  redirect("/login?reason=idle");
}
