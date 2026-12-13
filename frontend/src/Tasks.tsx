import { useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ListChecks,
  CircleDashed,
  Loader,
  CircleCheckBig,
  AlarmClock,
  Plus,
  Sparkles,
  CalendarDays,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  Trash2,
  Pencil,
  Search,
  Check,
  ClipboardCheck,
  BookOpen,
} from "lucide-react";
import { toast } from "sonner";
import {
  api,
  fail,
  type Stats,
  type Task,
  priorities,
  statuses,
  late,
  dateLabel,
  local,
} from "./lib";
import { Options } from "./Editor";
export function Actions() {
  return (
    <div className="actions">
      <Link className="button soft" to="/ai">
        <Sparkles />
        Tambah dengan AI
      </Link>
      <Link className="button primary" to="/tasks/new">
        <Plus />
        Tambah Tugas
      </Link>
    </div>
  );
}
function Badges({ task: t }: { task: Task }) {
  return (
    <div className="badges">
      <span className={t.priority}>{priorities[t.priority]}</span>
      <span className={t.status}>{statuses[t.status]}</span>
      {late(t) && <span className="high">Terlambat</span>}
    </div>
  );
}
function Rows({
  tasks,
  refresh,
  empty,
}: {
  tasks: Task[];
  refresh: () => void;
  empty: string;
}) {
  return tasks.length ? (
    <div>
      {tasks.map((t) => (
        <div key={t.id} className="row">
          <button
            className={"tick " + t.status}
            aria-label={
              t.status === "completed" ? "Buka kembali" : "Tandai selesai"
            }
            onClick={async () => {
              try {
                await api.patch("/tasks/" + t.id, {
                  status: t.status === "completed" ? "pending" : "completed",
                });
                refresh();
              } catch (e) {
                fail(e);
              }
            }}
          >
            {t.status === "completed" && <Check />}
          </button>
          <Link to={"/tasks/" + t.id}>
            <div className="grow">
              <strong>{t.title}</strong>
              <small>{t.course || "Tanpa mata kuliah"}</small>
            </div>
            <Badges task={t} />
            <small className={late(t) ? "red" : ""}>
              <CalendarDays />
              {t.dueDate ? dateLabel(t.dueDate) + " WIB" : "Tanpa tenggat"}
            </small>
            <ChevronRight />
          </Link>
        </div>
      ))}
    </div>
  ) : (
    <div className="empty">
      <ClipboardCheck size={35} />
      <h3>{empty}</h3>
      <Link to="/tasks/new">
        Tambah tugas baru <ArrowRight />
      </Link>
    </div>
  );
}
export function Dashboard({
  stats: s,
  name,
  refresh,
}: {
  stats: Stats;
  name: string;
  refresh: () => void;
}) {
  const cards = [
    ["Total tugas", s.total, ListChecks, "indigo"],
    ["Belum dikerjakan", s.pending, CircleDashed, "gray"],
    ["Sedang dikerjakan", s.in_progress, Loader, "amber"],
    ["Selesai", s.completed, CircleCheckBig, "green"],
    ["Terlambat", s.overdue, AlarmClock, "rose"],
  ] as const;
  return (
    <>
      <div className="between">
        <div>
          <h1>Halo, {name.split(" ")[0]}!</h1>
          <p>Ini ringkasan tugas kuliahmu hari ini.</p>
        </div>
        <Actions />
      </div>
      <div className="stats">
        {cards.map(([label, value, Icon, color]) => (
          <div className={"card " + color} key={label}>
            <i>
              <Icon />
            </i>
            <p>{label}</p>
            <h1>{value}</h1>
          </div>
        ))}
      </div>
      <div className="grid lg:grid-cols-[1.65fr_1fr] gap-5">
        <div className="card progress">
          <div
            className="ring"
            style={{
              background:
                "conic-gradient(#4f46e5 " + s.percent + "%,#eef2ff 0)",
            }}
          >
            <b>{s.percent}%</b>
          </div>
          <div className="grow">
            <h2>Progres penyelesaian</h2>
            <p>
              {s.completed} dari {s.total} tugas selesai
            </p>
            <progress max={100} value={s.percent} />
          </div>
        </div>
        <Link to="/ai" className="card highlight">
          <h2>
            <Sparkles />
            AI Task Assistant
          </h2>
          <p>Ubah pesan dosen jadi draf tugas dalam hitungan detik.</p>
          <strong>
            Coba sekarang <ArrowRight />
          </strong>
        </Link>
      </div>
      <section className="card">
        <div className="between">
          <h2>
            <CalendarDays />
            Tenggat terdekat
          </h2>
          <Link to="/tasks">
            Lihat semua <ArrowRight />
          </Link>
        </div>
        <Rows
          tasks={s.upcoming}
          refresh={refresh}
          empty="Belum ada tenggat mendatang"
        />
      </section>
    </>
  );
}
export function List({
  tasks,
  refresh,
}: {
  tasks: Task[];
  refresh: () => void;
}) {
  const [q, search] = useState(""),
    [course, setCourse] = useState(""),
    [status, setStatus] = useState(""),
    [pr, setPr] = useState(""),
    [sort, setSort] = useState("due");
  const rows = tasks
    .filter(
      (t) =>
        (!course || course === t.course) &&
        (!pr || t.priority === pr) &&
        (!status || t.status === status) &&
        [t.title, t.description, t.course]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()),
    )
    .sort((a, b) =>
      sort === "due"
        ? (a.dueDate || "z").localeCompare(b.dueDate || "z")
        : b.createdAt.localeCompare(a.createdAt),
    );
  return (
    <>
      <div className="between">
        <h1>Tugas Saya</h1>
        <Actions />
      </div>
      <section className="card">
        <div className="filters">
          <div className="field">
            <Search />
            <input
              placeholder="Cari tugas…"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
          </div>
          <select
            aria-label="Mata kuliah"
            onChange={(e) => setCourse(e.target.value)}
          >
            <option value="">Semua mata kuliah</option>
            {Array.from(new Set(tasks.map((t) => t.course))).map(
              (c) => c && <option key={c}>{c}</option>,
            )}
          </select>
          <select
            aria-label="Prioritas"
            onChange={(e) => setPr(e.target.value)}
          >
            <option value="">Semua prioritas</option>
            <Options items={priorities} />
          </select>
          <select
            aria-label="Status"
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">Semua status</option>
            <Options items={statuses} />
          </select>
          <select aria-label="Urutan" onChange={(e) => setSort(e.target.value)}>
            <option value="due">Tenggat terdekat</option>
            <option value="created">Terbaru dibuat</option>
          </select>
        </div>
        <Rows
          tasks={rows}
          refresh={refresh}
          empty={
            tasks.length ? "Tidak ada tugas yang cocok" : "Belum ada tugas"
          }
        />
      </section>
    </>
  );
}
export function Detail({
  task: t,
  refresh,
}: {
  task: Task;
  refresh: () => void;
}) {
  const modal = useRef<HTMLDialogElement>(null),
    nav = useNavigate();
  return (
    <section className="narrow card">
      <Link to="/tasks">
        <ChevronLeft />
        Tugas Saya
      </Link>
      <h1>{t.title}</h1>
      <Badges task={t} />
      <p>
        <BookOpen /> {t.course || "Tanpa mata kuliah"}
      </p>
      <p>
        <CalendarDays />{" "}
        {t.dueDate ? dateLabel(t.dueDate) + " WIB" : "Tanpa tenggat"}
      </p>
      <p className="whitespace-pre-wrap">
        {t.description || "Tidak ada deskripsi."}
      </p>
      <label>
        Status
        <select
          value={t.status}
          onChange={async (e) => {
            try {
              await api.patch("/tasks/" + t.id, { status: e.target.value });
              refresh();
            } catch (e) {
              fail(e);
            }
          }}
        >
          <Options items={statuses} />
        </select>
      </label>
      <div className="actions justify-end">
        <button className="red" onClick={() => modal.current?.showModal()}>
          <Trash2 />
          Hapus
        </button>
        <Link className="button primary" to={"/tasks/" + t.id + "/edit"}>
          <Pencil />
          Edit tugas
        </Link>
      </div>
      <dialog ref={modal} className="card">
        <h2>Hapus tugas ini?</h2>
        <p>Tugas yang dihapus tidak dapat dikembalikan.</p>
        <div className="actions justify-end">
          <button onClick={() => modal.current?.close()}>Batal</button>
          <button
            className="red"
            onClick={async () => {
              try {
                await api.delete("/tasks/" + t.id);
                toast.success("Tugas dihapus");
                nav("/tasks");
              } catch (e) {
                fail(e);
              }
            }}
          >
            Ya, hapus
          </button>
        </div>
      </dialog>
    </section>
  );
}
export function Calendar({ tasks }: { tasks: Task[] }) {
  const today = local(new Date()).slice(0, 10);
  const [month, move] = useState(today.slice(0, 7));
  const first = new Date(month + "-01T00:00Z");
  function shift(n: number) {
    const d = new Date(first);
    d.setUTCMonth(d.getUTCMonth() + n);
    return d;
  }
  const count = new Date(+shift(1) - 1).getUTCDate();
  return (
    <section className="card">
      <div className="between">
        <h2>{dateLabel(first, { month: "long", year: "numeric" })}</h2>
        <div className="actions">
          <button onClick={() => move(today.slice(0, 7))}>Hari ini</button>
          {[-1, 1].map((n) => (
            <button
              key={n}
              aria-label={n < 0 ? "Bulan sebelumnya" : "Bulan berikutnya"}
              onClick={() => move(shift(n).toISOString().slice(0, 7))}
            >
              {n < 0 ? <ChevronLeft /> : <ChevronRight />}
            </button>
          ))}
        </div>
      </div>
      <div className="calendar">
        {"Min Sen Sel Rab Kam Jum Sab".split(" ").map((d) => (
          <small key={d}>{d}</small>
        ))}
        {Array.from({ length: count }, (_, i) => {
          const day = month + "-" + String(i + 1).padStart(2, "0");
          return (
            <div
              key={day}
              style={{ gridColumnStart: i ? undefined : first.getUTCDay() + 1 }}
              className={today === day ? "today" : ""}
            >
              {i + 1}
              {tasks
                .filter((t) => t.dueDate && local(t.dueDate).startsWith(day))
                .map((t) => (
                  <Link
                    key={t.id}
                    title={t.title}
                    to={"/tasks/" + t.id}
                    className={late(t) ? "high" : t.status}
                  >
                    {t.title}
                  </Link>
                ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}
