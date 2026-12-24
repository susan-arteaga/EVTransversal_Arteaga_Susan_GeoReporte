<script setup lang="ts">
import { ref, computed } from "vue";
import {
  IonPage,
  IonContent,
  IonInput,
  IonTextarea,
  IonSelect,
  IonSelectOption,
  IonButton,
  IonIcon,
  IonSpinner,
  onIonViewWillEnter,
  useIonRouter,
} from "@ionic/vue";
import { cameraOutline, locateOutline } from "ionicons/icons";
import { Report, states } from "./api";
import { locate, photo } from "./device";
import { save, visible, toast, ready } from "./store";
import Bar from "./Bar.vue";
const props = defineProps<{ id?: string }>();
const router = useIonRouter();
function blank(): Report {
  return {
    key: crypto.randomUUID(),
    date: new Date().toISOString(),
    title: "",
    description: "",
    category: "",
    priority: "Media",
    status: "Pendiente",
    photo: "",
  };
}
const draft = ref<Report>(blank()),
  saving = ref(false),
  gpsBusy = ref(false),
  cameraBusy = ref(false),
  attempt = ref(false),
  notice = ref("");
const valid = computed(
  () =>
    draft.value.title.trim().length >= 4 &&
    draft.value.description.trim().length >= 10 &&
    !!draft.value.category,
);
onIonViewWillEnter(() => {
  if (props.id) {
    const found = visible.value.find((r) => r.key === props.id);
    if (!found) {
      router.replace("/tabs/reportes");
      return;
    }
    draft.value = { ...found };
  } else if (!draft.value.gps && !gpsBusy.value) getGPS();
});
async function getGPS() {
  gpsBusy.value = true;
  notice.value = "";
  try {
    draft.value.gps = await locate();
    draft.value.weather = undefined;
  } catch {
    notice.value =
      "No se obtuvo la ubicación. Revisa los permisos o guarda sin GPS.";
  } finally {
    gpsBusy.value = false;
  }
}
async function take() {
  cameraBusy.value = true;
  try {
    draft.value.photo = await photo();
  } catch {
    toast("Sin foto. Revisa el permiso de cámara o vuelve a intentarlo.");
  } finally {
    cameraBusy.value = false;
  }
}
async function submit() {
  attempt.value = true;
  if (!valid.value || saving.value || gpsBusy.value || cameraBusy.value) return;
  saving.value = true;
  try {
    const r = draft.value;
    await save({
      ...r,
      title: r.title.trim(),
      description: r.description.trim(),
      date: props.id ? r.date : new Date().toISOString(),
    });
    draft.value = blank();
    notice.value = "";
    attempt.value = false;
    router.replace("/tabs/reportes");
  } catch {
    toast("No se pudo guardar. Revisa el espacio disponible.");
  } finally {
    saving.value = false;
  }
}
</script>
<template>
  <ion-page
    ><Bar :back="!!id" :title="id ? 'Editar' : 'Nuevo reporte'" /><ion-content
      ><main>
        <h1>¿Qué ocurrió?</h1>
        <ion-input
          fill="outline"
          label="Título"
          label-placement="stacked"
          placeholder="Ej. Bache frente a la plaza"
          v-model="draft.title"
          :maxlength="75"
        />
        <p
          class="bad"
          v-if="(attempt || draft.title) && draft.title.trim().length < 4"
        >
          Escribe al menos 4 caracteres.
        </p>
        <ion-textarea
          fill="outline"
          label="Descripción"
          label-placement="stacked"
          placeholder="Indica el lugar y qué problema viste"
          :rows="3"
          v-model="draft.description"
          :maxlength="500"
        />
        <p
          class="bad"
          v-if="
            (attempt || draft.description) &&
            draft.description.trim().length < 10
          "
        >
          Agrega más detalles (mínimo 10 caracteres).
        </p>
        <ion-select
          label="Categoría"
          placeholder="Seleccionar"
          v-model="draft.category"
          interface="popover"
          ><ion-select-option
            v-for="c in [
              'Calzada',
              'Alumbrado',
              'Basura',
              'Señalética',
              'Agua',
              'Otra',
            ]"
            :key="c"
            :value="c"
            >{{ c }}</ion-select-option
          ></ion-select
        >
        <p class="bad" v-if="attempt && !draft.category">
          Selecciona una categoría.
        </p>
        <ion-select
          label="Prioridad"
          v-model="draft.priority"
          interface="popover"
          ><ion-select-option
            v-for="p in ['Baja', 'Media', 'Alta']"
            :key="p"
            :value="p"
            >{{ p }}</ion-select-option
          ></ion-select
        >
        <ion-select
          v-if="id"
          label="Estado"
          v-model="draft.status"
          interface="popover"
          ><ion-select-option v-for="s in states" :key="s" :value="s">{{
            s
          }}</ion-select-option></ion-select
        >
        <h2>Evidencia y ubicación</h2>
        <div class="pair">
          <ion-button
            fill="outline"
            @click="take"
            :disabled="cameraBusy || saving"
            ><ion-icon slot="start" :icon="cameraOutline" />{{
              draft.photo ? "Cambiar" : "Foto"
            }}</ion-button
          >
          <ion-button
            fill="outline"
            @click="getGPS"
            :disabled="gpsBusy || saving"
            ><ion-spinner v-if="gpsBusy" /><ion-icon
              v-else
              slot="start"
              :icon="locateOutline"
            />GPS</ion-button
          >
        </div>
        <p v-if="notice" class="bad">{{ notice }}</p>
        <p v-if="draft.gps" class="meta">
          {{ draft.gps.lat.toFixed(5) }}, {{ draft.gps.lon.toFixed(5) }} · ±{{
            draft.gps.accuracy
          }}
          m
        </p>
        <img
          v-if="draft.photo"
          class="preview"
          :src="draft.photo"
          alt="Vista previa"
        />
        <ion-button
          expand="block"
          @click="submit"
          :disabled="saving || gpsBusy || cameraBusy || !ready"
          >{{ id ? "Guardar cambios" : "Guardar reporte" }}</ion-button
        >
      </main></ion-content
    ></ion-page
  >
</template>
