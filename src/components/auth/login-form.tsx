"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { type LoginValues, loginSchema } from "@/features/auth/schemas";
import { notify } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type LoginFormProps = {
  defaultEmail?: string;
};

export function LoginForm({ defaultEmail = "" }: LoginFormProps) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: defaultEmail,
      password: "",
    },
  });

  const onSubmit = (values: LoginValues) => {
    setFormError(null);

    setIsSubmitting(true);

    void (async () => {
      try {
        const csrfResponse = await fetch("/api/auth/csrf", {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
        });

        if (!csrfResponse.ok) {
          throw new Error("csrf");
        }

        const { csrfToken } = (await csrfResponse.json()) as { csrfToken?: string };

        if (!csrfToken) {
          throw new Error("missing-csrf");
        }

        const callbackUrl = `${window.location.origin}/dashboard`;
        const body = new URLSearchParams({
          email: values.email,
          password: values.password,
          csrfToken,
          callbackUrl,
          json: "true",
        });

        const signInResponse = await fetch("/api/auth/callback/credentials", {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body,
          redirect: "follow",
        });

        if (!signInResponse.ok) {
          throw new Error("signin");
        }

        const sessionResponse = await fetch("/api/auth/session", {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
        });

        if (!sessionResponse.ok) {
          throw new Error("session");
        }

        const session = (await sessionResponse.json()) as {
          user?: { id?: string };
        };

        if (!session.user?.id) {
          setFormError("Incorrect email or password.");
          notify.error("Login failed", "Check your credentials and try again.");
          return;
        }

        router.push("/dashboard");
        router.refresh();
      } catch {
        setFormError("Sign in could not be completed right now.");
        notify.error("Login failed", "Please try again in a moment.");
      } finally {
        setIsSubmitting(false);
      }
    })();
  };

  return (
    <Card className="mx-auto max-w-xl overflow-hidden">
      <CardHeader>
        <CardTitle>Sign in</CardTitle>
        <CardDescription>
          Access your wardrobe intelligence workspace and saved profile.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <form noValidate className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" {...register("email")} />
            {errors.email ? <p className="text-sm text-destructive">{errors.email.message}</p> : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              {...register("password")}
            />
            {errors.password ? (
              <p className="text-sm text-destructive">{errors.password.message}</p>
            ) : null}
          </div>
          {formError ? (
            <div className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              {formError}
            </div>
          ) : null}
          <Button className="w-full" type="submit" disabled={isSubmitting}>
            {isSubmitting ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}
            Continue
          </Button>
        </form>
        <div className="flex items-center justify-between rounded-[1.25rem] border border-border/70 bg-background/70 px-4 py-3 text-sm">
          <span className="text-muted-foreground">No account yet?</span>
          <Link className="font-medium text-primary" href="/signup">
            Create one
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
