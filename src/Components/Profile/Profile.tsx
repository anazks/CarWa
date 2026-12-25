import { useState, useEffect } from "react";
import { Mail, Phone, MapPin, CalendarDays, LogOut, Pencil, Wallet, ChevronRight, History as HistoryIcon, ShieldCheck, RotateCcw, User } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getProfile } from "../../Api/Auth";
import { useAuth } from "../../Context/UserContext";
import Button from "../ui/Button";
import { Input } from "../ui/Field";
import { Alert, EmptyState, PageLoader, Panel } from "../ui/Feedback";

interface UserProfile {
  _id: string;
  firstName: string;
  lastName: string;
  mobileNo: string;
  city: string;
  email: string;
  role: string;
  totalBookings?: number;
  totalSpent?: string;
  memberSince?: string;
}

const defaultUser: UserProfile = {
  _id: "",
  firstName: "",
  lastName: "",
  mobileNo: "",
  city: "",
  email: "",
  role: "user",
  totalBookings: 0,
  totalSpent: "₹0",
  memberSince: new Date().toISOString().split("T")[0],
};

export default function Profile() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [userData, setUserData] = useState<UserProfile>(defaultUser);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ firstName?: string; lastName?: string; email?: string; mobileNo?: string }>({});

  useEffect(() => {
    fetchUserProfile();
  }, []);

  const fetchUserProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getProfile();
      const userProfile = response.data?.user;

      if (userProfile) {
        setUserData({
          _id: userProfile._id,
          firstName: userProfile.firstName || "",
          lastName: userProfile.lastName || "",
          mobileNo: userProfile.mobileNo || "",
          city: userProfile.city || "",
          email: userProfile.email || "",
          role: userProfile.role || "user",
          totalBookings: 0, // TODO: fetch from bookings API
          totalSpent: "₹0", // TODO: fetch from bookings API
          memberSince: userProfile.createdAt || new Date().toISOString().split("T")[0],
        });
      } else {
        setError("Failed to fetch profile");
      }
    } catch (err: any) {
      console.error("Error fetching profile:", err);
      setError(err.message || "An error occurred while fetching profile");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: keyof UserProfile, value: string) => {
    setUserData((prev) => ({ ...prev, [field]: value }));
  };

  const validateProfile = () => {
    const newErrors: typeof errors = {};

    if (!userData.firstName.trim()) newErrors.firstName = "First name is required";
    else if (!/^[A-Za-z\s]+$/.test(userData.firstName)) newErrors.firstName = "Letters only";
    else if (userData.firstName.trim().length < 2) newErrors.firstName = "At least 2 characters";

    if (!userData.lastName.trim()) newErrors.lastName = "Last name is required";
    else if (!/^[A-Za-z\s]+$/.test(userData.lastName)) newErrors.lastName = "Letters only";

    if (!userData.email.trim()) newErrors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userData.email)) newErrors.email = "Enter a valid email address";

    const phoneValue = userData.mobileNo.replace(/\s/g, "");
    if (!phoneValue) newErrors.mobileNo = "Phone number is required";
    else if (!/^(\+91|91)?[6-9]\d{9}$/.test(phoneValue)) newErrors.mobileNo = "Enter a valid Indian mobile number";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validateProfile()) return;
    // TODO: call an updateProfile API once the backend exposes one for customers
    console.log("Updated User Data:", userData);
    setNotice("Changes applied for this session. Saving profile edits to your account isn't available yet.");
    setIsEditing(false);
    setErrors({});
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const fullName = `${userData.firstName} ${userData.lastName}`.trim();
  const initials = `${userData.firstName[0] ?? ""}${userData.lastName[0] ?? ""}`.toUpperCase() || "U";

  const formatPhoneNumber = (phone: string) => (phone.length === 10 ? `+91 ${phone.slice(0, 5)} ${phone.slice(5)}` : phone);

  if (loading) return <PageLoader label="Loading your profile…" />;

  if (error) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20">
        <EmptyState
          icon={<User />}
          title="We couldn't load your profile"
          description={error}
          action={<Button onClick={fetchUserProfile} leftIcon={<RotateCcw className="h-4 w-4" />}>Try again</Button>}
        />
      </div>
    );
  }

  const memberSince = userData.memberSince
    ? new Date(userData.memberSince).toLocaleDateString("en-IN", { year: "numeric", month: "short" })
    : "N/A";

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50">
      {/* Cover */}
      <div className="h-36 bg-gradient-to-r from-brand-700 via-brand-600 to-accent-500 sm:h-44" />

      <div className="mx-auto -mt-16 max-w-5xl px-4 pb-16 sm:px-6 lg:px-8">
        {/* Identity card */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-lift sm:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border-4 border-white bg-gradient-to-br from-brand-500 to-accent-500 text-3xl font-extrabold text-white shadow-lg">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-2xl font-extrabold sm:text-3xl">{fullName || "Your profile"}</h1>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-500">
                {userData.email && <span className="flex items-center gap-1.5"><Mail className="h-4 w-4" />{userData.email}</span>}
                {userData.mobileNo && <span className="flex items-center gap-1.5"><Phone className="h-4 w-4" />{formatPhoneNumber(userData.mobileNo)}</span>}
                {userData.city && <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4" />{userData.city}</span>}
              </div>
            </div>
            {!isEditing && (
              <Button variant="outline" onClick={() => setIsEditing(true)} leftIcon={<Pencil className="h-4 w-4" />}>
                Edit profile
              </Button>
            )}
          </div>
        </div>

        {notice && (
          <div className="mt-6">
            <Alert tone="success" onClose={() => setNotice(null)}>{notice}</Alert>
          </div>
        )}

        {/* Stats */}
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <Stat icon={<CalendarDays />} label="Total bookings" value={String(userData.totalBookings ?? 0)} />
          <Stat icon={<Wallet />} label="Total spent" value={userData.totalSpent ?? "₹0"} />
          <Stat icon={<ShieldCheck />} label="Member since" value={memberSince} />
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          {/* Details / edit form */}
          <Panel className="lg:col-span-2" title="Personal details" subtitle="Keep your contact info up to date for booking updates.">
            {isEditing ? (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label="First name" value={userData.firstName} onChange={(e) => handleChange("firstName", e.target.value)} error={errors.firstName} />
                  <Input label="Last name" value={userData.lastName} onChange={(e) => handleChange("lastName", e.target.value)} error={errors.lastName} />
                </div>
                <Input label="Email" type="email" icon={<Mail />} value={userData.email} onChange={(e) => handleChange("email", e.target.value)} error={errors.email} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label="Mobile number" icon={<Phone />} value={userData.mobileNo} onChange={(e) => handleChange("mobileNo", e.target.value)} error={errors.mobileNo} />
                  <Input label="City" icon={<MapPin />} value={userData.city} onChange={(e) => handleChange("city", e.target.value)} />
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setIsEditing(false);
                      setErrors({});
                      fetchUserProfile();
                    }}
                  >
                    Cancel
                  </Button>
                  <Button onClick={handleSubmit}>Save changes</Button>
                </div>
              </div>
            ) : (
              <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
                <Field label="First name" value={userData.firstName} />
                <Field label="Last name" value={userData.lastName} />
                <Field label="Email" value={userData.email} />
                <Field label="Mobile" value={formatPhoneNumber(userData.mobileNo)} />
                <Field label="City" value={userData.city} />
                <Field label="Customer ID" value={userData._id ? userData._id.slice(-8).toUpperCase() : ""} />
              </dl>
            )}
          </Panel>

          {/* Quick actions */}
          <Panel title="Account">
            <div className="-m-2 space-y-1">
              <ActionRow icon={<HistoryIcon />} label="My bookings" onClick={() => navigate("/history")} />
              <ActionRow icon={<CalendarDays />} label="Book a new wash" onClick={() => navigate("/#nearby")} />
              <ActionRow icon={<LogOut />} label="Sign out" onClick={handleLogout} danger />
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 [&>svg]:h-5 [&>svg]:w-5">{icon}</span>
      <div>
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="text-xl font-extrabold text-slate-900">{value}</p>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium text-slate-400">{label}</dt>
      <dd className="mt-1 text-sm font-semibold text-slate-800">{value || <span className="font-normal text-slate-400">Not specified</span>}</dd>
    </div>
  );
}

function ActionRow({ icon, label, onClick, danger }: { icon: React.ReactNode; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition [&>svg:first-child]:h-[18px] [&>svg:first-child]:w-[18px] ${
        danger ? "text-red-600 hover:bg-red-50" : "text-slate-700 hover:bg-slate-50"
      }`}
    >
      {icon}
      <span className="flex-1 text-left">{label}</span>
      {!danger && <ChevronRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500" />}
    </button>
  );
}
