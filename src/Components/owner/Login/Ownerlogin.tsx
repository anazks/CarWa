import { useState, useEffect, type FormEvent } from "react";
import { Lock, Mail } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { shopLogin } from "../../../Api/Auth";
import { useAuth } from "../../../Context/UserContext";
import AuthLayout from "../../ui/AuthLayout";
import Button from "../../ui/Button";
import { Input } from "../../ui/Field";
import { Alert } from "../../ui/Feedback";

export default function OwnerLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");
  const { token, login } = useAuth();

  // Redirect if already logged in
  useEffect(() => {
    if (token && !success) navigate("/owner");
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
      const response = await shopLogin({ email: email.trim(), password });
      const { token: newToken, user: loginUser } = response; // { success, token, user }
      if (!newToken) throw new Error("No token received from server.");

      login(newToken, loginUser);

      let fullName = "Partner";
      if (loginUser?.firstName) fullName = loginUser.firstName;
      else if (loginUser?.name) fullName = loginUser.name;
      setSuccess(`Welcome back, ${fullName}! Opening your dashboard…`);

      setTimeout(() => {
        navigate(loginUser?.shopId ? "/owner" : "/owner/addShop");
      }, 1200);
    } catch (err: any) {
      console.error("Owner Login error:", err);
      setError(err.response?.data?.message || err.message || "Login failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      audience="owner"
      title="Business sign in"
      subtitle="Manage bookings, services and hours for your wash center."
      footer={
        <>
          New to the platform?{" "}
          <Link to="/owner/register" className="font-semibold text-brand-600 hover:text-brand-700">
            Register your center
          </Link>
        </>
      }
    >
      <form onSubmit={handleLogin} className="space-y-5" noValidate>
        <Input label="Work email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="owner@yourwash.com" icon={<Mail />} />
        <Input label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" icon={<Lock />} />

        {error && <Alert tone="error">{error}</Alert>}
        {success && <Alert tone="success">{success}</Alert>}

        <Button type="submit" size="lg" fullWidth loading={loading} disabled={!email || !password}>
          {loading ? "Signing in…" : "Sign in to dashboard"}
        </Button>

        <p className="text-center text-xs text-slate-400">
          Looking to book a wash?{" "}
          <Link to="/login" className="font-semibold text-slate-600 hover:text-brand-600">
            Customer sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
