<script setup lang="ts">
import { useIonRouter } from "@ionic/vue";
const router = useIonRouter();
import { ref, computed } from "vue";
import {
  IonPage,
  IonContent,
  IonSearchbar,
  IonButton,
  IonList,
  IonItem,
  IonCard,
  IonThumbnail,
  IonIcon,
  IonFab,
  IonFabButton,
  IonRefresher,
  IonRefresherContent,
} from "@ionic/vue";
import { add, locationOutline } from "ionicons/icons";
import { states } from "./api";
import { visible, sync, pending } from "./store";
import Bar from "./Bar.vue";
import Badge from "./Badge.vue";
const filter = ref("Todos"),
  q = ref("");
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
const results = computed(() =>
  visible.value.filter(
    (r) =>
      (filter.value === "Todos" || r.status === filter.value) &&
      normalize([r.title, r.description, r.category].join(" ")).includes(
        normalize(q.value.trim()),
      ),
  ),
);
async function refresh(e: CustomEvent) {
  try {
    await sync(true);
  } finally {
    e.detail.complete();
  }
}
</script>
<template>
  <ion-page
    ><Bar title="GeoReporte" /><ion-content>
      <ion-refresher slot="fixed" @ionRefresh="refresh"
        ><ion-refresher-content
      /></ion-refresher>
      <main>
        <small>INCIDENCIAS EN TERRENO</small>
        <h1>Mis reportes</h1>
        <ion-searchbar
          placeholder="Buscar por título o categoría"
          :value="q"
          :debounce="300"
          @ionInput="q = $event.detail.value || ''"
        />
        <div class="filters">
          <button
            v-for="s in ['Todos', ...states]"
            :key="s"
            :aria-pressed="filter === s"
            @click="filter = s"
          >
            {{ s }}
          </button>
        </div>
        <p class="meta">
          {{ results.length }}
          {{ results.length === 1 ? "resultado" : "resultados" }}
          <span v-if="pending"> · {{ pending }} por enviar</span>
        </p>
        <ion-list
          ><ion-card v-for="r in results" :key="r.key">
            <ion-item
              button
              lines="none"
              @click="router.push('/reporte/' + r.key)"
              :detail="true"
            >
              <ion-thumbnail slot="start"
                ><img v-if="r.photo" :src="r.photo" alt="Evidencia" /><ion-icon
                  v-else
                  :icon="locationOutline"
              /></ion-thumbnail>
              <div class="row">
                <small>{{ r.category }} · {{ r.priority }}</small>
                <h2>{{ r.title }}</h2>
                <Badge :status="r.status" />
                <small v-if="r.pending">En cola</small>
              </div>
            </ion-item></ion-card
          ></ion-list
        >
        <section v-if="!results.length">
          <h2>
            {{
              visible.length ? "No hay coincidencias" : "Aún no hay reportes"
            }}
          </h2>
          <ion-button
            v-if="visible.length"
            @click="
              q = '';
              filter = 'Todos';
            "
            >Limpiar filtros</ion-button
          >
          <ion-button v-else @click="router.push('/tabs/nuevo')"
            >Crear primer reporte</ion-button
          >
        </section>
      </main>
      <ion-fab slot="fixed" vertical="bottom" horizontal="end"
        ><ion-fab-button
          aria-label="Nuevo reporte"
          @click="router.push('/tabs/nuevo')"
          ><ion-icon :icon="add" /></ion-fab-button
      ></ion-fab> </ion-content
  ></ion-page>
</template>
