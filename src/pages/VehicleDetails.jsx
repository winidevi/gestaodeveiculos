import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useVehicles } from "../context/VehiclesContext.jsx";
import { useAuth } from "../context/Authcontext.jsx";

export default function VehicleDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const {
    getVehicleById,
    updateVehicle,
    addFine,
    addPayment,
    removeVehicle,
    startRental,
    endRental,
  } = useVehicles();

  const vehicle = useMemo(() => getVehicleById(id), [id, getVehicleById]);

  const isAdmin = user?.role === "admin";

  const [condutorPrincipal, setCondutorPrincipal] = useState(
    vehicle?.condutorPrincipal || ""
  );
  const [kilometragem, setKilometragem] = useState(
    String(vehicle?.kilometragem ?? 0)
  );
  const [status, setStatus] = useState(vehicle?.status || "DISPONIVEL");

  const [fine, setFine] = useState({ data: "", valor: "", descricao: "" });
  const [pay, setPay] = useState({ data: "", valor: "", referencia: "" });

  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  if (!vehicle) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 p-6">
        <p className="text-zinc-300">Veículo não encontrado.</p>
        <Link className="text-zinc-100 underline" to="/">
          Voltar
        </Link>
      </div>
    );
  }

  const saveBasics = () => {
    setErr("");
    setMsg("");

    const kmNum = Number(kilometragem);
    if (Number.isNaN(kmNum) || kmNum < 0) {
      setErr("KM inválido.");
      return;
    }

    updateVehicle(vehicle.id, {
      condutorPrincipal: condutorPrincipal.trim(),
      kilometragem: kmNum,
      status,
    });

    setMsg("Dados atualizados com sucesso.");
  };

  const handleDelete = () => {
    if (!isAdmin) return;
    removeVehicle(vehicle.id);
    navigate("/", { replace: true });
  };

  const handleAddFine = (e) => {
    e.preventDefault();
    setErr("");
    setMsg("");

    const valor = Number(fine.valor);
    if (!fine.data || Number.isNaN(valor) || valor <= 0) {
      setErr("Preencha data e valor da multa.");
      return;
    }

    addFine(vehicle.id, fine);
    setFine({ data: "", valor: "", descricao: "" });
    setMsg("Multa adicionada.");
  };

  const handleAddPayment = (e) => {
    e.preventDefault();
    setErr("");
    setMsg("");

    const valor = Number(pay.valor);
    if (!pay.data || Number.isNaN(valor) || valor <= 0) {
      setErr("Preencha data e valor do pagamento.");
      return;
    }

    addPayment(vehicle.id, pay);
    setPay({ data: "", valor: "", referencia: "" });
    setMsg("Pagamento registrado.");
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800">
        <div className="mx-auto max-w-6xl px-4 py-4 flex items-center justify-between">
          <div>
            <Link to="/" className="text-sm text-zinc-400 hover:text-zinc-200">
              ← Voltar
            </Link>
            <h1 className="text-xl font-semibold mt-1">{vehicle.placa}</h1>
            <p className="text-sm text-zinc-400">
              Status atual:{" "}
              <span className="text-zinc-200">
                {vehicle.status || "DISPONIVEL"}
              </span>
            </p>
          </div>

          {isAdmin && (
            <button
              onClick={handleDelete}
              className="rounded-xl border border-red-900/60 bg-red-950/30 px-3 py-2 text-sm text-red-200 hover:bg-red-950/50 transition"
            >
              Excluir veículo
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 space-y-6">
        {/* ✅ LOCAÇÃO (agora no lugar certo) */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
          <h2 className="text-lg font-semibold">Locação</h2>

          {!vehicle.locacaoAtual ? (
            <StartRentalPanel vehicle={vehicle} onStart={startRental} />
          ) : (
            <EndRentalPanel vehicle={vehicle} onEnd={endRental} />
          )}
          disabled={!!vehicle.locacaoAtual}
          {vehicle.locacaoAtual && (
            <p className="text-xs text-zinc-500 mt-1">
              Status travado durante locação.
            </p>
          )}
        </section>

        {/* Dados do veículo */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
          <h2 className="text-lg font-semibold">Dados do veículo</h2>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-sm text-zinc-300">Condutor principal</label>
              <input
                value={condutorPrincipal}
                onChange={(e) => setCondutorPrincipal(e.target.value)}
                className="mt-1 w-full rounded-xl bg-zinc-950/60 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-600"
                placeholder="Nome do condutor"
              />
            </div>

            <div>
              <label className="text-sm text-zinc-300">KM</label>
              <input
                value={kilometragem}
                onChange={(e) => setKilometragem(e.target.value)}
                className="mt-1 w-full rounded-xl bg-zinc-950/60 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-600"
                placeholder="0"
              />
            </div>

            <div>
              <label className="text-sm text-zinc-300">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="mt-1 w-full rounded-xl bg-zinc-950/60 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-600"
              >
                <option value="DISPONIVEL">DISPONÍVEL</option>
                <option value="LOCADO">LOCADO</option>
                <option value="MANUTENCAO">MANUTENÇÃO</option>
              </select>
            </div>
          </div>

          <div className="mt-4 flex gap-2">
            <button
              onClick={saveBasics}
              className="rounded-xl bg-zinc-100 text-zinc-900 font-medium px-4 py-2 hover:bg-white transition"
            >
              Salvar
            </button>
          </div>

          {err && (
            <div className="mt-3 rounded-xl border border-red-900/60 bg-red-950/40 px-3 py-2 text-sm text-red-200">
              {err}
            </div>
          )}
          {msg && (
            <div className="mt-3 rounded-xl border border-emerald-900/60 bg-emerald-950/30 px-3 py-2 text-sm text-emerald-200">
              {msg}
            </div>
          )}
        </section>

        {/* Multas + Pagamentos */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
            <h2 className="text-lg font-semibold">Adicionar multa</h2>
            <form onSubmit={handleAddFine} className="mt-4 space-y-2">
              <input
                type="date"
                value={fine.data}
                onChange={(e) => setFine((p) => ({ ...p, data: e.target.value }))}
                className="w-full rounded-xl bg-zinc-950/60 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-600"
              />
              <input
                placeholder="Valor (ex: 180.50)"
                value={fine.valor}
                onChange={(e) => setFine((p) => ({ ...p, valor: e.target.value }))}
                className="w-full rounded-xl bg-zinc-950/60 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-600"
              />
              <input
                placeholder="Descrição (opcional)"
                value={fine.descricao}
                onChange={(e) => setFine((p) => ({ ...p, descricao: e.target.value }))}
                className="w-full rounded-xl bg-zinc-950/60 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-600"
              />
              <button className="rounded-xl border border-zinc-800 px-4 py-2 hover:bg-zinc-950/40 transition">
                Registrar multa
              </button>
            </form>

            <div className="mt-4 space-y-2">
              {(vehicle.multas || []).map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-zinc-800 bg-zinc-950/30 p-3"
                >
                  <div className="flex justify-between gap-3">
                    <p className="font-medium">{m.data}</p>
                    <p className="text-zinc-200">R$ {Number(m.valor || 0).toFixed(2)}</p>
                  </div>
                  {m.descricao ? (
                    <p className="text-sm text-zinc-400 mt-1">{m.descricao}</p>
                  ) : null}
                </div>
              ))}
              {(vehicle.multas || []).length === 0 && (
                <p className="text-sm text-zinc-500">Nenhuma multa registrada.</p>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
            <h2 className="text-lg font-semibold">Registrar pagamento</h2>
            <form onSubmit={handleAddPayment} className="mt-4 space-y-2">
              <input
                type="date"
                value={pay.data}
                onChange={(e) => setPay((p) => ({ ...p, data: e.target.value }))}
                className="w-full rounded-xl bg-zinc-950/60 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-600"
              />
              <input
                placeholder="Valor (ex: 500.00)"
                value={pay.valor}
                onChange={(e) => setPay((p) => ({ ...p, valor: e.target.value }))}
                className="w-full rounded-xl bg-zinc-950/60 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-600"
              />
              <input
                placeholder="Referência (opcional)"
                value={pay.referencia}
                onChange={(e) => setPay((p) => ({ ...p, referencia: e.target.value }))}
                className="w-full rounded-xl bg-zinc-950/60 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-600"
              />
              <button className="rounded-xl border border-zinc-800 px-4 py-2 hover:bg-zinc-950/40 transition">
                Registrar pagamento
              </button>
            </form>

            <div className="mt-4 space-y-2">
              {(vehicle.pagamentos || []).map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-zinc-800 bg-zinc-950/30 p-3"
                >
                  <div className="flex justify-between gap-3">
                    <p className="font-medium">{p.data}</p>
                    <p className="text-zinc-200">R$ {Number(p.valor || 0).toFixed(2)}</p>
                  </div>
                  {p.referencia ? (
                    <p className="text-sm text-zinc-400 mt-1">{p.referencia}</p>
                  ) : null}
                </div>
              ))}
              {(vehicle.pagamentos || []).length === 0 && (
                <p className="text-sm text-zinc-500">Nenhum pagamento registrado.</p>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

/* ---------- Locação UI ---------- */

function StartRentalPanel({ vehicle, onStart }) {
  const [cliente, setCliente] = useState("");
  const [diaria, setDiaria] = useState("150");
  const [observacao, setObservacao] = useState("");
  const [localErr, setLocalErr] = useState("");
  const [localOk, setLocalOk] = useState("");

  const submit = (e) => {
    e.preventDefault();
    setLocalErr("");
    setLocalOk("");

    if (!cliente.trim()) return setLocalErr("Informe o cliente.");
    const d = Number(diaria);
    if (!d || Number.isNaN(d) || d <= 0) return setLocalErr("Diária inválida.");

    const res = onStart(vehicle.id, { cliente, diaria: d, observacao });
    if (res && res.ok === false) return setLocalErr(res.message || "Erro ao iniciar locação.");

    setLocalOk("Locação iniciada. Status mudou para LOCADO.");
    setCliente("");
    setObservacao("");
  };

  return (
    <form onSubmit={submit} className="mt-3 grid grid-cols-1 md:grid-cols-4 gap-3">
      <div>
        <label className="text-sm text-zinc-300">Cliente</label>
        <input
          value={cliente}
          onChange={(e) => setCliente(e.target.value)}
          className="mt-1 w-full rounded-xl bg-zinc-950/60 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-600"
          placeholder="Nome do cliente"
        />
      </div>

      <div>
        <label className="text-sm text-zinc-300">Diária (R$)</label>
        <input
          value={diaria}
          onChange={(e) => setDiaria(e.target.value)}
          className="mt-1 w-full rounded-xl bg-zinc-950/60 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-600"
          placeholder="150"
        />
      </div>

      <div className="md:col-span-2">
        <label className="text-sm text-zinc-300">Observação</label>
        <input
          value={observacao}
          onChange={(e) => setObservacao(e.target.value)}
          className="mt-1 w-full rounded-xl bg-zinc-950/60 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-600"
          placeholder="Opcional"
        />
      </div>

      <div className="md:col-span-4">
        <button className="rounded-xl bg-zinc-100 text-zinc-900 font-medium px-4 py-2 hover:bg-white transition">
          Iniciar locação
        </button>
      </div>

      {localErr && (
        <div className="md:col-span-4 rounded-xl border border-red-900/60 bg-red-950/40 px-3 py-2 text-sm text-red-200">
          {localErr}
        </div>
      )}
      {localOk && (
        <div className="md:col-span-4 rounded-xl border border-emerald-900/60 bg-emerald-950/30 px-3 py-2 text-sm text-emerald-200">
          {localOk}
        </div>
      )}
    </form>
  );
}

function EndRentalPanel({ vehicle, onEnd }) {
  const [kmFinal, setKmFinal] = useState(String(vehicle.kilometragem ?? 0));
  const [localErr, setLocalErr] = useState("");
  const [localOk, setLocalOk] = useState("");

  const submit = (e) => {
    e.preventDefault();
    setLocalErr("");
    setLocalOk("");

    const km = Number(kmFinal);
    if (Number.isNaN(km) || km < 0) return setLocalErr("KM final inválido.");

    const res = onEnd(vehicle.id, { kmFinal: km });
    if (res && res.ok === false) return setLocalErr(res.message || "Erro ao encerrar locação.");

    setLocalOk("Locação encerrada. Pagamento registrado automaticamente e status voltou para DISPONÍVEL.");
  };

  const inicio = vehicle.locacaoAtual?.inicio
    ? new Date(vehicle.locacaoAtual.inicio).toLocaleString("pt-BR")
    : "—";

  return (
    <div className="mt-3 space-y-3">
      <div className="rounded-xl border border-zinc-800 bg-zinc-950/30 p-3">
        <p className="text-sm text-zinc-400">Locação atual</p>
        <p className="font-medium">{vehicle.locacaoAtual?.cliente}</p>
        <p className="text-sm text-zinc-400 mt-1">
          Início: {inicio} • Diária: R$ {Number(vehicle.locacaoAtual?.diaria || 0).toFixed(2)}
        </p>
      </div>

      <form onSubmit={submit} className="flex flex-col sm:flex-row gap-2">
        <input
          value={kmFinal}
          onChange={(e) => setKmFinal(e.target.value)}
          className="w-full sm:max-w-xs rounded-xl bg-zinc-950/60 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-600"
          placeholder="KM final"
        />
        <button className="rounded-xl border border-zinc-800 px-4 py-2 hover:bg-zinc-950/40 transition">
          Encerrar locação
        </button>
      </form>

      {localErr && (
        <div className="rounded-xl border border-red-900/60 bg-red-950/40 px-3 py-2 text-sm text-red-200">
          {localErr}
        </div>
      )}
      {localOk && (
        <div className="rounded-xl border border-emerald-900/60 bg-emerald-950/30 px-3 py-2 text-sm text-emerald-200">
          {localOk}
        </div>
      )}
    </div>
  );
}