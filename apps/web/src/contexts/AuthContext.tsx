"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import { useLocale } from "@/contexts/LocaleContext";
import {
  getFirebaseAuth,
  googleAuthProvider,
  isFirebaseConfigured,
} from "@/lib/firebase/client";
import type { TranslationKey } from "@/i18n";

function getAuthErrorCode(err: unknown): string {
  return typeof err === "object" && err !== null && "code" in err
    ? String((err as { code?: unknown }).code)
    : "";
}

function formatAuthError(
  err: unknown,
  t: (key: TranslationKey) => string
): string {
  const code = getAuthErrorCode(err);

  switch (code) {
    case "auth/unauthorized-domain":
      return t("auth.errorUnauthorizedDomain");
    case "auth/popup-closed-by-user":
      return t("auth.errorPopupClosed");
    case "auth/popup-blocked":
      return t("auth.errorPopupBlocked");
    case "auth/too-many-requests":
      return t("auth.errorTooManyRequests");
    default:
      return err instanceof Error ? err.message : t("auth.errorGeneric");
  }
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  configured: boolean;
  error: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { t } = useLocale();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!auth) return;

    let active = true;
    let redirectDone = false;
    let authStateDone = false;

    const finishLoadingIfReady = () => {
      if (active && redirectDone && authStateDone) {
        setLoading(false);
      }
    };

    getRedirectResult(auth)
      .then((result) => {
        if (active && result?.user) {
          setUser(result.user);
        }
      })
      .catch((err) => {
        if (active) {
          setError(formatAuthError(err, t));
        }
      })
      .finally(() => {
        redirectDone = true;
        finishLoadingIfReady();
      });

    const unsub = onAuthStateChanged(auth, (nextUser) => {
      if (!active) return;
      setUser(nextUser);
      authStateDone = true;
      finishLoadingIfReady();
    });

    return () => {
      active = false;
      unsub();
    };
  }, [t]);

  const signInWithGoogle = async () => {
    const auth = getFirebaseAuth();
    if (!auth) {
      setError(t("auth.errorNotConfigured"));
      return;
    }
    setError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      const code = getAuthErrorCode(err);
      if (
        code === "auth/popup-blocked" ||
        code === "auth/operation-not-supported-in-this-environment"
      ) {
        try {
          await signInWithRedirect(auth, googleAuthProvider);
          return;
        } catch (redirectErr) {
          setError(formatAuthError(redirectErr, t));
          return;
        }
      }
      setError(formatAuthError(err, t));
    }
  };

  const signOut = async () => {
    const auth = getFirebaseAuth();
    if (!auth) return;
    await firebaseSignOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        configured: isFirebaseConfigured,
        error,
        signInWithGoogle,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
