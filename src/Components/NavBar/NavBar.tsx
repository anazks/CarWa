import { useState, useEffect, useRef } from "react";
import { Menu, X, LogOut, User, History, ChevronDown, CalendarPlus, Store } from "lucide-react";
import { NavLink, useNavigate, useLocation, Link } from "react-router-dom";
import { useAuth } from "../../Context/UserContext";
import Logo from "../ui/Logo";
import Button from "../ui/Button";

const NAV_LINKS = [
  { path: "/", label: "Home" },
  { path: "/services", label: "Services" },
];

const USER_LINKS = [
  { path: "/history", label: "My Bookings" },
  { path: "/profile", label: "Profile" },
];

export default function NavBar() {
  const [isOpen, setIsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close menus on route change
  useEffect(() => {
    setIsOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  // Close the account dropdown on outside click
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const bookNow = () => navigate("/#nearby");

  const links = user ? [...NAV_LINKS, ...USER_LINKS] : NAV_LINKS;
  const initials = `${user?.firstName?.[0] ?? ""}${user?.lastName?.[0] ?? ""}`.toUpperCase() || "U";

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
      isActive ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    }`;

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled ? "border-b border-slate-200/80 bg-white/85 shadow-sm backdrop-blur-xl" : "bg-white"
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Logo />

        {/* Desktop links */}
        <div className="hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <NavLink key={l.path} to={l.path} end className={linkClass}>
              {l.label}
            </NavLink>
          ))}
        </div>

        {/* Desktop actions */}
        <div className="hidden items-center gap-3 lg:flex">
          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-2 rounded-full border border-slate-200 py-1 pr-3 pl-1 transition hover:border-slate-300 hover:bg-slate-50"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-accent-500 text-xs font-bold text-white">
                  {initials}
                </span>
                <span className="max-w-[120px] truncate text-sm font-semibold text-slate-700">{user.firstName}</span>
                <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${menuOpen ? "rotate-180" : ""}`} />
              </button>
              {menuOpen && (
                <div role="menu" className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lift animate-fade-up">
                  <div className="px-3 py-2.5">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {user.firstName} {user.lastName}
                    </p>
                    <p className="truncate text-xs text-slate-500">{user.email}</p>
                  </div>
                  <div className="my-1 h-px bg-slate-100" />
                  <MenuItem icon={<History />} label="My Bookings" onClick={() => navigate("/history")} />
                  <MenuItem icon={<User />} label="Profile" onClick={() => navigate("/profile")} />
                  <div className="my-1 h-px bg-slate-100" />
                  <MenuItem icon={<LogOut />} label="Sign out" onClick={handleLogout} danger />
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/owner/login" className="text-sm font-semibold text-slate-500 hover:text-slate-900">
                For Business
              </Link>
              <Button variant="ghost" size="sm" onClick={() => navigate("/login")}>
                Sign in
              </Button>
            </>
          )}
          <Button size="sm" onClick={bookNow} leftIcon={<CalendarPlus className="h-4 w-4" />}>
            Book a Wash
          </Button>
        </div>

        {/* Mobile toggle */}
        <button
          onClick={() => setIsOpen((o) => !o)}
          className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
          aria-label="Toggle menu"
        >
          {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </nav>

      {/* Mobile drawer */}
      {isOpen && (
        <div className="border-t border-slate-100 bg-white px-4 pt-3 pb-5 shadow-lg animate-fade-up lg:hidden">
          {user && (
            <div className="mb-3 flex items-center gap-3 rounded-xl bg-slate-50 p-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-accent-500 text-sm font-bold text-white">
                {initials}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900">
                  {user.firstName} {user.lastName}
                </p>
                <p className="truncate text-xs text-slate-500">{user.email}</p>
              </div>
            </div>
          )}
          <div className="flex flex-col gap-1">
            {links.map((l) => (
              <NavLink key={l.path} to={l.path} end className={linkClass}>
                {l.label}
              </NavLink>
            ))}
          </div>
          <div className="mt-4 grid gap-2">
            <Button fullWidth onClick={bookNow} leftIcon={<CalendarPlus className="h-4 w-4" />}>
              Book a Wash
            </Button>
            {user ? (
              <Button fullWidth variant="danger" onClick={handleLogout} leftIcon={<LogOut className="h-4 w-4" />}>
                Sign out
              </Button>
            ) : (
              <>
                <Button fullWidth variant="outline" onClick={() => navigate("/login")}>
                  Sign in
                </Button>
                <Button fullWidth variant="ghost" onClick={() => navigate("/owner/login")} leftIcon={<Store className="h-4 w-4" />}>
                  For Business
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

function MenuItem({ icon, label, onClick, danger }: { icon: React.ReactNode; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button
      role="menuitem"
      onClick={onClick}
      className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition [&>svg]:h-4 [&>svg]:w-4 ${
        danger ? "text-red-600 hover:bg-red-50" : "text-slate-700 hover:bg-slate-100"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
