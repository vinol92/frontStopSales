import { api } from "src/boot/axios";

const FeeService = {
  async getFees(origin, idBuilding, idAcco, dateIn, dateOut, officeCode, idContracts = null) {
    const token = sessionStorage.getItem("access_token");
    const apiforgeToken = sessionStorage.getItem("apiforge_token");
    if (!token) throw new Error("No hay sesión activa");
    if (!apiforgeToken) throw new Error("Token de microservicios no disponible");

    // Construimos la URL según el origen
    let url;
    if (origin === "as400") {
      if (!officeCode) throw new Error("officeCode es requerido para AS400");
      url = `api/${origin}/fees/byBuildingId/${idBuilding}/${idAcco}/${dateIn}/${dateOut}/${officeCode}/${apiforgeToken}`;
    } else if (origin === "backnet") {
      url = `api/${origin}/fees/byBuildingId/${idBuilding}/${idAcco}/${dateIn}/${dateOut}${idContracts ? '/' + idContracts : ''}/${apiforgeToken}`;
    } else {
      throw new Error("Origen no soportado: " + origin);
    }

    try {
      console.log(`Requesting URL: ${url}`);
      const response = await api.get(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return response.data; // Devolver los datos directamente
    } catch (error) {
      console.error("Error en FeeService.getFees:", error.response?.data || error.message);
      if (error.response && (error.response.status === 404 || error.response.status === 500)) {
        return []; // Devolver array vacío para 404 o 500
      }
      let errorMessage = `Error al recoger datos de la API en ${origin}`;
      if (error.response?.data?.message?.includes("Route [login] not defined")) {
        errorMessage = "Error de autenticación en la API remota. Verifica el token o los contratos seleccionados.";
      }
      throw new Error(errorMessage);
    }
  },
};

export default FeeService;