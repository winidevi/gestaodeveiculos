import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/Authcontext";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState("winicius@locadora.com");
  const [password, setPassword] = useState("071320");
  const [error, setError] = useState("");

  const onSubmit = (e) => {
    e.preventDefault();
    setError("");

    const res = login(email, password);
    if (!res.ok) {
      setError(res.message);
      return;
    }

    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen grid place-items-center bg-zinc-950 text-zinc-100 p-4">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 shadow">
<h1 className="text-4xl md:text-5xl text-blue-400/80 font-bold ">Gestão de Frota</h1>      

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="text-sm text-zinc-300 font-medium">Email:</label>
            <input
              className="mt-1 w-full rounded-xl bg-zinc-950/60 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-600"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seuemail@locadora.com"
              type="email"
              required
            />
          </div>

          <div>
            <label className="text-sm text-zinc-300 font-medium">Senha:</label>
            <input
              className="mt-1 w-full rounded-xl bg-zinc-950/60 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-600"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              type="password"
              required
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-900/60 bg-red-950/40 px-3 py-2 text-sm text-red-200">
              {error}
            </div>
          )}

          <button
            className="w-full rounded-xl bg-zinc-100 text-zinc-900 font-medium py-2 hover:bg-white transition scale-100 hover:scale-[1.02]"
            type="submit"
          >
            Entrar
          </button>

          <p className="text-xs text-zinc-500">
            Dica: winicius@locadora.com / 071320
          </p>
        </form>
      </div>
    </div>
  );
}