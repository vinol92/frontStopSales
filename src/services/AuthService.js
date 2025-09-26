import { api } from "src/boot/axios";
import { isAuthenticated, setAuthToken } from "src/state/authState"; // Añadimos setAuthToken

const AuthService = {
  async login(credentials) {
    try {
      // Llamada al endpoint de login
      const response = await api.post("/api/login", credentials);

      // Guarda el token y actualiza el estado global NO SE GUARDA AQUI SE GUARDAN EN GLOBAL-STORE XD
      setAuthToken(response.data.access_token);
      //sessionStorage.setItem("apiforge_token", response.data.apiforge_token);

      isAuthenticated.value = true;

      return response.data; // Retorna los datos del usuario
    } catch (error) {
      throw error.response?.data?.message || "Error al iniciar sesión";
    }
  },

  async logout() {
    try {
      // Llama al endpoint de logout
      await api.post(
        "/api/logout",
        {},
        {
          headers: {
            Authorization: `Bearer ${sessionStorage.getItem("access_token")}`, 
          },
        }
      );
  
      // Limpia el almacenamiento y el estado global
      sessionStorage.removeItem("access_token"); // Limpia sessionStorage también
      localStorage.removeItem("stepper");
      localStorage.removeItem("global");
      localStorage.removeItem("groups");
      isAuthenticated.value = false;
    } catch (error) {
      throw error.response?.data?.message || "Error al cerrar sesión";
    }
  },

  isAuthenticated() {
    return isAuthenticated.value;
  },
};

export default AuthService;
