<script setup lang="ts">
import {
  IonPage,
  IonContent,
  IonGrid,
  IonRow,
  IonCol,
  IonButton,
} from "@ionic/vue";
import { states, demo } from "./api";
import { pending, visible, sync, busy } from "./store";
import Bar from "./Bar.vue";
import Badge from "./Badge.vue";
</script>
<template>
  <ion-page
    ><Bar title="Resumen" /><ion-content
      ><main>
        <small>SEGUIMIENTO</small>
        <h1>{{ visible.length }} reportes</h1>
        <ion-grid
          ><ion-row v-for="s in states" :key="s"
            ><ion-col><Badge :status="s" /></ion-col
            ><ion-col size="2">{{
              visible.filter((r) => r.status === s).length
            }}</ion-col></ion-row
          ></ion-grid
        >
        <section>
          <h2>{{ pending }} cambios por enviar</h2>
          <p>
            {{
              demo ? "Modo de prueba · JSONPlaceholder" : "Servidor de reportes"
            }}
          </p>
          <ion-button expand="block" :disabled="busy" @click="sync(true)"
            >Sincronizar ahora</ion-button
          >
        </section>
      </main></ion-content
    ></ion-page
  >
</template>
