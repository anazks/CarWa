import { useEffect, useRef, useState } from "react";
import { isAxiosError } from "axios";
import { userGoogleSignIn } from "../../Api/Auth";
import { loadGoogleId, setGoogleCredentialHandler } from "../../config/google";
import { useAuth } from "../../Context/UserContext";
import { Alert, InlineLoader } from "./Feedback";

const FAILED = "Google sign-in failed. Please try again.";

/**
 * "Continue with Google" button plus the "or with email" divider.
 * On success it logs the customer in; the host page redirects once `token` is set.
 */
export default function GoogleSignIn({ dividerText }: { dividerText: string }) {
  const { login } = useAuth();
  const buttonRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    setGoogleCredentialHandler(async (idToken) => {
      if (!idToken) {
        setError(FAILED);
        return;
      }
      setError("");
      setLoading(true);
      try {
        const res = await userGoogleSignIn(idToken);
        if (cancelled) return;
        if (!res?.success || !res?.token) {
          setError(res?.message || FAILED);
          return;
        }
        if (res.user?.email) localStorage.setItem("email", res.user.email);
        login(res.token, res.user);
      } catch (err) {
        console.error("Google sign-in error:", err);
        if (cancelled) return;
        setError(
          isAxiosError(err) && !err.response
            ? "Network error. Please check your connection."
            : FAILED
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    });

    loadGoogleId()
      .then((api) => {
        const el = buttonRef.current;
        if (cancelled || !el) return;
        el.replaceChildren();
        api.renderButton(el, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "rectangular",
          logo_alignment: "center",
          // Google allows 200-400px.
          width: Math.min(400, Math.max(200, Math.floor(el.clientWidth))),
        });
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setError("Google sign-in couldn't load. You can still use your email below.");
      });

    return () => {
      cancelled = true;
      setGoogleCredentialHandler(null);
    };
  }, [login]);

  return (
    <div className="mb-6 space-y-5">
      {loading && <InlineLoader label="Signing in with Google…" />}
      {/* Kept mounted while loading: Google renders its iframe into this node. */}
      <div ref={buttonRef} className={`flex w-full justify-center ${ready ? "min-h-11" : ""} ${loading ? "hidden" : ""}`} />
      {error && <Alert tone="error">{error}</Alert>}
      <div className="flex items-center gap-3 text-xs font-medium text-slate-400">
        <span className="h-px flex-1 bg-slate-200" />
        {dividerText}
        <span className="h-px flex-1 bg-slate-200" />
      </div>
    </div>
  );
}
