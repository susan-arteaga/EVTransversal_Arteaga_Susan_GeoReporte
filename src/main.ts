import { createApp } from "vue";
import { createRouter, createWebHistory } from "@ionic/vue-router";
import { IonicVue } from "@ionic/vue";
import "@ionic/vue/css/core.css";
import "@ionic/vue/css/normalize.css";
import "@ionic/vue/css/structure.css";
import "@ionic/vue/css/typography.css";
import "@ionic/vue/css/padding.css";
import "./variables.scss";
import App from "./App.vue";
import Tabs from "./Tabs.vue";
import { init } from "./store";
const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", redirect: "/tabs/reportes" },
    {
      path: "/tabs",
      component: Tabs,
      children: [
        { path: "reportes", component: () => import("./List.vue") },
        { path: "nuevo", component: () => import("./Form.vue") },
        { path: "resumen", component: () => import("./Summary.vue") },
      ],
    },
    {
      path: "/reporte/:id",
      component: () => import("./Detail.vue"),
      props: true,
    },
    { path: "/editar/:id", component: () => import("./Form.vue"), props: true },
  ],
});
const app = createApp(App).use(IonicVue).use(router);
init()
  .then(() => router.isReady())
  .then(() => app.mount("#app"));
