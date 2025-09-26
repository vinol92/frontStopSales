import { api } from "src/boot/axios";

const EmailService = {
  async saveEmail(emailData) {
    const token = sessionStorage.getItem("access_token");
    if (!token) throw new Error("No hay sesión activa");

    try {
      const response = await api.post("/api/mails", emailData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      return response.data;
    } catch (error) {
      throw new Error(
        error.response?.data?.message || "Error al crear el mail"
      );
    }
  },
  async fetchHotelEmail(idBuilding, apiforgeToken) {
    const token = sessionStorage.getItem("access_token");
    if (!token) throw new Error("No hay sesión activa");
    if (!apiforgeToken)
      throw new Error("No se encontró apiforge_token en sessionStorage");

    console.log("EmailService.fetchHotelEmail:", { idBuilding, apiforgeToken });

    try {
      const response = await api.get(
        `/api/as400/buildingsEmails/byIdBuilding/${idBuilding}/${apiforgeToken}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      console.log("EmailService.fetchHotelEmail response:", response.data);
      return response.data;
    } catch (error) {
      console.error("Error en fetchHotelEmail:", error);
      return { data: [] }; // Array vacío para no romper la plantilla
    }
  },
};
export default EmailService;
