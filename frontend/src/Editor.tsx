import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LoaderCircle, RotateCcw, Sparkles, Info, Save } from "lucide-react";
import {
  api,
  type Draft,
  fail,
  local,
  message,
  priorities,
  statuses,
} from "./lib";
import { toast } from "sonner";

export function Options({ items }: { items: Record<string, string> }) {
  return Object.entries(items).map(([key, value]) => (
    <option key={key} value={key}>
      {value}
    </option>
  ));
}
export function Editor({
  draft = {},
  cancel,
}: {
  draft?: Draft;
  cancel?: () => void;
}) {
  const [busy, set] = useState(false),
    nav = useNavigate();
  return (
    <form
      className="card editor"
      onKeyDown={(event) => {
        if (
          cancel &&
          event.key === "Enter" &&
          event.target instanceof HTMLInputElement
        )
          event.preventDefault();
      }}
      onSubmit={async (e) => {
        e.preventDefault();
        const fields = Object.fromEntries(
          new FormData(e.currentTarget),
        ) as Record<string, string>;
        if (!fields.title.trim())
          return toast.error("Judul tidak boleh kosong.");
        const payload = {
          ...fields,
          course: fields.course.trim() || null,
          description: fields.description.trim() || null,
          dueDate: fields.dueDate ? fields.dueDate + ":00+07:00" : null,
        };
        set(true);
        try {
          const { data } = draft.id
            ? await api.patch("/tasks/" + draft.id, payload)
            : await api.post("/tasks", payload);
          toast.success("Tugas berhasil disimpan");
          nav("/tasks/" + data.id);
        } catch (e) {
          fail(e);
        } finally {
          set(false);
        }
      }}
    >
      <h2>{cancel ? "Tinjau draf AI" : "Informasi tugas"}</h2>
      {cancel && (
        <div className="notice">
          <Info />
          Hasil AI dapat mengandung kesalahan. Periksa kembali informasi tugas
          sebelum menyimpan.
        </div>
      )}
      {draft.warning && <p role="alert">{draft.warning}</p>}
      <label>
        Judul tugas *
        <input
          required
          name="title"
          maxLength={200}
          defaultValue={draft.title}
          placeholder="Contoh: Laporan praktikum"
        />
      </label>
      <label>
        Mata kuliah
        <input
          name="course"
          maxLength={100}
          defaultValue={draft.course ?? ""}
          placeholder="Nama mata kuliah"
        />
      </label>
      <label>
        Deskripsi
        <textarea
          name="description"
          rows={3}
          maxLength={1000}
          defaultValue={draft.description ?? ""}
          placeholder="Tambahkan rincian tugas…"
        />
      </label>
      <label>
        Tenggat (WIB)
        <input
          type="datetime-local"
          name="dueDate"
          defaultValue={draft.dueDate ? local(draft.dueDate) : ""}
        />
      </label>
      <div className="grid sm:grid-cols-2 gap-4">
        <label>
          Prioritas
          <select name="priority" defaultValue={draft.priority ?? "medium"}>
            <Options items={priorities} />
          </select>
        </label>
        <label>
          Status
          <select name="status" defaultValue={draft.status ?? "pending"}>
            <Options items={statuses} />
          </select>
        </label>
      </div>
      <div className="actions justify-end">
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            cancel ? cancel() : nav(draft.id ? "/tasks/" + draft.id : "/tasks")
          }
        >
          Batal
        </button>
        <button disabled={busy} className="primary">
          <Save />
          Simpan Tugas
        </button>
      </div>
    </form>
  );
}
const example =
  "Untuk mata kuliah Cloud Computing, buat laporan implementasi Docker menggunakan PHP. Dikumpulkan Jumat depan pukul 23.59 WIB. Prioritas tinggi.";
export function Assistant() {
  const [text, write] = useState(""),
    [draft, show] = useState<Draft>(),
    [busy, set] = useState(false),
    [error, warn] = useState(""),
    [version, update] = useState(0);
  function change(value: string) {
    write(value);
    warn("");
    show(undefined);
  }
  async function generate() {
    if (text.trim().length < 3) return warn("Masukkan setidaknya 3 karakter.");
    set(true);
    warn("");
    try {
      const result = await api.post("/ai/parse-task", { text });
      show(result.data);
      update((v) => v + 1);
    } catch (e) {
      warn(message(e));
    } finally {
      set(false);
    }
  }
  return (
    <div className="narrow">
      <section className="card composer">
        <h2>
          <Sparkles />
          AI Task Assistant
        </h2>
        <p>
          Tempel pengumuman dari LMS atau pesan dosen. Hapus informasi pribadi
          sebelum mengirim teks ke Groq.
        </p>
        <label>
          Pesan tugas
          <textarea
            maxLength={500}
            disabled={busy}
            value={text}
            rows={5}
            placeholder="Contoh: Kumpulkan laporan praktikum besok…"
            onChange={(e) => change(e.target.value)}
          />
        </label>
        <div className="between">
          <button
            className="link"
            disabled={busy}
            onClick={() => change(example)}
          >
            Gunakan contoh pesan
          </button>
          <p>{text.length}/500</p>
        </div>
        <p>
          Tanpa jam, tenggat diatur pukul 23.59 WIB. Tanpa tanggal, tenggat
          dikosongkan.
        </p>
        {error && (
          <div role="alert">
            {error} <Link to="/tasks/new">Tambah manual</Link>
          </div>
        )}
        <div className="actions justify-end">
          <button disabled={busy} onClick={() => change("")}>
            <RotateCcw />
            Reset
          </button>
          <button className="primary" disabled={busy} onClick={generate}>
            {busy ? (
              <>
                <LoaderCircle className="animate-spin" />
                Memproses…
              </>
            ) : (
              <>
                <Sparkles />
                {draft ? "Generate ulang" : "Generate dengan AI"}
              </>
            )}
          </button>
        </div>
      </section>
      {draft && !busy && (
        <Editor key={version} draft={draft} cancel={() => change("")} />
      )}
    </div>
  );
}
