import { useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  NavLink,
  Navigate,
  useLocation,
  useParams,
  useNavigate,
} from "react-router-dom";
import {
  CalendarDays,
  LayoutDashboard,
  SquareCheckBig,
  Sparkles,
  UserRound,
  LogOut,
  Menu,
  X,
  CalendarClock,
} from "lucide-react";
import { Toaster, toast } from "sonner";
import "@fontsource-variable/inter/index.css";
import "./style.css";
import {
  api,
  dateLabel,
  message,
  fail,
  type User,
  type Task,
  type Stats,
} from "./lib";
import { Auth, Brand } from "./Auth";
import { Editor, Assistant } from "./Editor";
import { List, Dashboard, Detail, Calendar } from "./Tasks";

function Skeleton() {
  return (
    <div className="grid gap-5 animate-pulse">
      <div className="bg-slate-200 rounded-xl h-16" />
      <div className="bg-slate-200 rounded-xl h-56" />
    </div>
  );
}
function Load<T>({
  url,
  children,
}: {
  url: string;
  children: (data: T, refresh: () => void) => ReactNode;
}) {
  const [data, put] = useState<T>(),
    [error, warn] = useState(""),
    [version, bump] = useState(0);
  const refresh = () => bump((v) => v + 1);
  useEffect(() => {
    let active = true;
    warn("");
    api
      .get(url)
      .then((r) => {
        if (active) put(r.data);
      })
      .catch((e) => {
        if (active) warn(message(e));
      });
    return () => {
      active = false;
    };
  }, [url, version]);
  return error ? (
    <section className="card">
      <p role="alert">{error}</p>
      <button onClick={refresh}>Coba lagi</button>
    </section>
  ) : data ? (
    children(data, refresh)
  ) : (
    <Skeleton />
  );
}
function TaskPage({ edit = false }) {
  const { id } = useParams();
  return (
    <Load<Task> url={"/tasks/" + id}>
      {(t, refresh) =>
        edit ? <Editor draft={t} /> : <Detail task={t} refresh={refresh} />
      }
    </Load>
  );
}
const links = [
  ["/", "Dashboard", LayoutDashboard],
  ["/tasks", "Tugas Saya", SquareCheckBig],
  ["/ai", "AI Assistant", Sparkles],
  ["/calendar", "Kalender", CalendarDays],
  ["/profile", "Profil", UserRound],
] as const;
function App() {
  const [user, set] = useState<User | null>(),
    [open, toggle] = useState(false),
    [error, warn] = useState("");
  const { pathname } = useLocation(),
    nav = useNavigate();
  useEffect(() => {
    const id = api.interceptors.response.use(
      (r) => r,
      (e) => {
        if (e.response?.status === 401 && e.config.url !== "/auth/login") {
          set(null);
          if (e.config.url !== "/auth/me" || e.config.method !== "get")
            toast.error("Sesi berakhir. Silakan masuk kembali.");
        }
        return Promise.reject(e);
      },
    );
    api
      .get("/auth/me")
      .then((r) => set(r.data))
      .catch((e) => {
        if (e.response?.status !== 401) warn(message(e));
      });
    return () => api.interceptors.response.eject(id);
  }, []);
  useEffect(() => {
    toggle(false);
    window.scrollTo(0, 0);
  }, [pathname]);
  if (error)
    return (
      <div className="empty">
        <p>{error}</p>
        <button onClick={() => location.reload()}>Coba lagi</button>
      </div>
    );
  if (user === undefined) return <Skeleton />;
  if (!user)
    return (
      <Routes>
        {["/login", "/register"].map((p) => (
          <Route
            key={p}
            path={p}
            element={
              <Auth key={p} register={p === "/register"} onLogin={set} />
            }
          />
        ))}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  const title =
    pathname === "/tasks/new"
      ? "Tambah Tugas"
      : pathname.endsWith("/edit")
        ? "Edit Tugas"
        : pathname.startsWith("/tasks/")
          ? "Detail Tugas"
          : links.find(([path]) => path === pathname)?.[1] || "TaskMate AI";
  const avatar = (
    <i className="avatar">
      {user.name
        .split(/\s+/)
        .slice(0, 2)
        .map((v) => v[0])
        .join("")
        .toUpperCase()}
    </i>
  );
  return (
    <>
      {open && (
        <button
          aria-label="Tutup menu"
          className="veil"
          onClick={() => toggle(false)}
        />
      )}
      <aside className={open ? "open" : ""}>
        <div className="between">
          <Brand />
          <button
            className="icon mobile"
            aria-label="Tutup"
            onClick={() => toggle(false)}
          >
            <X />
          </button>
        </div>
        <small>MENU UTAMA</small>
        <nav>
          {links.map(([path, label, Icon]) => (
            <NavLink key={path} to={path}>
              <Icon />
              {label}
            </NavLink>
          ))}
        </nav>
        <footer>
          <Link to="/profile">
            {avatar}
            <div className="min-w-0">
              <b>{user.name}</b>
              <small>{user.email}</small>
            </div>
          </Link>
          <button
            className="link"
            onClick={async () => {
              try {
                await api.post("/auth/logout");
                set(null);
                nav("/login");
              } catch (e) {
                fail(e);
              }
            }}
          >
            <LogOut />
            Keluar
          </button>
        </footer>
      </aside>
      <main>
        <header>
          <div className="actions">
            <button
              className="mobile icon"
              aria-label="Buka menu"
              onClick={() => toggle(true)}
            >
              <Menu />
            </button>
            <h3>{title}</h3>
          </div>
          <div className="actions">
            <p>
              <CalendarClock /> {dateLabel(new Date(), { dateStyle: "full" })}
            </p>
            <Link to="/profile">{avatar}</Link>
          </div>
        </header>
        <article key={pathname}>
          <Routes>
            <Route
              path="/"
              element={
                <Load<Stats> url="/dashboard/statistics">
                  {(stats, refresh) => (
                    <Dashboard
                      name={user.name}
                      stats={stats}
                      refresh={refresh}
                    />
                  )}
                </Load>
              }
            />
            <Route
              path="/tasks"
              element={
                <Load<Task[]> url="/tasks">
                  {(tasks, refresh) => <List tasks={tasks} refresh={refresh} />}
                </Load>
              }
            />
            <Route path="/tasks/new" element={<Editor />} />
            <Route path="/tasks/:id" element={<TaskPage />} />
            <Route path="/tasks/:id/edit" element={<TaskPage edit />} />
            <Route path="/ai" element={<Assistant />} />
            <Route
              path="/calendar"
              element={
                <Load<Task[]> url="/tasks">
                  {(tasks) => <Calendar tasks={tasks} />}
                </Load>
              }
            />
            <Route
              path="/profile"
              element={
                <form
                  className="card narrow"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      set(
                        (
                          await api.patch(
                            "/auth/me",
                            Object.fromEntries(new FormData(e.currentTarget)),
                          )
                        ).data,
                      );
                      toast.success("Profil disimpan");
                    } catch (e) {
                      fail(e);
                    }
                  }}
                >
                  <h2>{avatar} Profil saya</h2>
                  <label>
                    Nama lengkap
                    <input
                      name="name"
                      defaultValue={user.name}
                      required
                      maxLength={80}
                    />
                  </label>
                  <label>
                    Email
                    <input readOnly value={user.email} />
                  </label>
                  <button className="primary">Simpan perubahan</button>
                </form>
              }
            />
            <Route path="/login" element={<Navigate to="/" replace />} />
            <Route path="/register" element={<Navigate to="/" replace />} />
            <Route
              path="*"
              element={
                <section className="empty">
                  <h1>404</h1>
                  <p>Halaman tidak ditemukan.</p>
                  <Link to="/">Kembali ke dashboard</Link>
                </section>
              }
            />
          </Routes>
        </article>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <App />
    <Toaster richColors position="top-center" />
  </BrowserRouter>,
);
