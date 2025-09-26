import { route } from "quasar/wrappers";
import {
  createRouter,
  createMemoryHistory,
  createWebHistory,
  createWebHashHistory,
} from "vue-router";
import routes from "./routes";
import AuthService from "src/services/AuthService"; // Importa el servicio de autenticación

export default route(function (/* { store, ssrContext } */) {
  const createHistory = process.env.SERVER
    ? createMemoryHistory
    : process.env.VUE_ROUTER_MODE === "history"
    ? createWebHistory
    : createWebHistory;

  const Router = createRouter({
    scrollBehavior: () => ({ left: 0, top: 0 }),
    routes,

    // Configuración de historial según quasar.conf.js
    history: createHistory(process.env.VUE_ROUTER_BASE),
  });

  // Agregar el guard global para manejar autenticación
  Router.beforeEach((to, from, next) => {
    // console.info("Navegando a:", to.path);

    const isAuthenticated = AuthService.isAuthenticated();
     //console.info("¿Usuario autenticado?:", isAuthenticated);
  

    // Redirigir al login si no está autenticado y la ruta no es /login
    if (to.path !== "/login" && !isAuthenticated) {
      // console.info("No autenticado, redirigiendo a /login");
      next("/login");
    } else if (to.path === "/login" && isAuthenticated) {
      // console.info("Autenticado, redirigiendo a /");
      next("/");
    } else {
      next(); // Continuar a la ruta deseada
    }
  });

  return Router;
});
