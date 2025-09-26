import { api } from "src/boot/axios";

const ReportsService = {
  async fetchReportsDataFiltered(filters) {
    const token = sessionStorage.getItem("access_token");
    if (!token) throw new Error("No hay sesión activa");

    try {
      const response = await api.get("/api/reports-data-filtered", {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        params: {
          building_search: filters.building_search || undefined,
          building_origin: filters.building_origin || undefined,
          action_names: filters.action_names || undefined,
          start_date_from: filters.start_date_from || undefined,
          start_date_to: filters.start_date_to || undefined,
          end_date_from: filters.end_date_from || undefined,
          end_date_to: filters.end_date_to || undefined,
          code_regime: filters.code_regime || undefined,
          fee_search: filters.fee_search || undefined,
          allocation_value: filters.allocation_value || undefined,
          created_at_from: filters.created_at_from || undefined,
          created_at_to: filters.created_at_to || undefined,
        },
      });
      return response.data;
    } catch (error) {
      throw new Error(
        error.response?.data?.message || "Error al obtener los datos filtrados de informes"
      );
    }
  },
};

export default ReportsService;