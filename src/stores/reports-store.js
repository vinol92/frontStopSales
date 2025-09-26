import { defineStore } from 'pinia';
import ReportsService from 'src/services/ReportsService';

export const useReportsStore = defineStore('reports', {
  state: () => ({
    reportsData: [],
    loading: false,
  }),
  actions: {
    async fetchReportsDataFiltered($q, filters) {
      this.loading = true;
      try {
        const response = await ReportsService.fetchReportsDataFiltered(filters);
        if (!response.success) {
          throw new Error(response.message || 'Error en la respuesta del servidor');
        }
        this.reportsData = response.data;
      } catch (error) {
        console.error('Error fetching filtered reports data:', error);
        $q.notify({
          type: 'negative',
          message: error.message || 'Error al cargar los datos filtrados de informes',
        });
        throw error;
      } finally {
        this.loading = false;
      }
    },
  },
});