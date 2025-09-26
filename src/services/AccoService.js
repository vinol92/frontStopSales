import { api } from "src/boot/axios";

const AccoService = {
  async getAccosBacknet(origin, idBuilding, dateIn, dateOut) {
    const token = sessionStorage.getItem("access_token");
    const apiforgeToken = sessionStorage.getItem("apiforge_token");
    if (!token) throw new Error("No hay sesión activa");
    console.log("Solicitud a API Backnet con parámetros:", { idBuilding, dateIn, dateOut, apiforgeToken });

    return await api.get(
      `api/${origin}/accommodations/byBuildingId/${idBuilding}/${dateIn}/${dateOut}/${apiforgeToken}`, // /${apiforgeToken}
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
  },

  async getAccosAs(origin, idBuilding, dateIn, dateOut) {
    //as400/accommodations/byBuildingId/{idBuilding}/{dateIn}/{apiforgeToken}
    const token = sessionStorage.getItem("access_token");
    const apiforgeToken = sessionStorage.getItem("apiforge_token");
    if (!token) throw new Error("No hay sesión activa");

    return await api.get(
      `api/${origin}/accommodations/byBuildingId/${idBuilding}/${dateIn}/${dateOut}/${apiforgeToken}`, // /${apiforgeToken}
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
  },

  async saveAccommodationComment(buildingId, buildingOrigin, accommodationId, accommodationCode, comment) {
    const token = sessionStorage.getItem("access_token");
    if (!token) throw new Error("No hay sesión activa");

    return await api.post(
      "/api/accommodationComments",
      {
        building_id: String(buildingId),
        building_origin: buildingOrigin,
        accommodation_id: String(accommodationId),
        accommodation_code: accommodationCode,
        accommodation_comment: comment,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
  },

  // Método para obtener comentarios de una acomodación
  async getAccommodationComments(buildingId, buildingOrigin, accommodationId, accommodationCode) {
    const token = sessionStorage.getItem("access_token");
    if (!token) throw new Error("No hay sesión activa");

    return await api.get(
      `/api/accommodationComments?building_id=${buildingId}&building_origin=${buildingOrigin}&accommodation_id=${accommodationId}&accommodation_code=${accommodationCode}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
  },

  async getAccommodationCodes(origin, idBuilding, agencyId, codeAcoList) {
    const token = sessionStorage.getItem("access_token");
    const apiforgeToken = sessionStorage.getItem("apiforge_token");
    if (!token) throw new Error("No hay sesión activa");

    const codeAcoParam = codeAcoList.join(",");
    console.log("Solicitud a API Accommodation Codes con parámetros:", { origin, idBuilding, agencyId, codeAcoList, apiforgeToken });

    try {
      const response = await api.get(
        `api/accommodations/codesByAgency/${origin}/${idBuilding}/${agencyId}/${codeAcoParam}/${apiforgeToken}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      console.log("Respuesta de getAccommodationCodes:", response.data);
      return response;
    } catch (error) {
      if (error.response?.status === 404) {
        console.warn("No se encontraron códigos de acomodaciones para:", { origin, idBuilding, agencyId, codeAcoList });
        return { data: [] }; // Devolver array vacío para manejar 404
      }
      console.error("Error en getAccommodationCodes:", error);
      throw error;
    }
  },
};
export default AccoService;