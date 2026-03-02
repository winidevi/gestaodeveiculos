import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useVehicles } from "../context/VehiclesContext.jsx";

function isoDateOnly(d) {
  return new Date(d).toISOString().slice(0, 10);
}

function toMoney(n) {
  const v = Number(n || 0);
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export default function WeeklyReport() {
  const { vehicles } = useVehicles();

  // intervalo padrão: últimos 7 dias (incluindo hoje)
  const today = isoDateOnly(new Date());
  const sevenDaysAgo = isoDateOnly(Date.now() - 6 * 24 * 60 * 60 * 1000);

  const [start, setStart] = useState(sevenDaysAgo);
  const [end, setEnd] = useState(today);

  const range = useMemo(() => {
    const startAt = new Date(`${start}T00:00:00`).getTime();
    const endAt = new Date(`${end}T23:59:59`).getTime();
    return { startAt, endAt };
  }, [start, end]);

  const report = useMemo(() => {
    const byVehicle = (vehicles || []).map((v) => {
      const eventos = (v.eventos || []).filter((e) => {
        const t = new Date(e.at).getTime();
        return t >= range.startAt && t <= range.endAt;
      });

      // métrica: "locações" = quantas vezes mudou para LOCADO no período
      const locacoes = eventos.filter(
        (e) => e.type === "STATUS_CHANGE" && e.meta?.to === "LOCADO"
      ).length;

      const manutencoes = eventos.filter(
        (e) => e.type === "STATUS_CHANGE" && e.meta?.to === "MANUTENCAO"
      ).length;

      const pagos = eventos
        .filter((e) => e.type === "PAYMENT_ADDED")
        .reduce((acc, e) => acc + Number(e.meta?.valor || 0), 0);

      const multado = eventos
        .filter((e) => e.type === "FINE_ADDED")
        .reduce((acc, e) => acc + Number(e.meta?.valor || 0), 0);

      return {
        id: v.id,
        placa: v.placa,
        statusAtual: v.status || "DISPONIVEL",
        eventos,
        locacoes,
        manutencoes,
        pagos,
        multado,
      };
    });

    const totalPagamentos = byVehicle.reduce((a, x) => a + x.pagos, 0);
    const totalMultas = byVehicle.reduce((a, x) => a + x.multado, 0);
    const totalLocacoes = byVehicle.reduce((a, x) => a + x.locacoes, 0);
    const totalManutencoes = byVehicle.reduce((a, x) => a + x.manutencoes, 0);

    // “Resultado” simples: receita - multas (você pode evoluir com custos depois)
    const resultado = totalPagamentos - totalMultas;

    return {
      byVehicle,
      totals: { totalPagamentos, totalMultas, totalLocacoes, totalManutencoes, resultado },
    };
  }, [vehicles, range]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800">
        <div className="mx-auto max-w-6xl px-4 py-4">
          <Link to="/" className="text-sm text-zinc-400 hover:text-zinc-200">
            ← Voltar
          </Link>
          <h1 className="text-xl font-semibold mt-1">Relatório de operação (7 dias)</h1>
          <p className="text-sm text-zinc-400">
            Período: {start} até {end}
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 space-y-6">
        {/* Filtros */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
          <h2 className="text-lg font-semibold">Período</h2>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-sm text-zinc-300">Início</label>
              <input
                type="date"
                value={start}
                onChange={(e) => setStart(e.target.value)}
                className="mt-1 w-full rounded-xl bg-zinc-950/60 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-600"
              />
            </div>
            <div>
              <label className="text-sm text-zinc-300">Fim</label>
              <input
                type="date"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                className="mt-1 w-full rounded-xl bg-zinc-950/60 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-600"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => {
                  setStart(sevenDaysAgo);
                  setEnd(today);
                }}
                className="w-full rounded-xl border border-zinc-800 px-4 py-2 hover:bg-zinc-950/40 transition"
              >
                Reset 7 dias
              </button>
            </div>
          </div>
        </section>

        {/* Totais */}
        <section className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          <Card title="Pagamentos" value={toMoney(report.totals.totalPagamentos)} />
          <Card title="Multas" value={toMoney(report.totals.totalMultas)} />
          <Card title="Resultado" value={toMoney(report.totals.resultado)} />
          <Card title="Locações" value={report.totals.totalLocacoes} />
          <Card title="Manutenções" value={report.totals.totalManutencoes} />
        </section>

        {/* Por veículo */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 overflow-hidden">
          <div className="px-5 py-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Resumo por veículo</h2>
            <span className="text-sm text-zinc-400">{report.byVehicle.length} veículos</span>
          </div>

          <div className="w-full overflow-auto">
            <table className="min-w-[900px] w-full text-sm">
              <thead className="bg-zinc-950/40 text-zinc-300">
                <tr className="border-y border-zinc-800">
                  <th className="text-left font-medium px-5 py-3">Placa</th>
                  <th className="text-left font-medium px-5 py-3">Status atual</th>
                  <th className="text-left font-medium px-5 py-3">Pagamentos</th>
                  <th className="text-left font-medium px-5 py-3">Multas</th>
                  <th className="text-left font-medium px-5 py-3">Locações</th>
                  <th className="text-left font-medium px-5 py-3">Eventos no período</th>
                  <th className="text-left font-medium px-5 py-3">Detalhes</th>
                </tr>
              </thead>
              <tbody>
                {report.byVehicle.map((v) => (
                  <tr key={v.id} className="border-b border-zinc-800 hover:bg-zinc-950/30">
                    <td className="px-5 py-3 font-semibold">{v.placa}</td>
                    <td className="px-5 py-3">
                      <Badge>{v.statusAtual}</Badge>
                    </td>
                    <td className="px-5 py-3">{toMoney(v.pagos)}</td>
                    <td className="px-5 py-3">{toMoney(v.multado)}</td>
                    <td className="px-5 py-3">{v.locacoes}</td>
                    <td className="px-5 py-3">{v.eventos.length}</td>
                    <td className="px-5 py-3">
                      <Link to={`/veiculos/${v.id}`} className="underline text-zinc-200 hover:text-white">
                        Abrir
                      </Link>
                    </td>
                  </tr>
                ))}
                {report.byVehicle.length === 0 && (
                  <tr>
                    <td className="px-5 py-8 text-zinc-500" colSpan={7}>
                      Nenhum veículo cadastrado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Eventos (audit) */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
          <h2 className="text-lg font-semibold">Auditoria (eventos no período)</h2>
          <p className="text-sm text-zinc-400 mt-1">
            Lista os eventos registrados de todos os veículos no intervalo.
          </p>

          <div className="mt-4 space-y-2">
            {flattenEvents(report.byVehicle).map((e) => (
              <div key={e.id} className="rounded-xl border border-zinc-800 bg-zinc-950/30 p-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium">{e.placa}</p>
                  <p className="text-xs text-zinc-400">{new Date(e.at).toLocaleString("pt-BR")}</p>
                </div>
                <p className="text-sm text-zinc-300 mt-1">
                  <span className="text-zinc-200 font-medium">{e.type}</span>{" "}
                  {renderMeta(e)}
                </p>
              </div>
            ))}

            {flattenEvents(report.byVehicle).length === 0 && (
              <p className="text-sm text-zinc-500">Nenhum evento registrado no período.</p>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

function Card({ title, value }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4">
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

function flattenEvents(byVehicle) {
  const all = [];
  for (const v of byVehicle) {
    for (const e of v.eventos) {
      all.push({ ...e, placa: v.placa });
    }
  }
  all.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
  return all;
}

function renderMeta(e) {
  const m = e.meta || {};
  if (e.type === "STATUS_CHANGE") return `(de ${m.from} → ${m.to})`;
  if (e.type === "KM_UPDATE") return `(de ${m.from} → ${m.to})`;
  if (e.type === "DRIVER_UPDATE") return `(de "${m.from}" → "${m.to}")`;
  if (e.type === "FINE_ADDED") return `(multa ${Number(m.valor || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} em ${m.data})`;
  if (e.type === "PAYMENT_ADDED") return `(pagamento ${Number(m.valor || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} em ${m.data})`;
  if (e.type === "VEHICLE_CREATED") return `(cadastrado)`;
  return "";
}