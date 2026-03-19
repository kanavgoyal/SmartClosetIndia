"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { signUpAction } from "@/features/auth/actions";
import { type SignupValues, signupSchema } from "@/features/auth/schemas";
import { notify } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function SignupForm() {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = (values: SignupValues) => {
    setFormError(null);

    startTransition(async () => {
      const result = await signUpAction(values);

      if (!result.success) {
        setFormError(result.message);
        Object.entries(result.fieldErrors ?? {}).forEach(([field, messages]) => {
          if (!messages?.length) {
            return;
          }

          setError(field as keyof SignupValues, {
            type: "server",
            message: messages[0],
          });
        });
        notify.error("Signup failed", result.message);
        return;
      }

      const signInResult = await signIn("credentials", {
        email: values.email,
        password: values.password,
        redirect: false,
      });

      if (signInResult?.error) {
        notify.error("Account created", "Please sign in with your new credentials.");
        router.push(`/login?email=${encodeURIComponent(values.email)}`);
        return;
      }

      notify.success("Account created", "Let's personalize your Smart Closet AI profile.");
      router.push("/onboarding");
      router.refresh();
    });
  };

  return (
    <Card className="mx-auto max-w-xl overflow-hidden">
      <CardHeader>
        <CardTitle>Create account</CardTitle>
        <CardDescription>
          Set up your account first, then finish onboarding in one guided flow.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <form noValidate className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-2">
            <Label htmlFor="name">Full name</Label>
            <Input id="name" autoComplete="name" {...register("name")} />
            {errors.name ? <p className="text-sm text-destructive">{errors.name.message}</p> : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" {...register("email")} />
            {errors.email ? <p className="text-sm text-destructive">{errors.email.message}</p> : null}
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                {...register("password")}
              />
              {errors.password ? (
                <p className="text-sm text-destructive">{errors.password.message}</p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm password</Label>
              <Input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                {...register("confirmPassword")}
              />
              {errors.confirmPassword ? (
                <p className="text-sm text-destructive">{errors.confirmPassword.message}</p>
              ) : null}
            </div>
          </div>
          {formError ? (
            <div className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              {formError}
            </div>
          ) : null}
          <Button className="w-full" type="submit" disabled={isPending}>
            {isPending ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}
            Create account
          </Button>
        </form>
        <div className="flex items-center justify-between rounded-[1.25rem] border border-border/70 bg-background/70 px-4 py-3 text-sm">
          <span className="text-muted-foreground">Already have an account?</span>
          <Link className="font-medium text-primary" href="/login">
            Sign in
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
