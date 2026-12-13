import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CheckCheck,
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles,
  Check,
  Clock3,
  Mail,
  LockKeyhole,
  UserRound,
  LoaderCircle,
} from "lucide-react";
import { api, message, type User } from "./lib";
import { toast } from "sonner";
export function Brand() {
  return (
    <div className="brand">
      <i>
        <CheckCheck size={25} />
      </i>
      TaskMate <em>AI</em>
    </div>
  );
}
function Password({ confirm = false }) {
  const [show, toggle] = useState(false);
  return (
    <label>
      {confirm ? "Konfirmasi kata sandi" : "Kata sandi"}
      <div className="field">
        <LockKeyhole />
        <input
          required
          minLength={8}
          maxLength={72}
          type={show ? "text" : "password"}
          name={confirm ? "confirmPassword" : "password"}
          placeholder={confirm ? "Ulangi kata sandi" : "Minimal 8 karakter"}
        />
        <button
          className="icon"
          type="button"
          aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
          onClick={() => toggle(!show)}
        >
          {show ? <EyeOff /> : <Eye />}
        </button>
      </div>
    </label>
  );
}
export function Auth({
  register,
  onLogin,
}: {
  register: boolean;
  onLogin: (u: User) => void;
}) {
  const [busy, set] = useState(false),
    [error, warn] = useState("");
  const nav = useNavigate();
  return (
    <div className="auth">
      <section className="intro">
        <Brand />
        <div className="art" aria-hidden>
          <div className="paper">
            <span />
            <h3 />
            <div>
              <Check />
              <b />
            </div>
            <div>
              <Check />
              <b />
            </div>
            <div>
              <i />
              <b />
            </div>
          </div>
          <div className="magic">
            <Sparkles size={46} />
          </div>
          <Clock3 className="clock" size={86} />
        </div>
        <div>
          <h1>
            Semua tugas kuliah,
            <br />
            dalam satu agenda.
          </h1>
          <p>
            Ubah pesan dosen jadi rencana tugas dengan AI dan pantau tenggat
            setiap mata kuliah.
          </p>
        </div>
      </section>
      <section className="welcome">
        <div>
          <div className="mobile">
            <Brand />
          </div>
          <h1>{register ? "Buat akun" : "Selamat datang kembali"}</h1>
          <p>
            {register
              ? "Mulai atur agenda kuliahmu bersama TaskMate AI."
              : "Masuk untuk melanjutkan agenda kuliahmu."}
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const data = Object.fromEntries(new FormData(e.currentTarget));
              set(true);
              warn("");
              try {
                if (register) {
                  if (data.password !== data.confirmPassword)
                    return warn("Konfirmasi kata sandi tidak cocok.");
                  await api.post("/auth/register", data);
                  toast.success("Akun dibuat. Silakan masuk.");
                  nav("/login");
                } else {
                  onLogin((await api.post("/auth/login", data)).data);
                  nav("/");
                }
              } catch (err) {
                warn(message(err));
              } finally {
                set(false);
              }
            }}
          >
            {register && (
              <label>
                Nama lengkap
                <div className="field">
                  <UserRound />
                  <input
                    required
                    maxLength={80}
                    name="name"
                    placeholder="Nama lengkap kamu"
                  />
                </div>
              </label>
            )}
            <label>
              Email
              <div className="field">
                <Mail />
                <input
                  required
                  type="email"
                  name="email"
                  placeholder="nama@kampus.ac.id"
                />
              </div>
            </label>
            <Password />
            {register && <Password confirm />}
            {error && <p role="alert">{error}</p>}
            <button className="primary" disabled={busy}>
              {busy ? (
                <LoaderCircle className="animate-spin" />
              ) : register ? (
                "Daftar"
              ) : (
                "Masuk"
              )}
              <ArrowRight />
            </button>
          </form>
          <p className="text-center">
            {register ? "Sudah punya akun?" : "Belum punya akun?"}{" "}
            <Link to={register ? "/login" : "/register"}>
              {register ? "Masuk" : "Daftar sekarang"}
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
