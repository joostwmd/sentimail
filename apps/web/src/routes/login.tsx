import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import SignInForm from "@/components/sign-in-form";
import SignUpForm from "@/components/sign-up-form";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>) => {
    const redirect =
      typeof search.redirect === "string" && search.redirect.length > 0
        ? search.redirect
        : undefined;
    return { redirect };
  },
  component: RouteComponent,
});

function RouteComponent() {
  const [showSignIn, setShowSignIn] = useState(false);
  const { redirect } = Route.useSearch();

  return showSignIn ? (
    <SignInForm redirectTo={redirect} onSwitchToSignUp={() => setShowSignIn(false)} />
  ) : (
    <SignUpForm redirectTo={redirect} onSwitchToSignIn={() => setShowSignIn(true)} />
  );
}
