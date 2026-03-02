// src/pages/Vehicles.jsx
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useVehicles } from "../context/VehiclesContext.jsx";
import { useAuth } from "../context/Authcontext.jsx";

function StatusBadge({ status }) {
  const s = status || "DISPONIVEL";

  const cls =
    s === "LOCADO"
      ? "border-amber-800/60 bg-amber-950/30 text-amber-200"
      : s === "MANUTENCAO"
      ? "border-rose-900/60 bg-rose-950/30 text-rose-200"
      : "border-emerald-900/60 bg-emerald-950/25 text-emerald-200";

  const label =
    s === "DISPONIVEL" ? "DISPONÍVEL" : s === "MANUTENCAO" ? "MANUTENÇÃO" : s;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs ${cls}`}
    >
      {label}
    </span>
  );
}

export default function Vehicles() {
  const vehiclesCtx = useVehicles();
  const vehicles = vehiclesCtx?.vehicles || [];
  const addVehicle = vehiclesCtx?.addVehicle;

  const { user, logout } = useAuth();

  // Add vehicle
  const [placa, setPlaca] = useState("");
  const [error, setError] = useState("");

  // Filters
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sort, setSort] = useState("RECENTE");

  const receitaTotal = (v) =>
    (v.pagamentos || []).reduce((a, p) => a + Number(p.valor || 0), 0);

  const stats = useMemo(() => {
    const total = vehicles.length;
    const locados = vehicles.filter(
      (v) => (v.status || "DISPONIVEL") === "LOCADO"
    ).length;
    const manut = vehicles.filter(
      (v) => (v.status || "DISPONIVEL") === "MANUTENCAO"
    ).length;
    const totalMultas = vehicles.reduce(
      (acc, v) => acc + (v.multas?.length || 0),
      0
    );
    const totalPagamentos = vehicles.reduce(
      (acc, v) => acc + (v.pagamentos?.length || 0),
      0
    );
    const receita = vehicles.reduce((acc, v) => acc + receitaTotal(v), 0);

    return { total, locados, manut, totalMultas, totalPagamentos, receita };
  }, [vehicles]);

  const filtered = useMemo(() => {
    let list = [...vehicles];

    if (q.trim()) {
      const s = q.trim().toUpperCase();
      list = list.filter((v) => (v.placa || "").toUpperCase().includes(s));
    }

    if (statusFilter !== "ALL") {
      list = list.filter((v) => (v.status || "DISPONIVEL") === statusFilter);
    }

    if (sort === "PLACA")
      list.sort((a, b) => (a.placa || "").localeCompare(b.placa || ""));
    if (sort === "KM")
      list.sort(
        (a, b) => Number(b.kilometragem || 0) - Number(a.kilometragem || 0)
      );
    if (sort === "RECEITA") list.sort((a, b) => receitaTotal(b) - receitaTotal(a));
    if (sort === "RECENTE")
      list.sort(
        (a, b) => new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime()
      );

    return list;
  }, [vehicles, q, statusFilter, sort]);

  const handleAdd = (e) => {
    e.preventDefault();
    setError("");

    const plate = placa.trim();
    if (!plate) {
      setError("Digite uma placa para cadastrar.");
      return;
    }

    if (typeof addVehicle !== "function") {
      setError("Contexto de veículos não carregou. Verifique o Provider.");
      return;
    }

    const res = addVehicle(plate);

    if (res && res.ok === false) {
      setError(res.message || "Não foi possível cadastrar a placa.");
      return;
    }

    setPlaca("");
  };

  const handleClear = () => {
    setPlaca("");
    setError("");
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-950/80 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 py-4 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-xl font-semibold">Gestão de Frota</h1>
            <p className="text-sm text-zinc-400">
              Logado como{" "}
              <span className="text-zinc-200">{user?.name || "usuário"}</span>
              {user?.role ? (
                <span className="text-zinc-500"> • {user.role}</span>
              ) : null}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Link
              to="/dashboard"
              className="rounded-xl border border-zinc-800 px-3 py-2 text-sm hover:bg-zinc-900 transition"
            >
              Dashboard
            </Link>

            <Link
              to="/relatorio"
              className="rounded-xl border border-zinc-800 px-3 py-2 text-sm hover:bg-zinc-900 transition"
            >
              Relatório (7 dias)
            </Link>

            <button
              onClick={logout}
              className="rounded-xl border border-zinc-800 px-3 py-2 text-sm hover:bg-zinc-900 transition"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 space-y-6">
        {/* Stats */}
        <section className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="Veículos" value={stats.total} />
          <StatCard title="Locados" value={stats.locados} />
          <StatCard title="Manutenção" value={stats.manut} />
          <StatCard title="Multas" value={stats.totalMultas} />
          <StatCard title="Pagamentos" value={stats.totalPagamentos} />
          <StatCard
            title="Receita"
            value={stats.receita.toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
            })}
          />
        </section>

        {/* Cadastro + filtros */}
        <section className="rounded-3xl border border-zinc-800 bg-zinc-900/30 backdrop-blur p-5">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h2 className="text-lg font-semibold">Operação</h2>
              <p className="text-sm text-zinc-400 mt-1">
                Cadastre pela placa e filtre por status, KM e receita.
              </p>
            </div>

            <div className="text-sm text-zinc-400">
              <span className="text-zinc-200 font-medium">{filtered.length}</span>{" "}
              exibidos • {vehicles.length} total
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-3">
            {/* Add vehicle */}
            <form
              onSubmit={handleAdd}
              className="rounded-2xl border border-zinc-800 bg-zinc-950/30 p-4"
            >
              <p className="text-sm text-zinc-300 font-medium">
                Cadastrar veículo
              </p>

              <div className="mt-3 flex gap-2">
                <input
                  value={placa}
                  onChange={(e) => setPlaca(e.target.value)}
                  placeholder="Placa (ABC1234 ou ABC1D23)"
                  className="w-full rounded-xl bg-zinc-950/60 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-600"
                  autoComplete="off"
                />
                <button className="rounded-xl bg-zinc-100 text-zinc-900 font-medium px-4 py-2 hover:bg-white transition">
                  Adicionar
                </button>
              </div>

              <div className="mt-2">
                <button
                  type="button"
                  onClick={handleClear}
                  className="rounded-xl border border-zinc-800 px-3 py-2 text-xs hover:bg-zinc-950/40 transition"
                >
                  Limpar
                </button>
              </div>

              {error && (
                <div className="mt-3 rounded-xl border border-red-900/60 bg-red-950/40 px-3 py-2 text-sm text-red-200">
                  {error}
                </div>
              )}
            </form>

            {/* Filters */}
            <div className="lg:col-span-2 rounded-2xl border border-zinc-800 bg-zinc-950/30 p-4">
              <p className="text-sm text-zinc-300 font-medium">Filtros</p>

              <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-zinc-400">Buscar por placa</label>
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    className="mt-1 w-full rounded-xl bg-zinc-950/60 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-600"
                    placeholder="Ex: ABC"
                  />
                </div>

                <div>
                  <label className="text-xs text-zinc-400">Status</label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="mt-1 w-full rounded-xl bg-zinc-950/60 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-600"
                  >
                    <option value="ALL">Todos</option>
                    <option value="DISPONIVEL">Disponível</option>
                    <option value="LOCADO">Locado</option>
                    <option value="MANUTENCAO">Manutenção</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs text-zinc-400">Ordenar</label>
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    className="mt-1 w-full rounded-xl bg-zinc-950/60 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-600"
                  >
                    <option value="RECENTE">Mais recentes</option>
                    <option value="PLACA">Placa</option>
                    <option value="KM">Maior KM</option>
                    <option value="RECEITA">Maior receita</option>
                  </select>
                </div>
              </div>

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setQ("");
                    setStatusFilter("ALL");
                    setSort("RECENTE");
                  }}
                  className="rounded-xl border border-zinc-800 px-3 py-2 text-sm hover:bg-zinc-900 transition"
                >
                  Limpar filtros
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Table */}
        <section className="rounded-3xl border border-zinc-800 bg-zinc-900/30 backdrop-blur overflow-hidden">
          <div className="px-5 py-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Veículos cadastrados</h2>
            <span className="text-sm text-zinc-400">
              Clique na placa para abrir detalhes
            </span>
          </div>

          {filtered.length ? (
            <div className="w-full overflow-auto">
              <table className="min-w-[980px] w-full text-sm">
                <thead className="bg-zinc-950/40 text-zinc-300 sticky top-0">
                  <tr className="border-y border-zinc-800">
                    <th className="text-left font-medium px-5 py-3">Placa</th>
                    <th className="text-left font-medium px-5 py-3">Status</th>
                    <th className="text-left font-medium px-5 py-3">Condutor</th>
                    <th className="text-left font-medium px-5 py-3">KM</th>
                    <th className="text-left font-medium px-5 py-3">Multas</th>
                    <th className="text-left font-medium px-5 py-3">Pagamentos</th>
                    <th className="text-left font-medium px-5 py-3">Receita</th>
                    <th className="text-left font-medium px-5 py-3">Criado em</th>
                    <th className="text-left font-medium px-5 py-3">Ações</th>
                  </tr>
                </thead>

                <tbody>
                  {filtered.map((v) => (
                    <tr
                      key={v.id}
                      className="border-b border-zinc-800 hover:bg-zinc-950/35"
                    >
                      <td className="px-5 py-3 font-semibold">
                        <Link
                          to={`/veiculos/${v.id}`}
                          className="hover:underline hover:text-white transition"
                        >
                          {v.placa}
                        </Link>
                      </td>

                      <td className="px-5 py-3">
                        <StatusBadge status={v.status} />
                      </td>

                      <td className="px-5 py-3 text-zinc-300">
                        {v.condutorPrincipal?.trim() ? (
                          v.condutorPrincipal
                        ) : (
                          <span className="text-zinc-500">—</span>
                        )}
                      </td>

                      <td className="px-5 py-3 text-zinc-300">
                        {Number(v.kilometragem || 0)}
                      </td>

                      <td className="px-5 py-3">
                        <Badge>{v.multas?.length || 0}</Badge>
                      </td>

                      <td className="px-5 py-3">
                        <Badge>{v.pagamentos?.length || 0}</Badge>
                      </td>

                      <td className="px-5 py-3 text-zinc-300">
                        {receitaTotal(v).toLocaleString("pt-BR", {
                          style: "currency",
                          currency: "BRL",
                        })}
                      </td>

                      <td className="px-5 py-3 text-zinc-400">
                        {v.criadoEm ? (
                          formatDate(v.criadoEm)
                        ) : (
                          <span className="text-zinc-500">—</span>
                        )}
                      </td>

                      <td className="px-5 py-3">
                        <Link
                          to={`/veiculos/${v.id}`}
                          className="rounded-xl border border-zinc-800 px-3 py-1.5 text-xs hover:bg-zinc-950/40 transition"
                        >
                          Abrir
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-5 py-10 text-center text-zinc-500">
              Nenhum veículo encontrado com os filtros atuais.
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

/* ---------- Components ---------- */

function StatCard({ title, value }) {
  return (
    <div className="rounded-3xl border border-zinc-800 bg-zinc-900/30 backdrop-blur p-4">
      <p className="text-sm text-zinc-400">{title}</p>
      <p className="text-2xl font-semibold mt-1">{value}</p>
    </div>
  );
}

function Badge({ children }) {
  return (
    <span className="inline-flex items-center rounded-full border border-zinc-700 bg-zinc-950/40 px-2 py-0.5 text-xs text-zinc-200">
      {children}
    </span>
  );
}

/* ---------- Utils ---------- */

function formatDate(iso) {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return "—";
  }
}