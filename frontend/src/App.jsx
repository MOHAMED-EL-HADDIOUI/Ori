import { useEffect, useState } from "react";
import { NavLink, Route, Routes, useLocation } from "react-router-dom";
import { ensureCsrf, get, post } from "./api.js";
import Ask from "./pages/Ask.jsx";
import Pricing from "./pages/Pricing.jsx";
import Setup from "./pages/Setup.jsx";
import Slack from "./pages/Slack.jsx";
import Sources from "./pages/Sources.jsx";
import Team from "./pages/Team.jsx";
import Admin from "./pages/Admin.jsx";
import Login from "./pages/Login.jsx";
import Invite from "./pages/Invite.jsx";
import NotFound from "./pages/NotFound.jsx";
import HelpWidget from "./HelpWidget.jsx";
import PlatformAdmin from "./pages/PlatformAdmin.jsx";
import { Icon, Skeleton } from "./ui.jsx";
import { ThemeProvider, ThemeToggle } from "./ThemeToggle.jsx";

const LINKS = [
  { to: "/", label: "Ask", end: true, icon: "search" },
  { to: "/slack", label: "Slack", icon: "hash" },
  { to: "/sources", label: "Sources", icon: "layers" },
  { to: "/setup", label: "Setup", icon: "list" },
  { to: "/team", label: "Team", icon: "users" },
  { to: "/pricing", label: "Pricing", icon: "tag" },
];

export default function App() {
  return (
    <ThemeProvider>
      <>
        <AppShell />
        <HelpWidget />
      </>
    </ThemeProvider>
  );
}

function AppShell() {
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);
  const [menu, setMenu] = useState(false);
  const loc = useLocation();

  useEffect(() => {
    ensureCsrf()
      .then(() => get("/api/me"))
      .then(setSession)
      .catch(() => setSession(null))
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    setMenu(false);
  }, [loc.pathname]);

  async function logout() {
    await post("/api/logout", {}).catch(() => {});
    localStorage.removeItem("ori_token");
    setSession(null);
  }

  if (!ready) {
    return (
      <div className="shell boot">
        <div className="boot-mark">
          <div className="boot-logo">
            <Icon name="mark" size={22} />
          </div>
          <strong>Ori</strong>
        </div>
        <Skeleton rows={4} />
      </div>
    );
  }
  if (!session) {
    return (
      <Routes>
        <Route path="/invite/:token" element={<Invite onReady={setSession} />} />
        <Route path="*" element={<Login onReady={setSession} />} />
      </Routes>
    );
  }

  const role = session.user?.role;
  const canAdmin = role === "owner" || role === "admin";
  const isPlatformAdmin = Boolean(session.user?.platformAdmin);
  const links = [...(canAdmin ? [...LINKS, { to: "/admin", label: "Admin", icon: "shield" }] : LINKS), ...(isPlatformAdmin ? [{ to: "/platform", label: "Platform", icon: "shield" }] : [])];
  const first = session.user?.name?.split(" ")[0] || "You";

  return (
    <div className="shell">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <div className="grain" aria-hidden />
      <nav className="rail" aria-label="Primary">
        <NavLink to="/" end className="brand">
          <span className="mark" aria-hidden>
            <Icon name="mark" size={18} />
          </span>
          <span>
            <strong>Ori</strong>
            <em>find the doc</em>
          </span>
        </NavLink>
        <button
          type="button"
          className="nav-toggle"
          aria-expanded={menu}
          aria-label={menu ? "Close menu" : "Open menu"}
          onClick={() => setMenu((m) => !m)}
        >
          <Icon name={menu ? "close" : "menu"} size={18} />
        </button>
        <div className={`nav-links ${menu ? "open" : ""}`}>
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) => (isActive ? "active" : "")}
            >
              <Icon name={l.icon} size={16} />
              {l.label}
            </NavLink>
          ))}
        </div>
        <ThemeToggle className="on-rail" />
        <button type="button" className={`nav-user ${menu ? "open" : ""}`} onClick={logout} title="Sign out">
          <span className="avatar" aria-hidden>
            {first.slice(0, 1)}
          </span>
          <span className="who">
            <strong>{first}</strong>
            <span>{role}</span>
          </span>
          <Icon name="logout" size={15} />
        </button>
      </nav>
      <div className="workspace">
        <main id="main" className="page">
          <Routes>
            <Route path="/" element={<Ask />} />
            <Route path="/slack" element={<Slack />} />
            <Route path="/sources" element={<Sources role={role} />} />
            <Route path="/setup" element={<Setup />} />
            <Route path="/team" element={<Team role={role} />} />
            <Route path="/pricing" element={<Pricing role={role} />} />
            {canAdmin && <Route path="/admin" element={<Admin />} />}
            {isPlatformAdmin && <Route path="/platform" element={<PlatformAdmin />} />}
            <Route path="/invite/:token" element={<Invite onReady={setSession} />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        <footer className="foot">
          <span>Drive · Notion · Slack — never 1Password.</span>
          <span>
            {session.team?.name} · {role}
          </span>
        </footer>
      </div>
    </div>
  );
}
