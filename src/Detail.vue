<script setup lang="ts">
import { computed } from "vue";
import {
  IonPage,
  IonContent,
  IonButton,
  alertController,
  useIonRouter,
} from "@ionic/vue";
import { visible, save, toast } from "./store";
import Bar from "./Bar.vue";
import Badge from "./Badge.vue";
const props = defineProps<{ id: string }>();
const r = computed(() => visible.value.find((x) => x.key === props.id));
const router = useIonRouter();
async function remove() {
  const a = await alertController.create({
    header: "¿Eliminar este reporte?",
    message: "Esta acción no se puede deshacer.",
    buttons: [
      { text: "Cancelar", role: "cancel" },
      { text: "Eliminar", role: "destructive" },
    ],
  });
  await a.present();
  if ((await a.onDidDismiss()).role === "destructive" && r.value) {
    try {
      await save(r.value, true);
      router.replace("/tabs/reportes");
    } catch {
      toast("No se pudo eliminar.");
    }
  }
}
</script>
<template>
  <ion-page
    ><Bar title="Detalle" back /><ion-content
      ><main v-if="r">
        <small>{{ r.category }} · Prioridad {{ r.priority }}</small>
        <h1>{{ r.title }}</h1>
        <Badge :status="r.status" />
        <p class="meta">
          {{ new Date(r.date).toLocaleString("es-CL") }} ·
          {{ r.pending ? "En cola" : "Enviado" }}
        </p>
        <img
          class="preview"
          v-if="r.photo"
          :src="r.photo"
          alt="Fotografía del reporte"
        />
        <p>{{ r.description }}</p>
        <section>
          <h2>Ubicación y clima</h2>
          <p v-if="r.gps">
            {{ r.gps.lat.toFixed(5) }}, {{ r.gps.lon.toFixed(5) }} · ±{{
              r.gps.accuracy
            }}
            m
          </p>
          <p v-else>Sin ubicación</p>
          <p>{{ r.weather || "Clima no disponible" }}</p>
          <small v-if="r.weather">Open-Meteo · hora de consulta</small>
        </section>
        <ion-button expand="block" @click="router.push('/editar/' + id)"
          >Editar reporte</ion-button
        >
        <ion-button expand="block" color="danger" fill="clear" @click="remove"
          >Eliminar reporte</ion-button
        >
      </main>
      <main v-else>Reporte no disponible</main></ion-content
    ></ion-page
  >
</template>
