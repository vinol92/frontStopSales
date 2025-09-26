import { boot } from "quasar/wrappers";
import axios from "axios";
import { initAuthCheck } from "src/state/authState";

// Be careful when using SSR for cross-request state pollution
// due to creating a Singleton instance here;
// If any client changes this (global) instance, it might be a
// good idea to move this instance creation inside of the
// "export default () => {}" function below (which runs individually
// for each client)
//const api = axios.create({ baseURL: "https://backstopsales.sidetours.com" });
const api = axios.create({ baseURL: "http://localhost:8001" });

// Incluir cookies automáticamente
api.defaults.withCredentials = true;

// Interceptor para añadir el token en cada solicitud
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("access_token");
  //const token = useAuthStore.useAuthStore();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default boot(({ app }) => {
  // for use inside Vue files (Options API) through this.$axios and this.$api

  app.config.globalProperties.$axios = axios;
  // ^ ^ ^ this will allow you to use this.$axios (for Vue Options API form)
  //       so you won't necessarily have to import axios in each vue file

  app.config.globalProperties.$api = api;

  // ^ ^ ^ this will allow you to use this.$api (for Vue Options API form)
  //       so you can easily perform requests against your app's API
  // Iniciamos la verificación del tiempo aquí
  initAuthCheck();
});

export { api };
