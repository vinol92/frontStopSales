import { ref } from "vue";

// Estado de autenticacion
export const isAuthenticated = ref(!!sessionStorage.getItem("access_token")); 

// Funcion para guardar el token y su timestamp
export const setAuthToken = (token) => {
  sessionStorage.setItem("access_token", token);
  sessionStorage.setItem("token_timestamp", Date.now()); // Guardamos el momento exacto en milisegundos
  isAuthenticated.value = true;
};

// Tu funcion existente para limpiar todo
const eliminarTodosDatosLocales = () => {
  sessionStorage.clear();
  location.reload(); 
};

// Funcion para verificar si han pasado 9 horas
const checkTokenExpiration = () => {
  const tokenTimestamp = sessionStorage.getItem("token_timestamp");
  if (!tokenTimestamp) return; 

  const currentTime = Date.now();
  const timeElapsed = currentTime - tokenTimestamp; 
  const nineHoursInMs = 9 * 60 * 60 * 1000; // 9 horas

  if (timeElapsed >= nineHoursInMs) {
    eliminarTodosDatosLocales(); // Si han pasado 9 horas, limpia y recarga
  }
};

// Ejecutar la verificacion al cargar la app o cada cierto tiempo
export const initAuthCheck = () => {
  checkTokenExpiration(); // Verifica al iniciar
  setInterval(checkTokenExpiration, 60000); // Verifica cada minuto
};