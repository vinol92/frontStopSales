import { defineStore } from 'pinia';
import MonitorService from 'src/services/MonitorService';

export const useMonitorStore = defineStore('monitor', {
  state: () => ({
    monitorData: {
      data: [],
      current_page: 1,
      per_page: 20,
      total: 0,
      last_page: 1,
    },
    loading: false,
  }),
  actions: {
    async fetchMonitorData($q, { page = 1, perPage = 20 } = {}) {
      this.loading = true;
      try {
        const response = await MonitorService.fetchMonitorData({ perPage, page });
        if (!response.success) {
          throw new Error(response.message || 'Error en la respuesta del servidor');
        }
        this.monitorData = {
          data: response.data.data,
          current_page: response.data.current_page,
          per_page: response.data.per_page,
          total: response.data.total,
          last_page: response.data.last_page,
        };
      } catch (error) {
        console.error('Error fetching monitor data:', error);
        $q.notify({
          type: 'negative',
          message: error.message || 'Error al cargar los datos del monitor',
        });
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async fetchMonitorDataFiltered($q, { filters = {}, page = 1, perPage = 20 } = {}) {
      this.loading = true;
      try {
        const response = await MonitorService.fetchMonitorDataFiltered({ filters, perPage, page });
        if (!response.success) {
          throw new Error(response.message || 'Error en la respuesta del servidor');
        }
        this.monitorData = {
          data: response.data.data,
          current_page: response.data.current_page,
          per_page: response.data.per_page,
          total: response.data.total,
          last_page: response.data.last_page,
        };
      } catch (error) {
        console.error('Error fetching filtered monitor data:', error);
        $q.notify({
          type: 'negative',
          message: error.message || 'Error al cargar los datos filtrados del monitor',
        });
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async pauseAllSendingProcesses($q, username, officeGroupId) {
      this.loading = true;
      try {
        const response = await MonitorService.pauseAllSendingProcesses(officeGroupId);
        if (!response.success) {
          throw new Error(response.message || 'Error al pausar los procesos');
        }
        const updatedProcesses = response.data;
        this.monitorData.data = this.monitorData.data.map(batch => {
          if (batch.username !== username || batch.office_group_id !== officeGroupId) return batch;
          const matchingProcesses = updatedProcesses.filter(p => p.batch_id === batch.id);
          if (matchingProcesses.length > 0) {
            return {
              ...batch,
              batch_processes: batch.batch_processes.map(proc => {
                const updatedProc = matchingProcesses.find(p => p.process_id === proc.process_id);
                return updatedProc ? { ...proc, state_id: 5, state: updatedProc.state } : proc;
              })
            };
          }
          return batch;
        });
        $q.notify({
          type: 'positive',
          message: 'Los procesos en envío de la oficina han sido pausados reviselos en la pestaña Monitor.',
        });
      } catch (error) {
        console.error('Error pausing processes:', error);
        $q.notify({
          type: 'negative',
          message: error.message || 'Error al pausar los procesos',
        });
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async resumeAllPausedProcesses($q, username, officeGroupId) {
      this.loading = true;
      try {
        const response = await MonitorService.resumeAllPausedProcesses(officeGroupId);
        if (!response.success) {
          throw new Error(response.message || 'Error al reanudar los procesos');
        }
        const updatedProcesses = response.data;
        this.monitorData.data = this.monitorData.data.map(batch => {
          if (batch.username !== username || batch.office_group_id !== officeGroupId) return batch;
          const matchingProcesses = updatedProcesses.filter(p => p.batch_id === batch.id);
          if (matchingProcesses.length > 0) {
            return {
              ...batch,
              batch_processes: batch.batch_processes.map(proc => {
                const updatedProc = matchingProcesses.find(p => p.process_id === proc.process_id);
                return updatedProc ? { ...proc, state_id: 1, state: updatedProc.state } : proc;
              })
            };
          }
          return batch;
        });
        $q.notify({
          type: 'positive',
          message: 'Los procesos pausados de la oficina han sido reanudados.',
        });
      } catch (error) {
        console.error('Error resuming processes:', error);
        $q.notify({
          type: 'negative',
          message: error.message || 'Error al reanudar los procesos',
        });
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async cancelSelectedProcesses($q, selectedProcessIds) {
      this.loading = true;
      try {
        const response = await MonitorService.cancelSelectedProcesses(selectedProcessIds);
        if (!response.success) {
          throw new Error(response.message || 'Error al cancelar los procesos');
        }
        const updatedProcesses = response.data;
        this.monitorData.data = this.monitorData.data.map(batch => {
          const matchingProcesses = updatedProcesses.filter(p => p.batch_id === batch.id);
          if (matchingProcesses.length > 0) {
            return {
              ...batch,
              batch_processes: batch.batch_processes.map(proc => {
                const updatedProc = matchingProcesses.find(p => p.id === proc.id);
                return updatedProc ? { ...proc, state_id: 6, state: updatedProc.state } : proc;
              })
            };
          }
          return batch;
        });
        $q.notify({
          type: 'positive',
          message: 'Los procesos seleccionados han sido cancelados.',
        });
      } catch (error) {
        console.error('Error canceling processes:', error);
        $q.notify({
          type: 'negative',
          message: error.message || 'Error al cancelar los procesos',
        });
        throw error;
      } finally {
        this.loading = false;
      }
    },
  },
});