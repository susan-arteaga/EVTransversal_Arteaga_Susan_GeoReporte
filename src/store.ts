import { ref, computed } from "vue";
import { Preferences } from "@capacitor/preferences";
import { Network } from "@capacitor/network";
import { toastController } from "@ionic/vue";
import { Report, cacheKey, send, list, demo, weather } from "./api";
export const rows = ref<Report[]>([]);
export const visible = computed(() =>
  rows.value.filter((r) => r.pending !== "delete"),
);
export const pending = computed(
  () => rows.value.filter((r) => r.pending).length,
);
export const online = ref(navigator.onLine),
  busy = ref(false),
  error = ref(""),
  ready = ref(false);
export async function toast(message: string) {
  const t = await toastController.create({
    message,
    duration: 2200,
    position: "top",
  });
  await t.present();
}
let writes = Promise.resolve();
function persist(next: Report[]) {
  const value = JSON.stringify(next);
  return Preferences.set({ key: cacheKey, value }).then(() => {
    rows.value = next;
  });
}
function update(fn: (current: Report[]) => Report[]) {
  const op = writes.then(() => persist(fn(rows.value)));
  writes = op.catch(() => {});
  return op;
}
export async function save(r: Report, remove = false) {
  const entry: Report = { ...r, pending: remove ? "delete" : "save" };
  await update((all) => [entry, ...all.filter((x) => x.key !== r.key)]);
  toast(remove ? "Reporte eliminado" : "Guardado en el dispositivo");
  sync();
}
let again = false;
export async function sync(manual = false) {
  if (!ready.value) return;
  if (!online.value) {
    if (manual) toast("Sin conexión. Se conserva la cola.");
    return;
  }
  if (busy.value) {
    again = true;
    return;
  }
  busy.value = true;
  error.value = "";
  const count = pending.value;
  try {
    const server = await list();
    if (!demo)
      await update((all) => {
        const local = all.filter((r) => r.pending);
        const keys = new Set(local.map((r) => r.key));
        return [
          ...local,
          ...server
            .filter((r) => !keys.has(r.key))
            .sort((a, b) => b.date.localeCompare(a.date)),
        ];
      });
    for (const r of rows.value.filter((x) => x.pending)) {
      const remote = r.remote || server.find((s) => s.key === r.key)?.remote;
      let climate = r.weather;
      if (r.gps && !climate && r.pending === "save")
        try {
          climate = await weather(r.gps);
        } catch {}
      const id = await send({ ...r, remote, weather: climate });
      await update((all) =>
        all.flatMap((x) => {
          if (x.key !== r.key) return [x];
          if (x !== r) return [{ ...x, remote: id }];
          return r.pending === "delete"
            ? []
            : [{ ...r, weather: climate, remote: id, pending: undefined }];
        }),
      );
    }
    if (manual || count)
      toast(
        demo
          ? "API de prueba actualizada. Copia local."
          : "Sincronización completa",
      );
  } catch (e) {
    error.value =
      "No se pudo sincronizar. Conservamos tu copia local. " +
      (e instanceof Error ? e.message : "");
  } finally {
    busy.value = false;
    if (again) {
      again = false;
      sync();
    }
  }
}
export async function init() {
  try {
    const saved = await Preferences.get({ key: cacheKey });
    rows.value = JSON.parse(saved.value || "[]");
    ready.value = true;
    online.value = (await Network.getStatus()).connected;
    await Network.addListener("networkStatusChange", (s) => {
      const was = online.value;
      online.value = s.connected;
      if (s.connected && !was) sync(true);
    });
    sync();
  } catch {
    error.value = "No se pudo abrir el almacenamiento. Reinicia la aplicación.";
  }
}
