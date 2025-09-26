// src/stores/global-store.js
import { defineStore } from "pinia";
import { api } from "src/boot/axios";
import { Dark, Notify } from "quasar";
import { isAuthenticated, setAuthToken } from "src/state/authState"; // Añadimos setAuthToken

const useGlobalStore = defineStore("global", {
  state: () => ({
    loading: false,
    tokens: {},
    darkMode: Dark.isActive,
    dyslexiaMode: false,
    globalUser: {},
  }),

  actions: {
    async login(credentials) {
      try {
        this.loading = true;
        const response = await api.post("/api/login", credentials, {
          headers: {
            "Content-Type": "application/json",
          },
          withCredentials: true,
        });

        this.tokens = {
          access_token: response.data.access_token,
          csrf_token: response.data.csrf_token,
          apiforge_token: response.data.apiforge_token,
        };

        this.globalUser = response.data.user;

        sessionStorage.setItem("access_token", response.data.access_token);
        sessionStorage.setItem("apiforge_token", response.data.apiforge_token);
        sessionStorage.setItem("XSRF-TOKEN", response.data.csrf_token);
        setAuthToken(response.data.access_token);
        //sessionStorage.setItem("access_token", response.data.access_token);
        isAuthenticated.value = true;

        Notify.create({
          type: "positive",
          message: `Bienvenido, ${this.globalUser.name}`,
        });
      } catch (error) {
        Notify.create({ type: "negative", message: error });
        throw error.response?.data?.message || "Error al iniciar sesión";
      } finally {
        this.loading = false;
      }
    },

    async logout() {
      try {
        await api.post(
          "/api/logout",
          {},
          {
            headers: {
              Authorization: `Bearer ${sessionStorage.getItem("access_token")}`, // Usa sessionStorage
            },
          }
        );

        isAuthenticated.value = false;
        this.tokens = {};
        this.globalUser = {};
        sessionStorage.removeItem("access_token"); // Limpia el token
        sessionStorage.removeItem("apiforge_token");
        sessionStorage.removeItem("XSRF-TOKEN");
      } catch (error) {
        throw error.response?.data?.message || "Error al cerrar sesión";
      }
    },

    toggleDarkMode() {
      Dark.toggle();
      this.darkMode = Dark.isActive;
      this.setSavedDarkMode();
    },

    setSavedDarkMode() {
      Dark.set(this.darkMode);
    },

    setDyslexiaMode(valor) {
      this.dyslexiaMode = valor;
    },
  },

  persist: true,
});

export default useGlobalStore;
