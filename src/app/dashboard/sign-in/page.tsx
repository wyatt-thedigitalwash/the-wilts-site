import type { Metadata } from "next";
import { redirect } from "next/navigation";

import SignInForm from "@/components/dashboard/SignInForm";
import { allowedUser, supabaseSession } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Sign in | Olivia and Tucker's dashboard",
  description: "Private sign in for Olivia and Tucker's wedding dashboard.",
  robots: { index: false, follow: false },
};

export default async function SignInPage() {
  const { data } = await (await supabaseSession()).auth.getUser();
  if (allowedUser(data.user?.email)) redirect("/dashboard");
  return (
    <main data-immersive data-wash className="relative flex min-h-svh flex-1 items-center justify-center px-4 py-10">
      <SignInForm />
    </main>
  );
}
