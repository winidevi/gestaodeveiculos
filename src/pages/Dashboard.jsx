import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useVehicles } from "../context/VehiclesContext.jsx";
import {
  ResponsiveContainer,
  LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar,
  PieChart, Pie, Cell,
} from "recharts";

function dateKey(d) {
  return new Date(d).toISOString().slice(0, 10);
}

function last7DaysKeys() {
  const keys = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    keys.push(dateKey(d));
  }
  return keys;
}

function toMoney(n) {
  return Number(n || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export default function Dashboard() {
  const { vehicles } = useVehicles();

  const data = useMemo(() => {
    const days = last7DaysKeys();

    // receita & multas por dia
    const receitaByDay = Object.fromEntries(days.map((k) => [k, 0]));
    const multasByDay = Object.fromEntries(days.map((k) => [k, 0]));

    for (const v of vehicles || []) {
      for (const p of v.pagamentos || []) {
        const k = p.data || dateKey(p.criadoEm || new Date());
        if (k in receitaByDay) receitaByDay[k] += Number(p.valor || 0);
      }
      for (const m of v.multas || []) {
        const k = m.data || dateKey(m.criadoEm || new Date());
        if (k in multasByDay) multasByDay[k] += Number(m.valor || 0);
      }
    }

    const series = days.map((k) => ({
      dia: k.slice(5), // MM-DD
      receita: receitaByDay[k],
      multas: multasByDay[k],
      resultado: receitaByDay[k] - multasByDay[k],
    }));

    // status
    const statusCounts = { DISPONIVEL: 0, LOCADO: 0, MANUTENCAO: 0 };
    for (const v of vehicles || []) statusCounts[v.status || "DISPONIVEL"]++;

    const pie = Object.entries(statusCounts).map(([name, value]) => ({ name, value }));

    // top 5 receita
    const receitaTotal = (v) => (v.pagamentos || []).reduce((a, p) => a + Number(p.valor || 0), 0);
    const top = [...(vehicles || [])]
      .map((v) => ({ placa: v.placa, receita: receitaTotal(v) }))
      .sort((a, b) => b.receita - a.receita)
      .slice(0, 5);

    const totals = {
      receita: series.reduce((a, x) => a + x.receita, 0),
      multas: series.reduce((a, x) => a + x.multas, 0),
      resultado: series.reduce((a, x) => a + x.resultado, 0),
    };

    return { series, pie, top, totals };
  }, [vehicles]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800">
        <div className="mx-auto max-w-6xl px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold">Dashboard (7 dias)</h1>
            <p className="text-sm text-zinc-400">Visão rápida da operação</p>
          </div>
          <div className="flex gap-2">
            <Link to="/" className="rounded-xl border border-zinc-800 px-3 py-2 text-sm hover:bg-zinc-900 transition">
              Veículos
            </Link>
            <Link to="/relatorio" className="rounded-xl border border-zinc-800 px-3 py-2 text-sm hover:bg-zinc-900 transition">
              Relatório
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 space-y-6">
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Card title="Receita (7d)" value={toMoney(data.totals.receita)} />
          <Card title="Multas (7d)" value={toMoney(data.totals.multas)} />
          <Card title="Resultado (7d)" value={toMoney(data.totals.resultado)} />
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <ChartCard title="Receita por dia">
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={data.series}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="dia" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="receita" />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Multas por dia">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.series}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="dia" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="multas" />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Veículos por status">
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={data.pie} dataKey="value" nameKey="name" outerRadius={90} label />
                {/* sem cores fixas (deixa padrão) */}
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Top 5 por receita (total)">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.top}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="placa" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="receita" />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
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

function ChartCard({ title, children }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4">
      <p className="text-sm text-zinc-400 mb-3">{title}</p>
      {children}
    </div>
  );
}