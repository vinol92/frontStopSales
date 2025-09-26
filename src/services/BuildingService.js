import { api } from "src/boot/axios";

const BuildingService = {
  async getAllBuildings() {
    const token = sessionStorage.getItem("access_token");
    const apiforgeToken = sessionStorage.getItem("apiforge_token");

    if (!token) throw new Error("No hay sesión activa");
    return await api.get(`/api/buildings/byOfficeCode/${apiforgeToken}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  },

  async getBuildingCodes(origin, idBuilding, agencyId) {
    const token = sessionStorage.getItem("access_token");
    const apiforgeToken = sessionStorage.getItem("apiforge_token");

    if (!token) throw new Error("No hay sesión activa");
    if (!apiforgeToken)
      throw new Error("No se encontró apiforge_token en sessionStorage");

    console.log("BuildingService.getBuildingCodes:", {
      origin,
      idBuilding,
      agencyId,
      apiforgeToken,
    });

    try {
      const response = await api.get(
        `/api/buildingCodeAgency/byBuildingIdAndAgencyId/${origin}/${idBuilding}/${agencyId}/${apiforgeToken}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      console.log("BuildingService.getBuildingCodes response:", response.data);
      return response;
    } catch (error) {
      console.error("Error en getBuildingCodes:", error);
      return { data: [] }; // Array vacío para no romper la plantilla
    }
  },
};

export default BuildingService;
