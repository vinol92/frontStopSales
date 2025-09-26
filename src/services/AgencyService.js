import { api } from "src/boot/axios";

const AgencyService = {
  async createOrUpdateAgency(agencyData) { 
    const token = sessionStorage.getItem("access_token");
    if (!token) throw new Error("No hay sesión activa");

    return await api.post(
      "api/agencies",
      agencyData,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );
  },
  

  async getAgency(agencyId, buildingOrigin) {
    const token = sessionStorage.getItem("access_token");
    if (!token) throw new Error("No hay sesión activa");

    try {
      const response = await api.get(
        `/api/agencies/show?agency_id=${agencyId}&building_origin=${buildingOrigin}`, 
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      return response.data.data;
    } catch (error) {
      console.error("Error fetching agency:", error);
      return null;
    }
  },

  async getAllAgencies() {
    const token = sessionStorage.getItem("access_token");
    if (!token) throw new Error("No hay sesión activa");

    try {
      const response = await api.get(
        "/api/agencies",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      return response.data.data;
    } catch (error) {
      console.error("Error fetching all agencies:", error);
      throw error;
    }
  },
  async getExternalAgencyStates(batchId) {
    const token = sessionStorage.getItem("access_token");
    if (!token) throw new Error("No hay sesión activa");
  
    try {
      const response = await api.get(`/api/external-agency-states`, {
        params: { batch_id: batchId }, // Enviar un solo batch_id
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data.data;
    } catch (error) {
      console.error("Error fetching external agency states:", error);
      throw error;
    }
  },

  async createOrUpdateExternalAgencyState(stateData) {
    const token = sessionStorage.getItem("access_token");
    if (!token) throw new Error("No hay sesión activa");

    try {
      const response = await api.post("/api/external-agency-states", stateData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });
      return response.data.data;
    } catch (error) {
      console.error("Error creating/updating external agency state:", error);
      throw error;
    }
  },
  async updateExternalAgencyState(batchId, agencyId, state) {
    const token = sessionStorage.getItem("access_token");
    if (!token) throw new Error("No hay sesión activa");
  
    console.log('Sending PATCH request:', { batch_id: batchId, agency_id: agencyId, state }); // Depuración
    try {
      const response = await api.patch(
        "/api/external-agency-states",
        {
          batch_id: batchId,
          agency_id: agencyId,
          state,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );
      console.log('PATCH response:', response.data); // Depuración
      return response.data.data;
    } catch (error) {
      console.error("Error updating external agency state:", error);
      throw error;
    }
  }
};

export default AgencyService;