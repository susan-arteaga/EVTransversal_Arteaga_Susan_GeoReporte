<script setup lang="ts">
import {
  IonApp,
  IonMenu,
  IonContent,
  IonRouterOutlet,
  IonButton,
  menuController,
} from "@ionic/vue";
import { online, pending, busy, sync, visible } from "./store";
import { demo } from "./api";
function refresh() {
  menuController.close();
  sync(true);
}
</script>
<template>
  <ion-app>
    <ion-menu content-id="main"
      ><ion-content class="ion-padding">
        <h1>GeoReporte</h1>
        <p>{{ online ? "En línea" : "Sin conexión" }}</p>
        <p>{{ visible.length }} reportes en el dispositivo</p>
        <p>{{ pending }} cambios por enviar</p>
        <ion-button expand="block" :disabled="busy" @click="refresh"
          >Sincronizar ahora</ion-button
        >
        <p>
          {{
            demo
              ? "JSONPlaceholder simula los cambios. Los datos se conservan aquí."
              : "Servidor de reportes configurado."
          }}
        </p>
        <small>Datos meteorológicos de Open-Meteo.com</small>
      </ion-content></ion-menu
    >
    <ion-router-outlet id="main"
  /></ion-app>
</template>
