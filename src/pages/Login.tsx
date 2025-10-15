import React, { useEffect, useState } from "react";
import { login as apiLogin, getDemoUsers, type DemoUser } from "@/lib/auth";

function isEmail(v: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.toLowerCase());
}

export default function Login() {
  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoUsers, setDemoUsers] = useState<DemoUser[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const data = await getDemoUsers();
      if (!cancelled) setDemoUsers(data);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!isEmail(email)) { setError("Email inválido."); return; }
    if (!pwd) { setError("Introduz a palavra-passe."); return; }

    setLoading(true);
    try {
      await apiLogin(email, pwd);          // <— CHAMA BACKEND REAL
      window.location.href = "/";          // redireciona só se o backend aceitar
    } catch (err: any) {
      const msg = err?.message || "Falha no início de sessão.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="relative min-h-[70vh] py-16">
      {/* ... mantém o teu layout */}
      <div className="container-xl">
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 lg:grid-cols-2">
          {/* painel esquerdo igual */}
          <div className="rounded-3xl border border-white/10 bg-slate-950/70 p-8">
            <form onSubmit={onSubmit} className="space-y-5">
              {/* Email */}
              <div>
                <label className="mb-1 block text-xs text-slate-400">Email</label>
                <input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nome@empresa.pt"
                  className="w-full rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2.5 text-slate-200"
                />
              </div>
              {/* Password */}
              <div>
                <label className="mb-1 block text-xs text-slate-400">Palavra-passe</label>
                <div className="relative">
                  <input
                    type={showPwd ? "text" : "password"}
                    autoComplete="current-password"
                    value={pwd}
                    onChange={(e) => setPwd(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2.5 pr-12 text-slate-200"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd(v => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-xs text-slate-300 hover:bg-white/5"
                  >
                    {showPwd ? "Ocultar" : "Mostrar"}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-sm text-slate-300">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="h-4 w-4 rounded border-white/20 bg-slate-900/70 text-cyan-500"
                  />
                  Manter sessão
                </label>
                <a href="/recuperar" className="text-sm text-cyan-300 hover:text-cyan-200">
                  Esqueceste-te?
                </a>
              </div>

              {error && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-gradient-to-r from-cyan-500 to-fuchsia-500 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {loading ? "A entrar…" : "Entrar"}
              </button>

              <p className="pt-2 text-center text-xs text-slate-500">
                Contas novas só são criadas no checkout (Starter, Pro, Agências).
              </p>
              {demoUsers.length > 0 && (
                <div className="rounded-lg border border-white/5 bg-slate-900/60 p-3 text-[11px] text-slate-400">
                  <p className="font-medium text-slate-300">Contas de demonstração</p>
                  <ul className="mt-2 space-y-1">
                    {demoUsers.map((user) => (
                      <li key={user.email}>
                        <code className="text-cyan-200">{user.email}</code> / <code className="text-cyan-200">{user.password}</code>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </form>
          </div>
          {/* painel direito igual */}
        </div>
      </div>
    </section>
  );
}
