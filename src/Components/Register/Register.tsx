import { useState, useEffect, type FormEvent } from "react";
import { Lock, Mail, MapPin, Phone, User } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { userRegister } from "../../Api/Auth";
import { useAuth } from "../../Context/UserContext";
import AuthLayout from "../ui/AuthLayout";
import Button from "../ui/Button";
import GoogleSignIn from "../ui/GoogleSignIn";
import { Input } from "../ui/Field";
import { Alert } from "../ui/Feedback";

export default function RegisterPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    mobileNo: "",
    city: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");
  const { token } = useAuth();

  useEffect(() => {
    if (token) navigate("/");
  }, [token, navigate]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const validateForm = () => {
    if (!formData.firstName || !formData.lastName || !formData.mobileNo || !formData.password) {
      setError("Please fill in all required fields.");
      return false;
    }
    if (formData.firstName.length > 40) {
      setError("First name must be less than 40 characters.");
      return false;
    }
    if (formData.lastName.length > 100) {
      setError("Last name must be less than 100 characters.");
      return false;
    }
    if (!/^[0-9+\-\s()]{10,15}$/.test(formData.mobileNo)) {
      setError("Please enter a valid mobile number (10–15 digits).");
      return false;
    }
    if (formData.email && !/\S+@\S+\.\S+/.test(formData.email)) {
      setError("Please enter a valid email address.");
      return false;
    }
    if (formData.email && formData.email.length > 100) {
      setError("Email must be less than 100 characters.");
      return false;
    }
    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return false;
    }
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return false;
    }
    return true;
  };

  const handleRegister = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { confirmPassword: _omit, ...registerData } = formData;
      const response = await userRegister({
        ...registerData,
        firstName: registerData.firstName.trim(),
        lastName: registerData.lastName.trim(),
        mobileNo: registerData.mobileNo.trim(),
        city: registerData.city.trim(),
        email: registerData.email.trim(),
        role: "user",
      });

      if (response.success) {
        setSuccess("Account created! Redirecting you to sign in…");
        setTimeout(() => navigate("/login"), 1500);
      } else {
        setError(response.message || "Registration failed. Please try again.");
      }
    } catch (err: any) {
      if (err.response) {
        setError(err.response.data?.message || err.response.data?.error || "Registration failed. Please try again.");
      } else if (err.request) {
        setError("Network error. Please check your connection.");
      } else {
        setError(err.message || "Registration failed. Please try again.");
      }
      console.error("Registration error:", err);
    } finally {
      setLoading(false);
    }
  };

  const passwordsMismatch = !!formData.confirmPassword && formData.password !== formData.confirmPassword;

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join in seconds and book your first wash today."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
            Sign in
          </Link>
        </>
      }
    >
      <GoogleSignIn dividerText="or register with email" />
      <form onSubmit={handleRegister} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="First name" name="firstName" required value={formData.firstName} onChange={handleChange} placeholder="John" maxLength={40} icon={<User />} autoComplete="given-name" />
          <Input label="Last name" name="lastName" required value={formData.lastName} onChange={handleChange} placeholder="Doe" maxLength={100} autoComplete="family-name" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Mobile number" name="mobileNo" type="tel" required value={formData.mobileNo} onChange={handleChange} placeholder="98765 43210" maxLength={15} icon={<Phone />} autoComplete="tel" />
          <Input label="City" name="city" value={formData.city} onChange={handleChange} placeholder="Kochi" icon={<MapPin />} autoComplete="address-level2" />
        </div>
        <Input label="Email address" name="email" type="email" value={formData.email} onChange={handleChange} placeholder="you@example.com" maxLength={100} icon={<Mail />} hint="Optional, used for booking receipts" autoComplete="email" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Password" name="password" type="password" required value={formData.password} onChange={handleChange} placeholder="Min. 6 characters" icon={<Lock />} autoComplete="new-password" />
          <Input label="Confirm password" name="confirmPassword" type="password" required value={formData.confirmPassword} onChange={handleChange} placeholder="Re-enter password" error={passwordsMismatch ? "Passwords don't match" : undefined} autoComplete="new-password" />
        </div>

        {error && <Alert tone="error">{error}</Alert>}
        {success && <Alert tone="success">{success}</Alert>}

        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={loading}
          disabled={!formData.firstName || !formData.lastName || !formData.mobileNo || !formData.password || !formData.confirmPassword}
        >
          {loading ? "Creating account…" : "Create account"}
        </Button>

        <p className="text-center text-xs text-slate-400">By creating an account you agree to our <Link to="/privacy" target="_blank" className="underline hover:text-brand-600">Privacy Policy</Link>.</p>
      </form>
    </AuthLayout>
  );
}
