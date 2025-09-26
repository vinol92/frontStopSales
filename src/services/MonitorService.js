import { api } from "src/boot/axios";

const MonitorService = {
 async fetchMonitorData({ perPage = 20, page = 1 } = {}) {
    const token = sessionStorage.getItem("access_token");
    if (!token) throw new Error("No hay sesión activa");

    try {
      const response = await api.get("/api/monitor-data", {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        params: {
          per_page: perPage,
          page: page,
        },
      });
      return response.data;
    } catch (error) {
      throw new Error(
        error.response?.data?.message || "Error al obtener los datos del monitor"
      );
    }
  },

  async fetchMonitorDataFiltered({ filters = {}, perPage = 20, page = 1 } = {}) {
    const token = sessionStorage.getItem("access_token");
    if (!token) throw new Error("No hay sesión activa");

    try {
      const response = await api.get("/api/monitor-data-filtered", {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        params: {
          batch_id: filters.batch_id || undefined,
          building_search: filters.building_search || undefined,
          building_origin: filters.building_origin || undefined,
          action_names: filters.action_names || undefined, 
          created_at_from: filters.created_at_from || undefined,
          created_at_to: filters.created_at_to || undefined,
          per_page: perPage,
          page: page,
        },
      });
      return response.data;
    } catch (error) {
      throw new Error(
        error.response?.data?.message || "Error al obtener los datos filtrados del monitor"
      );
    }
  },

 async pauseAllSendingProcesses(officeGroupId) {
  const token = sessionStorage.getItem("access_token");
  if (!token) throw new Error("No hay sesión activa");

  try {
    const response = await api.post("/api/pause-all-sending-processes", { office_group_id: officeGroupId }, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message || "Error al pausar los procesos"
    );
  }
},

async resumeAllPausedProcesses(officeGroupId) {
  const token = sessionStorage.getItem("access_token");
  if (!token) throw new Error("No hay sesión activa");

  try {
    const response = await api.post("/api/resume-all-paused-processes", { office_group_id: officeGroupId }, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message || "Error al reanudar los procesos"
    );
  }
},

async cancelSelectedProcesses(processIds) {
  const token = sessionStorage.getItem("access_token");
  if (!token) throw new Error("No hay sesión activa");

  try {
      const response = await api.post("/api/cancel-selected-processes", { process_ids: processIds }, { 
          headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
          },
      });
      return response.data;
  } catch (error) {
      throw new Error(
          error.response?.data?.message || "Error al cancelar los procesos"
      );
  }
},

};

export default MonitorService;