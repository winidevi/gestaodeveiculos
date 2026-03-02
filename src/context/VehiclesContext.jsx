import { createContext, useContext, useEffect, useMemo, useState } from "react";

const VehiclesContext = createContext(null);
const STORAGE_KEY = "frota.veiculos";

export function VehiclesProvider({ children }) {
  const [vehicles, setVehicles] = useState([]);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) setVehicles(JSON.parse(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(vehicles));
  }, [vehicles]);

  const normalizePlate = (p) => p.toUpperCase().replace(/\s/g, "").replace("-", "");

  const isValidPlate = (p) => {
    const plate = normalizePlate(p);
    const oldPlate = /^[A-Z]{3}[0-9]{4}$/; // ABC1234
    const mercosul = /^[A-Z]{3}[0-9][A-Z][0-9]{2}$/; // ABC1D23
    return oldPlate.test(plate) || mercosul.test(plate);
  };

  const logEvent = (vehicleId, event) => {
    const payload = {
      id: crypto.randomUUID(),
      type: event.type, // status change, locação, multa, pagamento, etc
      at: new Date().toISOString(),
      meta: event.meta || {},
    };
  // Para simplicidade, estamos armazenando os eventos dentro do próprio veículo. Em um sistema real, provavelmente teríamos um storage separado só para auditoria.
    setVehicles((prev) =>
      prev.map((v) =>
        v.id === vehicleId ? { ...v, eventos: [payload, ...(v.eventos || [])] } : v
      )
    );
  };
 // --- Ações de veículo ---
  const addVehicle = (placa) => {
    const plate = normalizePlate(placa);

    if (!isValidPlate(plate)) {
      return { ok: false, message: "Placa inválida. Ex: ABC-1234 ou ABC1D23." };
    }

    const exists = vehicles.some((v) => normalizePlate(v.placa) === plate);
    if (exists) {
      return { ok: false, message: "Essa placa já está cadastrada." };
    }

    const now = new Date().toISOString();

    const newVehicle = {
      id: crypto.randomUUID(),
      placa: plate,
      status: "DISPONIVEL", // DISPONIVEL | LOCADO | MANUTENCAO
      condutorPrincipal: "",
      kilometragem: 0,
      multas: [],
      pagamentos: [],
      eventos: [],
      criadoEm: now,
      atualizadoEm: null,
      locacaoAtual: null, // { id, inicio, cliente, diaria, observacao }
      locacoes: [],       // histórico de locações encerradas
    };

    setVehicles((prev) => [newVehicle, ...prev]);

    // Log criação
    // (usa setTimeout pra garantir que o veículo já existe no estado antes de logar)
    setTimeout(() => logEvent(newVehicle.id, { type: "VEHICLE_CREATED", meta: { placa: plate } }), 0);

    return { ok: true };
  };

  // --- Ações de locação ---
  const startRental = (id, { cliente, diaria, observacao }) => {
    setVehicles((prev) =>
      prev.map((v) => {
        if (v.id !== id) return v;

        if (v.locacaoAtual) return v; // já locado, não altera

        const payload = {
          id: crypto.randomUUID(),
          inicio: new Date().toISOString(),
          cliente: (cliente || "").trim(),
          diaria: Number(diaria || 0),
          observacao: (observacao || "").trim(),
        };

        // validações mínimas
        if (!payload.cliente || payload.diaria <= 0 || Number.isNaN(payload.diaria)) return v;

        return {
          ...v,
          status: "LOCADO",
          locacaoAtual: payload,
          atualizadoEm: new Date().toISOString(),
        };
      })
    );
    logEvent(id, { type: "RENTAL_START", meta: { cliente, diaria: Number(diaria || 0) } });
    logEvent(id, { type: "STATUS_CHANGE", meta: { from: "DISPONIVEL", to: "LOCADO" } });
    return { ok: true };
  };
  // --- Ações de fim de locação (devolução) ---
  const endRental = (id, { kmFinal } = {}) => {
    const now = new Date().toISOString();

    let ok = true;
    let message = "";

    setVehicles((prev) =>
      prev.map((v) => {
        if (v.id !== id) return v;
        if (!v.locacaoAtual) {
          ok = false;
          message = "Este veículo não está locado.";
          return v;
        }

        const kmNum = Number(kmFinal ?? v.kilometragem ?? 0);
        if (Number.isNaN(kmNum) || kmNum < 0) {
          ok = false;
          message = "KM final inválido.";
          return v;
        }

        const inicioMs = new Date(v.locacaoAtual.inicio).getTime();
        const fimMs = new Date(now).getTime();
        const dias = Math.max(1, Math.ceil((fimMs - inicioMs) / (1000 * 60 * 60 * 24)));
        const total = Number(v.locacaoAtual.diaria) * dias;

        const closed = {
          ...v.locacaoAtual,
          fim: now,
          dias,
          total,
          kmFinal: kmNum,
          encerradoEm: now,
        };

        const payment = {
          id: crypto.randomUUID(),
          data: now.slice(0, 10),
          valor: total,
          referencia: `Locação (${dias} dia(s)) - ${closed.cliente}`,
          criadoEm: now,
        };

        return {
          ...v,
          status: "DISPONIVEL",
          locacaoAtual: null,
          locacoes: [closed, ...(v.locacoes || [])],
          kilometragem: kmNum,
          pagamentos: [payment, ...(v.pagamentos || [])],
          atualizadoEm: now,
        };
      })
    );
    logEvent(id, { type: "RENTAL_END", meta: { kmFinal: Number(kmFinal ?? 0) } });
    logEvent(id, { type: "STATUS_CHANGE", meta: { from: "LOCADO", to: "DISPONIVEL" } });
    return ok ? { ok: true } : { ok: false, message };
  };
  const updateVehicle = (id, patch) => {
    const now = new Date().toISOString();

    // Pegamos o "antes" pra logar mudanças relevantes
    const before = vehicles.find((v) => v.id === id);

    setVehicles((prev) =>
      prev.map((v) => (v.id === id ? { ...v, ...patch, atualizadoEm: now } : v))
    );

    if (before) {
      if (patch.status && patch.status !== before.status) {
        logEvent(id, {
          type: "STATUS_CHANGE",
          meta: { from: before.status, to: patch.status },
        });
      }
      if (
        typeof patch.kilometragem === "number" &&
        patch.kilometragem !== (before.kilometragem ?? 0)
      ) {
        logEvent(id, {
          type: "KM_UPDATE",
          meta: { from: before.kilometragem ?? 0, to: patch.kilometragem },
        });
      }
      if (
        typeof patch.condutorPrincipal === "string" &&
        patch.condutorPrincipal !== (before.condutorPrincipal ?? "")
      ) {
        logEvent(id, {
          type: "DRIVER_UPDATE",
          meta: { from: before.condutorPrincipal ?? "", to: patch.condutorPrincipal },
        });
      }
    }

    return { ok: true };
  };

  const removeVehicle = (id) => {
    // loga antes de remover (Remover um veículo é uma ação importante, então faz sentido logar mesmo que o veículo seja deletado. Se quisermos histórico geral, depois criamos um storage separado de auditoria.)

    setVehicles((prev) => prev.filter((v) => v.id !== id));
    return { ok: true };
  };

  const addFine = (id, fine) => {
    const payload = {
      id: crypto.randomUUID(),
      data: fine.data || new Date().toISOString().slice(0, 10),
      valor: Number(fine.valor || 0),
      descricao: fine.descricao || "",
      criadoEm: new Date().toISOString(),
    };

    setVehicles((prev) =>
      prev.map((v) => (v.id === id ? { ...v, multas: [payload, ...(v.multas || [])] } : v))
    );

    logEvent(id, { type: "FINE_ADDED", meta: { valor: payload.valor, data: payload.data } });

    return { ok: true };
  };

  const addPayment = (id, payment) => {
    const payload = {
      id: crypto.randomUUID(),
      data: payment.data || new Date().toISOString().slice(0, 10),
      valor: Number(payment.valor || 0),
      referencia: payment.referencia || "",
      criadoEm: new Date().toISOString(),
    };

    setVehicles((prev) =>
      prev.map((v) => (v.id === id ? { ...v, pagamentos: [payload, ...(v.pagamentos || [])] } : v))
    );

    logEvent(id, { type: "PAYMENT_ADDED", meta: { valor: payload.valor, data: payload.data } });

    return { ok: true };
  };

  const getVehicleById = (id) => vehicles.find((v) => v.id === id);

  const value = useMemo(
    () => ({
      vehicles,
      addVehicle,
      updateVehicle,
      removeVehicle,
      addFine,
      addPayment,
      getVehicleById,
    }),
    [vehicles]
  );

  return <VehiclesContext.Provider value={{ ...value, startRental, endRental }}>{children}</VehiclesContext.Provider>;
}

export function useVehicles() {
  const ctx = useContext(VehiclesContext);
  if (!ctx) throw new Error("useVehicles deve ser usado dentro de VehiclesProvider");
  return ctx;
}