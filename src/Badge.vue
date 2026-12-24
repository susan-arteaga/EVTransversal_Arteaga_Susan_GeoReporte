<script setup lang="ts">
import { IonBadge } from "@ionic/vue";
import { states, ReportStatus } from "./api";
defineProps<{ status: ReportStatus }>();
</script>
<template>
  <ion-badge :class="'s' + states.indexOf(status)">{{ status }}</ion-badge>
</template>
