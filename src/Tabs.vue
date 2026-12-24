<script setup lang="ts">
import {
  IonPage,
  IonTabs,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonIcon,
  IonLabel,
} from "@ionic/vue";
import {
  listOutline,
  addCircleOutline,
  statsChartOutline,
} from "ionicons/icons";
const tabs = [
  ["reportes", "Reportes", listOutline],
  ["nuevo", "Nuevo", addCircleOutline],
  ["resumen", "Resumen", statsChartOutline],
];
</script>
<template>
  <ion-page
    ><ion-tabs
      ><ion-router-outlet /><ion-tab-bar slot="bottom">
        <ion-tab-button
          v-for="[path, label, icon] in tabs"
          :key="path"
          :tab="path"
          :href="'/tabs/' + path"
          ><ion-icon :icon="icon" /><ion-label>{{
            label
          }}</ion-label></ion-tab-button
        >
      </ion-tab-bar></ion-tabs
    ></ion-page
  >
</template>
