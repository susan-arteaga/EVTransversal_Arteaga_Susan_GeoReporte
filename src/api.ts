export const states = ["Pendiente", "En revisión", "Resuelto"] as const;
export type ReportStatus = (typeof states)[number];
export interface Position {
  lat: number;
  lon: number;
  accuracy: number;
}
export interface Report {
  key: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: ReportStatus;
  photo: string;
  gps?: Position;
  weather?: string;
  date: string;
  remote?: string;
  pending?: "save" | "delete";
}
interface Row {
  id: string | number;
  data: string;
}
interface Forecast {
  current: { temperature_2m: number; weather_code: number; time: string };
}
const url: string =
  import.meta.env.VITE_REPORTS_URL ||
  "https://jsonplaceholder.typicode.com/posts";
export const demo = url.includes("jsonplaceholder.typicode.com");
export const cacheKey = "geo-v1:" + url;
async function http<T>(
  endpoint: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  for (let i = 0; ; i++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 7000);
    const start = performance.now();
    let status = 0;
    try {
      const res = await fetch(endpoint, {
        method,
        headers: {
          Accept: "application/json",
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      });
      status = res.status;
      if (method === "DELETE" && status === 404) return undefined as T;
      if (!res.ok) throw Error("HTTP " + status);
      return (
        status === 204 || method === "DELETE" ? undefined : await res.json()
      ) as T;
    } catch (e) {
      if (
        method !== "GET" ||
        i >= 1 ||
        (status !== 0 && status < 500 && status !== 429)
      )
        throw e;
      await new Promise((resolve) => setTimeout(resolve, 400));
    } finally {
      clearTimeout(timer);
      console.info(
        method,
        endpoint.split("?")[0],
        status,
        Math.round(performance.now() - start) + " ms",
      );
    }
  }
}
export async function list(): Promise<Report[]> {
  const rows = await http<Row[]>(url + (demo ? "?_limit=3" : ""));
  if (!Array.isArray(rows)) throw Error("Respuesta inválida");
  if (demo) return [];
  return rows.map((row) => {
    const r: Report = JSON.parse(row.data);
    if (!r.key || typeof r.title !== "string" || !states.includes(r.status))
      throw Error("Registro inválido");
    return { ...r, remote: String(row.id), pending: undefined };
  });
}
export async function send(r: Report) {
  const { remote, pending, ...payload } = r;
  const endpoint = remote ? url + "/" + encodeURIComponent(remote) : url;
  if (pending === "delete") {
    if (remote) await http(endpoint, "DELETE");
    return;
  }
  // La prueba pública solo recibe campos ficticios. La foto queda en el equipo.
  const body = demo
    ? { title: "GeoReporte", body: r.status, userId: 1 }
    : { data: JSON.stringify(payload) };
  const response = await http<Row>(
    endpoint,
    remote ? (demo ? "PATCH" : "PUT") : "POST",
    body,
  );
  if (!remote && !response?.id) throw Error("Falta el id remoto");
  return remote || String(response.id);
}
export async function weather(p: Position) {
  const data = await http<Forecast>(
    "https://api.open-meteo.com/v1/forecast?latitude=" +
      p.lat.toFixed(2) +
      "&longitude=" +
      p.lon.toFixed(2) +
      "&current=temperature_2m,weather_code",
  );
  const { temperature_2m: t, weather_code: c, time } = data.current;
  if (!Number.isFinite(t) || !Number.isFinite(c)) throw Error("Sin datos");
  const label =
    c === 0
      ? "Despejado"
      : c <= 3
        ? "Con nubes"
        : c <= 48
          ? "Niebla"
          : c <= 57
            ? "Llovizna"
            : c <= 67
              ? "Lluvia"
              : c <= 77
                ? "Nieve"
                : c <= 82
                  ? "Chubascos"
                  : c <= 86
                    ? "Chubascos de nieve"
                    : "Tormenta";
  return t + " °C · " + label + " · " + time.replace("T", " ") + " UTC";
}
