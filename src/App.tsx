import { useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Outlet, useLocation, useNavigate } from "react-router-dom";

/* USER COMPONENTS */
import NavBar from "./Components/NavBar/NavBar";
import Banner from "./Components/Banner/Banner";
import Card from "./Components/Card/Card";
import Footer from "./Components/Footer/Footer";
import { HowItWorks, VehicleTypes, OwnerCta } from "./Components/Home/Highlights";
import Detailed from "./Components/Detailed/Detailed";
import Services from "./Components/services/Services";
import History from "./Components/History/History";
import Profile from "./Components/Profile/Profile";
import Login from "./Components/Login/Login";
import Register from "./Components/Register/Register";
import PrivacyPolicy from "./Components/Privacy/PrivacyPolicy";

/* OWNER COMPONENTS */
import OwnerLogin from "./Components/owner/Login/Ownerlogin";
import OwnerRegister from "./Components/owner/Register/Register";
import OwnerDashboard from "./Components/owner/Dashboard/OwnerDashboard";
import OwnerBookings from "./Components/owner/Bookings/OwnerBookings";
import OwnerProfile from "./Components/owner/profile/OwnerProfile";
import OwnerServices from "./Components/owner/services/services";
import OwnerTimeSlots from "./Components/owner/TimeSlots/TimeSlot";
import AddShop from "./Components/owner/AddShop/AddShop";

/* CONTEXT */
import AuthProvider from "./Context/UserContext";
import Button from "./Components/ui/Button";

/** Scroll to top on navigation (unless jumping to an in-page anchor). */
function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

/** Customer-facing shell: navbar + page + footer. */
function UserLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <NavBar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

function Home() {
  return (
    <>
      <Banner />
      <HowItWorks />
      <Card />
      <VehicleTypes />
      <OwnerCta />
    </>
  );
}

function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <p className="text-sm font-bold tracking-wide text-brand-600 uppercase">404</p>
      <h1 className="mt-2 text-3xl font-extrabold">Page not found</h1>
      <p className="mt-2 text-slate-500">The page you're looking for doesn't exist or has moved.</p>
      <Button className="mt-6" onClick={() => navigate("/")}>
        Back to home
      </Button>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <ScrollToTop />
        <Routes>
          {/* ================= USER SIDE ================= */}
          <Route element={<UserLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/details/:id" element={<Detailed />} />
            <Route path="/services" element={<Services />} />
            <Route path="/history" element={<History />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          {/* Auth pages use their own split-screen layout */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* ================= OWNER SIDE ================= */}
          <Route path="/owner/login" element={<OwnerLogin />} />
          <Route path="/owner/register" element={<OwnerRegister />} />
          <Route path="/owner" element={<OwnerDashboard />} />
          <Route path="/owner/bookings" element={<OwnerBookings />} />
          <Route path="/owner/profile" element={<OwnerProfile />} />
          <Route path="/owner/services" element={<OwnerServices />} />
          <Route path="/owner/addShop" element={<AddShop />} />
          <Route path="/owner/timeslots" element={<OwnerTimeSlots />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}
