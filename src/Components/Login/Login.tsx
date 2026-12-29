import { useState, useEffect, type FormEvent } from "react";
import { Lock, Mail } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { userLogin } from "../../Api/Auth";
import { useAuth } from "../../Context/UserContext";
import AuthLayout from "../ui/AuthLayout";
import Button from "../ui/Button";
import GoogleSignIn from "../ui/GoogleSignIn";
import { Input } from "../ui/Field";
import { Alert } from "../ui/Feedback";

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");
  const { token, login } = useAuth();

  // Redirect if already logged in
  useEffect(() => {
    if (token && !success) navigate("/");
  }, [token, navigate, success]);

  const handleLogin = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!email || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      const trimmedEmail = email.trim();
      const response = await userLogin({ email: trimmedEmail, password });
      // Backend returns { success, message, token, user }; older builds nested it under `result`.
      const payload = response?.result ?? response;
      const newToken = payload?.token;
      const loginUser = payload?.user;

      if (!response?.success || !newToken) {
        setError(response?.message === "authentication failed" || !response?.message
          ? "Incorrect email or password."
          : response.message);
        return;
      }

      login(newToken, loginUser);
      localStorage.setItem("email", trimmedEmail);

      let fullName = "there";
      if (loginUser?.firstName) fullName = loginUser.firstName;
      else if (loginUser?.name) fullName = loginUser.name;
      setSuccess(`Welcome back, ${fullName}! Taking you home…`);

      setTimeout(() => navigate("/"), 1200);
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || "We couldn't sign you in. Please check your email and password.");
      console.error("Login error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to book and manage your car wash slots."
      footer={
        <>
          New here?{" "}
          <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">
            Create an account
          </Link>
        </>
      }
    >
      <GoogleSignIn dividerText="or sign in with email" />
      <form onSubmit={handleLogin} className="space-y-5" noValidate>
        <Input
          label="Email address"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          icon={<Mail />}
        />
        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          icon={<Lock />}
        />

        {error && <Alert tone="error">{error}</Alert>}
        {success && <Alert tone="success">{success}</Alert>}

        <Button type="submit" size="lg" fullWidth loading={loading} disabled={!email || !password}>
          {loading ? "Signing in…" : "Sign in"}
        </Button>

        <p className="text-center text-xs text-slate-400">
          Own a wash center?{" "}
          <Link to="/owner/login" className="font-semibold text-slate-600 hover:text-brand-600">
            Sign in to the business portal
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
