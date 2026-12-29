import { useState, type FormEvent } from "react";
import { Lock, Mail, MapPin, Phone, User } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { shopRegister } from "../../../Api/Auth";
import AuthLayout from "../../ui/AuthLayout";
import Button from "../../ui/Button";
import { Input } from "../../ui/Field";
import { Alert } from "../../ui/Feedback";

export default function Register() {
  const navigate = useNavigate();
  const [firstName, setFirstName] = useState<string>("");
  const [lastName, setLastName] = useState<string>("");
  const [mobileNo, setMobileNo] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [city, setCity] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");

  const handleRegister = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!firstName || !lastName || !mobileNo || !email || !city || !password) {
      setError("Please fill in all fields.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email.");
      return;
    }
    if (!/^\d{10}$/.test(mobileNo)) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");
    try {
      const response = await shopRegister({ firstName, lastName, mobileNo, email, city, password });
      if (response.success) {
        setSuccess("Account created! Redirecting you to sign in…");
        setTimeout(() => navigate("/owner/login"), 1500);
      } else {
        throw new Error(response.message || "Registration failed.");
      }
    } catch (err: any) {
      console.error("Registration error:", err);
      setError(err.response?.data?.message || err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      audience="owner"
      title="List your wash center"
      subtitle="Create your business account. Setup takes about 5 minutes."
      footer={
        <>
          Already registered?{" "}
          <Link to="/owner/login" className="font-semibold text-brand-600 hover:text-brand-700">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleRegister} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="First name" required value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="John" maxLength={40} icon={<User />} autoComplete="given-name" />
          <Input label="Last name" required value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Doe" maxLength={100} autoComplete="family-name" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Mobile number" required type="tel" value={mobileNo} onChange={(e) => setMobileNo(e.target.value.replace(/\D/g, ""))} placeholder="9876543210" maxLength={10} icon={<Phone />} autoComplete="tel" />
          <Input label="City" required value={city} onChange={(e) => setCity(e.target.value)} placeholder="Kochi" icon={<MapPin />} autoComplete="address-level2" />
        </div>
        <Input label="Work email" required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="owner@yourwash.com" maxLength={100} icon={<Mail />} autoComplete="email" />
        <Input label="Password" required type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min. 6 characters" icon={<Lock />} autoComplete="new-password" />

        {error && <Alert tone="error">{error}</Alert>}
        {success && <Alert tone="success">{success}</Alert>}

        <Button type="submit" size="lg" fullWidth loading={loading} disabled={!firstName || !lastName || !mobileNo || !email || !city || !password}>
          {loading ? "Creating account…" : "Create business account"}
        </Button>

        <p className="text-center text-xs text-slate-400">By creating an account you agree to our <Link to="/privacy" target="_blank" className="underline hover:text-brand-600">Privacy Policy</Link>.</p>
      </form>
    </AuthLayout>
  );
}
