import { api } from "src/boot/axios";

const GroupService = {
  async getNewGroups(system, id) {
    const token = sessionStorage.getItem("access_token");
    const apiforgeToken = sessionStorage.getItem("apiforge_token");
    if (!token) throw new Error("No hay sesión activa");
    return await api.get(
      `api/datastudio/group/buildings/byOriginAndBuildingId/${system}/${id}/${apiforgeToken}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
  },

  async getAllGroups(name) {
    const token = sessionStorage.getItem("access_token");
    const apiforgeToken = sessionStorage.getItem("apiforge_token");
    if (!token) throw new Error("No hay sesión activa");

    return await api.get(
      `/api/datastudio/group/buildings/byOfficeCodeAndBuildingName/${name}/${apiforgeToken}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
  },

  // Método para guardar o actualizar comentarios
  async saveBuildingComment(buildingId, buildingOrigin, comments, important) {
    const token = sessionStorage.getItem("access_token");
    if (!token) throw new Error("No hay sesión activa");

    return await api.post(
      "/api/buildingComments",
      {
        building_id: String(buildingId),
        building_origin: buildingOrigin,
        comments: comments,
        important: important, 
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
  },

  async getBuildingComments(buildingId, buildingOrigin) {
    const token = sessionStorage.getItem("access_token");
    if (!token) throw new Error("No hay sesión activa");

    return await api.get(
      `/api/buildingComments?building_id=${buildingId}&building_origin=${buildingOrigin}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
  },
};

export default GroupService;