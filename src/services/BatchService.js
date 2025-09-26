import { api } from "src/boot/axios";

const BatchService = {
  async saveBatch(batchData) {
    const token = sessionStorage.getItem("access_token");
    if (!token) throw new Error("No hay sesión activa");
  
    try {
      const response = await api.post("/api/batch", batchData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        withCredentials: true,
      });
      return { success: true, data: response.data.data || response.data };
    } catch (error) {
      console.error("Error al crear el batch:", error.response?.data);
      return {
        success: false,
        message: error.response?.data?.message || 'Error al crear batch',
        error: error.response?.data?.error || error.message,
      };
    }
  },

  // En src/services/BatchService.js
async updateBatch(id, batchData) {
  const token = sessionStorage.getItem("access_token");
  if (!token) throw new Error("No hay sesión activa");

  try {
    const response = await api.put(`/api/batch/${id}`, batchData, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      withCredentials: true,
    });
    return { success: true, data: response.data.data };
  } catch (error) {
    console.error("Error al actualizar el batch:", error.response?.data);
    return {
      success: false,
      message: error.response?.data?.message || 'Error al actualizar batch',
      error: error.response?.data?.error || error.message,
    };
  }
},

async saveBatchAccommodation(batchData) {
  const token = sessionStorage.getItem("access_token");
  if (!token) throw new Error("No hay sesión activa");

  try {
    const response = await api.post("/api/batchAccommodations", batchData, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      withCredentials: true,
    });
    return { success: true, data: response.data.data || response.data };
  } catch (error) {
    console.error("Error al crear el batch accommodation:", error.response?.data);
    return {
      success: false,
      message: error.response?.data?.message || 'Error al guardar batch accommodation',
      error: error.response?.data?.error || error.message,
    };
  }
},

async saveBatchBuilding(batchData) {
  const token = sessionStorage.getItem("access_token");
  if (!token) throw new Error("No hay sesión activa");

  try {
    const response = await api.post("/api/batchBuildings", batchData, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      withCredentials: true,
    });
    return { success: true, data: response.data.data || response.data };
  } catch (error) {
    console.error("Error al crear el batch building:", error.response?.data);
    return {
      success: false,
      message: error.response?.data?.message || 'Error al guardar batch building',
      error: error.response?.data?.error || error.message,
    };
  }
  },

  async saveBatchContracts(batchData) {
    const token = sessionStorage.getItem("access_token");
    if (!token) throw new Error("No hay sesión activa");

    try {
      const response = await api.post("/api/batchContracts", batchData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        withCredentials: true,
      });
      return response.data;
    } catch (error) {
      console.error("Error al crear el batch contract:", error);
      throw error;
    }
  },

  async saveBatchDate(batchData) {
    const token = sessionStorage.getItem("access_token");
    if (!token) throw new Error("No hay sesión activa");

    try {
      const response = await api.post("/api/batchDates", batchData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        withCredentials: true,
      });
      return response.data;
    } catch (error) {
      console.error("Error al crear el batch dates:", error);
      throw error;
    }
  },

  async saveBatchFees(batchData) {
    const token = sessionStorage.getItem("access_token");
    if (!token) throw new Error("No hay sesión activa");

    try {
      const response = await api.post("/api/batchFees", batchData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        withCredentials: true,
      });
      return response.data;
    } catch (error) {
      console.error("Error al crear el batch fees:", error);
      throw error;
    }
  },

  async saveBatchProcess(batchData) {
    const token = sessionStorage.getItem("access_token");
    if (!token) throw new Error("No hay sesión activa");

    try {
      const response = await api.post("/api/batchProcesses", batchData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        withCredentials: true,
      });
      return response.data;
    } catch (error) {
      console.error("Error al crear el batch process:", error);
      throw error;
    }
  },
  async updateBatchProcess(id, batchProcessData) {
    const token = sessionStorage.getItem("access_token");
    if (!token) throw new Error("No hay sesión activa");

    try {
      const response = await api.put(`/api/batchProcesses/${id}`, batchProcessData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        withCredentials: true,
      });
      return { success: true, data: response.data.data || response.data };
    } catch (error) {
      console.error("Error al actualizar el batch process:", error.response?.data);
      return {
        success: false,
        message: error.response?.data?.message || 'Error al actualizar batch process',
        error: error.response?.data?.error || error.message,
      };
    }
  },
  async saveOrderBuilding(orderBuildingData) {
    const token = sessionStorage.getItem("access_token");
    if (!token) throw new Error("No hay sesión activa");
  
    try {
      const response = await api.post("/api/orderBuilding", orderBuildingData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        withCredentials: true,
      });
      return response.data;
    } catch (error) {
      console.error("Error al crear el order building:", error);
      throw error;
    }
  },

  async saveBatchRegimes(batchRegimeData) {
    const token = sessionStorage.getItem("access_token");
    if (!token) throw new Error("No hay sesión activa");
  
    try {
      const response = await api.post("/api/batch-regimes", batchRegimeData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        withCredentials: true,
      });
      return response.data;
    } catch (error) {
      console.error("Error al crear el batch regime:", error);
      throw error;
    }
  },

    async saveBatchState(batchStateData) {
      const token = sessionStorage.getItem("access_token");
      if (!token) throw new Error("No hay sesión activa");
  
      try {
        const response = await api.post("/api/batchStates", batchStateData, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          withCredentials: true,
        });
        return response.data;
      } catch (error) {
        console.error("Error al crear el batch state:", error);
        throw error;
      }
    },
  
    async updateBatchState(batchStateId, batchStateData) {
      const token = sessionStorage.getItem("access_token");
      if (!token) throw new Error("No hay sesión activa");
  
      try {
        const response = await api.post(`/api/batchStates/${batchStateId}`, batchStateData, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          withCredentials: true,
        });
        return response.data;
      } catch (error) {
        console.error("Error al actualizar el batch state:", error);
        throw error;
      }
    },

    async saveBatchAllocation(allocationData) {
      const token = sessionStorage.getItem("access_token");
      if (!token) throw new Error("No hay sesión activa");
  
      try {
        const response = await api.post("/api/batch-allocation", allocationData, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          withCredentials: true,
        });
        return { success: true, data: response.data.data || response.data };
      } catch (error) {
        console.error("Error al crear el batch allocation:", error.response?.data);
        return {
          success: false,
          message: error.response?.data?.message || 'Error al guardar batch allocation',
          error: error.response?.data?.error || error.message,
        };
      }
    }
  
};

export default BatchService;
