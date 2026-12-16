"use client";

import { useActionState, useState } from "react";
import type { LoginState } from "@/app/staff/login/actions";

interface LoginFormProps {
  action: (state: LoginState, formData: FormData) => Promise<LoginState>;
  nextPath?: string;
}

const MESSAGES: Record<string, string> = {
  invalid: "Email ou mot de passe incorrect.",
  no_access: "Ce compte n'a pas accès à l'espace personnel. Contactez le gérant.",
  config:
    "Configuration Supabase manquante : renseignez NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY et SITE_URL dans .env.local, puis redémarrez le serveur.",
};

export function LoginForm({ action, nextPath }: LoginFormProps) {
  const [state, formAction, pending] = useActionState(action, null);
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const errorKey = localError ?? state?.error ?? null;
  const errorMessage = errorKey
    ? (MESSAGES[errorKey] ?? "Connexion impossible. Réessayez.")
    : null;

  function validate(): string | null {
    const trimmed = email.trim();
    if (!trimmed) return "Saisissez votre adresse email.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      return "L'adresse email n'est pas valide.";
    }
    if (password.length === 0) return "Saisissez votre mot de passe.";
    if (password.length < 8) return "Le mot de passe contient au moins 8 caractères.";
    return null;
  }

  return (
    <form
      action={formAction}
      noValidate
      onSubmit={(event) => {
        const problem = validate();
        setLocalError(problem);
        if (problem) event.preventDefault();
      }}
      className="tawla-card mt-8 space-y-5 p-6 animate-fade-up"
    >
      {nextPath && <input type="hidden" name="next" value={nextPath} />}

      <div>
        <label htmlFor="login-email" className="block text-sm font-semibold text-ink">
          Email
        </label>
        <input
          id="login-email"
          type="email"
          name="email"
          required
          autoComplete="username"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (localError) setLocalError(null);
          }}
          aria-invalid={errorKey === "invalid" ? true : undefined}
          placeholder="vous@restaurant.tn"
          className="tawla-input mt-1.5"
        />
      </div>

      <div>
        <label htmlFor="login-password" className="block text-sm font-semibold text-ink">
          Mot de passe
        </label>
        <div className="relative mt-1.5">
          <input
            id="login-password"
            type={showPassword ? "text" : "password"}
            name="password"
            required
            minLength={8}
            autoComplete="current-password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              if (localError) setLocalError(null);
            }}
            aria-invalid={errorKey === "invalid" ? true : undefined}
            placeholder="••••••••"
            className="tawla-input pe-20"
          />
          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            aria-pressed={showPassword}
            aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
            className="absolute inset-y-1 end-1 rounded-lg px-3 text-xs font-semibold text-ink-soft hover:bg-cream-100"
          >
            {showPassword ? "Masquer" : "Afficher"}
          </button>
        </div>
      </div>

      {errorMessage && (
        <p
          role="alert"
          aria-live="assertive"
          className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800"
        >
          {errorMessage}
        </p>
      )}

      <button type="submit" disabled={pending} className="tawla-btn tawla-btn-primary w-full">
        {pending ? (
          <>
            <span
              aria-hidden="true"
              className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
            />
            Connexion…
          </>
        ) : (
          "Se connecter"
        )}
      </button>
    </form>
  );
}
