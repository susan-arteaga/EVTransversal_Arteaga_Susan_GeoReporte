<script setup lang="ts">
import {
  IonHeader,
  IonToolbar,
  IonButtons,
  IonTitle,
  IonMenuButton,
  IonBackButton,
  IonSpinner,
  IonButton,
} from "@ionic/vue";
import { online, busy, error, sync } from "./store";
defineProps<{ title: string; back?: boolean }>();
</script>
<template>
  <ion-header class="ion-no-border"
    ><ion-toolbar>
      <ion-buttons slot="start"
        ><ion-back-button
          v-if="back"
          default-href="/tabs/reportes"
          text="Atrás" /><ion-menu-button v-else
      /></ion-buttons>
      <ion-title>{{ title }}</ion-title>
      <ion-spinner slot="end" v-if="busy" />
      <span slot="end" class="connection" :class="{ off: !online }">{{
        online ? "En línea" : "Sin conexión"
      }}</span>
    </ion-toolbar>
    <div class="warning" v-if="error && online">
      {{ error }}
      <ion-button fill="clear" @click="sync(true)">Reintentar</ion-button>
    </div>
  </ion-header>
</template>
