import { useEffect, useMemo, useState } from "react";
import { ComparisonItem, PoolMemberResult, Route } from "../../core/domain/types";
import { useFuelEu } from "./use-fueleu";

type Tab = "Routes" | "Compare" | "Banking" | "Pooling";

export function App() {
  const fuelEu = useFuelEu();
  const [tab, setTab] = useState<Tab>("Routes");
  const [error, setError] = useState<string>("");

  const tabs: Tab[] = ["Routes", "Compare", "Banking", "Pooling"];

  return (
    <div className="min-h-screen bg-gradient-to-b from-cyan-50 to-slate-100 p-4 md:p-8">
      <div className="mx-auto max-w-6xl">
        <h1 className="text-2xl font-bold text-slateDeep md:text-3xl">FuelEU Maritime Compliance Dashboard</h1>
        <div className="mt-4 flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-full px-4 py-2 text-sm font-medium ${tab === t ? "bg-ocean text-white" : "bg-white text-slate-700"}`}
            >
              {t}
            </button>
          ))}
        </div>

        {error && <p className="mt-4 rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>}

        <section className="mt-6 rounded-2xl bg-white p-4 shadow-md md:p-6">
          {tab === "Routes" && <RoutesTab onError={setError} />}
          {tab === "Compare" && <CompareTab onError={setError} />}
          {tab === "Banking" && <BankingTab onError={setError} />}
          {tab === "Pooling" && <PoolingTab onError={setError} />}
        </section>
      </div>
    </div>
  );

  function RoutesTab({ onError }: { onError: (value: string) => void }) {
    const [routes, setRoutes] = useState<Route[]>([]);
    const [filters, setFilters] = useState({ vesselType: "", fuelType: "", year: "" });

    async function load() {
      try {
        onError("");
        const data = await fuelEu.listRoutes({
          vesselType: filters.vesselType || undefined,
          fuelType: filters.fuelType || undefined,
          year: filters.year ? Number(filters.year) : undefined
        });
        setRoutes(data);
      } catch (e) {
        onError((e as Error).message);
      }
    }

    useEffect(() => {
      void load();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const vesselTypes = useMemo(() => [...new Set(routes.map((r) => r.vesselType))], [routes]);
    const fuelTypes = useMemo(() => [...new Set(routes.map((r) => r.fuelType))], [routes]);

    return (
      <div>
        <h2 className="text-lg font-semibold">Routes</h2>
        <div className="mt-3 grid gap-2 md:grid-cols-4">
          <select className="rounded border p-2" value={filters.vesselType} onChange={(e) => setFilters({ ...filters, vesselType: e.target.value })}>
            <option value="">All vessel types</option>
            {vesselTypes.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <select className="rounded border p-2" value={filters.fuelType} onChange={(e) => setFilters({ ...filters, fuelType: e.target.value })}>
            <option value="">All fuel types</option>
            {fuelTypes.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
          <input className="rounded border p-2" placeholder="Year" value={filters.year} onChange={(e) => setFilters({ ...filters, year: e.target.value })} />
          <button className="rounded bg-ocean px-3 py-2 text-white" onClick={() => void load()}>
            Apply Filters
          </button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left">
                <th>routeId</th>
                <th>vesselType</th>
                <th>fuelType</th>
                <th>year</th>
                <th>ghgIntensity</th>
                <th>fuelConsumption</th>
                <th>distance</th>
                <th>totalEmissions</th>
                <th>baseline</th>
              </tr>
            </thead>
            <tbody>
              {routes.map((route) => (
                <tr key={route.routeId} className="border-b">
                  <td>{route.routeId}</td>
                  <td>{route.vesselType}</td>
                  <td>{route.fuelType}</td>
                  <td>{route.year}</td>
                  <td>{route.ghgIntensity}</td>
                  <td>{route.fuelConsumption}</td>
                  <td>{route.distance}</td>
                  <td>{route.totalEmissions}</td>
                  <td>
                    <button
                      className={`rounded px-2 py-1 text-xs ${route.isBaseline ? "bg-emerald-100 text-emerald-700" : "bg-slate-200"}`}
                      onClick={async () => {
                        try {
                          await fuelEu.setBaseline(route.routeId);
                          await load();
                        } catch (e) {
                          onError((e as Error).message);
                        }
                      }}
                    >
                      {route.isBaseline ? "Baseline" : "Set Baseline"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  function CompareTab({ onError }: { onError: (value: string) => void }) {
    const [data, setData] = useState<{ targetIntensity: number; items: ComparisonItem[] } | null>(null);

    useEffect(() => {
      fuelEu
        .getComparison()
        .then((res) => {
          onError("");
          setData(res);
        })
        .catch((e) => onError((e as Error).message));
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const maxIntensity = Math.max(...(data?.items.map((i) => i.ghgIntensity) ?? [1]));

    return (
      <div>
        <h2 className="text-lg font-semibold">Compare</h2>
        <p className="mt-1 text-sm text-slate-600">Target Intensity: {data?.targetIntensity ?? 89.3368} gCO2e/MJ</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left">
                <th>routeId</th>
                <th>ghgIntensity</th>
                <th>% difference</th>
                <th>compliant</th>
              </tr>
            </thead>
            <tbody>
              {data?.items.map((item) => (
                <tr key={item.routeId} className="border-b">
                  <td>{item.routeId}</td>
                  <td>{item.ghgIntensity}</td>
                  <td>{item.percentDiff}%</td>
                  <td>{item.compliant ? "✅" : "❌"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-5">
          <p className="mb-2 text-sm font-medium">GHG Intensity Chart</p>
          <div className="space-y-2">
            {data?.items.map((item) => (
              <div key={item.routeId} className="flex items-center gap-2">
                <div className="w-16 text-xs">{item.routeId}</div>
                <div className="h-5 rounded bg-cyan-200" style={{ width: `${(item.ghgIntensity / maxIntensity) * 100}%` }} />
                <span className="text-xs">{item.ghgIntensity}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  function BankingTab({ onError }: { onError: (value: string) => void }) {
    const [shipId, setShipId] = useState("S002");
    const [year, setYear] = useState(2024);
    const [amount, setAmount] = useState("100");
    const [snapshot, setSnapshot] = useState<{ cbGco2eq: number } | null>(null);
    const [kpi, setKpi] = useState<{ cb_before: number; applied?: number; banked?: number; cb_after: number } | null>(null);

    async function refresh() {
      try {
        onError("");
        const cb = await fuelEu.computeCb(shipId, year);
        setSnapshot(cb);
      } catch (e) {
        onError((e as Error).message);
      }
    }

    useEffect(() => {
      void refresh();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [shipId, year]);

    return (
      <div>
        <h2 className="text-lg font-semibold">Banking</h2>
        <div className="mt-3 grid gap-2 md:grid-cols-4">
          <input className="rounded border p-2" value={shipId} onChange={(e) => setShipId(e.target.value)} placeholder="Ship ID" />
          <input className="rounded border p-2" value={year} onChange={(e) => setYear(Number(e.target.value))} />
          <input className="rounded border p-2" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount" />
          <button className="rounded bg-slate-800 px-3 py-2 text-white" onClick={() => void refresh()}>
            Recompute CB
          </button>
        </div>
        <p className="mt-3 text-sm">Current CB: {snapshot?.cbGco2eq ?? "-"}</p>
        <div className="mt-3 flex gap-2">
          <button
            className="rounded bg-emerald-600 px-3 py-2 text-white disabled:opacity-50"
            disabled={!snapshot || snapshot.cbGco2eq <= 0}
            onClick={async () => {
              try {
                const result = await fuelEu.bankSurplus({ shipId, year, amount: Number(amount) });
                setKpi({ cb_before: result.cbBefore, banked: result.banked, cb_after: result.cbAfter });
                await refresh();
              } catch (e) {
                onError((e as Error).message);
              }
            }}
          >
            Bank Surplus
          </button>
          <button
            className="rounded bg-amber-500 px-3 py-2 text-white disabled:opacity-50"
            disabled={!snapshot || snapshot.cbGco2eq >= 0}
            onClick={async () => {
              try {
                const result = await fuelEu.applyBanked({ shipId, year, amount: Number(amount) });
                setKpi({ cb_before: result.cbBefore, applied: result.applied, cb_after: result.cbAfter });
                await refresh();
              } catch (e) {
                onError((e as Error).message);
              }
            }}
          >
            Apply Banked
          </button>
        </div>
        {kpi && (
          <div className="mt-4 rounded bg-slate-50 p-3 text-sm">
            <div>cb_before: {kpi.cb_before}</div>
            <div>applied: {kpi.applied ?? 0}</div>
            <div>banked: {kpi.banked ?? 0}</div>
            <div>cb_after: {kpi.cb_after}</div>
          </div>
        )}
      </div>
    );
  }

  function PoolingTab({ onError }: { onError: (value: string) => void }) {
    const [year, setYear] = useState(2025);
    const [membersText, setMembersText] = useState("S002,1200\nS003,-500\nS004,-300");
    const [result, setResult] = useState<{ sum: number; members: PoolMemberResult[] } | null>(null);

    const parsedMembers = useMemo(
      () =>
        membersText
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line) => {
            const [shipId, cb] = line.split(",");
            return { shipId: shipId.trim(), cb: Number(cb) };
          }),
      [membersText]
    );

    const sum = parsedMembers.reduce((acc, curr) => acc + curr.cb, 0);
    const isValid = sum >= 0;

    return (
      <div>
        <h2 className="text-lg font-semibold">Pooling</h2>
        <div className="mt-3 grid gap-2 md:grid-cols-2">
          <input className="rounded border p-2" value={year} onChange={(e) => setYear(Number(e.target.value))} />
          <div className={`rounded p-2 text-sm font-medium ${isValid ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
            Pool Sum: {sum.toFixed(2)}
          </div>
        </div>
        <textarea className="mt-3 min-h-36 w-full rounded border p-2 font-mono text-sm" value={membersText} onChange={(e) => setMembersText(e.target.value)} />
        <p className="mt-1 text-xs text-slate-600">Input format: shipId,cb per line</p>
        <button
          className="mt-3 rounded bg-ocean px-3 py-2 text-white disabled:opacity-50"
          disabled={!isValid}
          onClick={async () => {
            try {
              onError("");
              const data = await fuelEu.createPool({ year, members: parsedMembers });
              setResult({ sum: data.sum, members: data.members });
            } catch (e) {
              onError((e as Error).message);
            }
          }}
        >
          Create Pool
        </button>
        {result && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th>shipId</th>
                  <th>cb_before</th>
                  <th>cb_after</th>
                </tr>
              </thead>
              <tbody>
                {result.members.map((m) => (
                  <tr key={m.shipId} className="border-b">
                    <td>{m.shipId}</td>
                    <td>{m.cbBefore}</td>
                    <td>{m.cbAfter}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }
}
