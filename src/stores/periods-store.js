import { defineStore } from "pinia";
import { Notify } from "quasar";
import PeriodService from "src/services/PeriodService";
import AgencyService from "src/services/AgencyService";

const usePeriodsStore = defineStore("periods", {
  state: () => ({
    loading: false,
    selectedPeriods: [
      { dates: { from: "", to: "" }, action: null, delayed: 0, error: true },
    ],
    activeNotifyOver32: null,
    activeNotifyPastDates: null,
    calendarEvents: [],
    externalAgencyStates: {},
  }),

  getters: {
    getDaysDifference(state) {
      return state.selectedPeriods.map(period => {
        if (!period.dates?.from || !period.dates?.to) return 0;
        const fromDate = new Date(period.dates.from);
        const toDate = new Date(period.dates.to);
        const diffTime = Math.abs(toDate - fromDate);
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
      });
    },
    hasOver32Days() {
      return this.getDaysDifference.some(days => days > 32);
    },
    totalDays() {
      return this.getDaysDifference.reduce((sum, days) => sum + days, 0);
    },
    hasPastDates(state) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return state.selectedPeriods.some(period => {
        if (!period.dates?.from || !period.dates?.to) return false;
        const fromDate = new Date(period.dates.from);
        const toDate = new Date(period.dates.to);
        return fromDate < today || toDate < today;
      });
    },
  },

  actions: {
    resetSelectedPeriods() {
      this.selectedPeriods = [{ 
        dates: { from: "", to: "" }, 
        action: null, 
        delayed: 0, 
        error: true 
      }];
      this.externalAgencyStates = {};
      this.clearNotifications();
    },

    clearNotifications() {
      if (this.activeNotifyOver32) {
        this.activeNotifyOver32();
        this.activeNotifyOver32 = null;
      }
      if (this.activeNotifyPastDates) {
        this.activeNotifyPastDates();
        this.activeNotifyPastDates = null;
      }
    },

    checkAndNotify() {
      this.clearNotifications();

      if (this.hasOver32Days) {
        this.activeNotifyOver32 = Notify.create({
          type: 'warning',
          message: `Hay ${this.totalDays} días seleccionados (máximo recomendado: 32)`,
          timeout: 0,
          actions: [{
            label: 'X',
            color: 'white',
            handler: () => {
              this.activeNotifyOver32 = null;
            }
          }]
        });
      }

      if (this.hasPastDates) {
        this.activeNotifyPastDates = Notify.create({
          type: 'warning',
          message: 'Hay fechas seleccionadas anteriores a la fecha actual',
          timeout: 0,
          actions: [{
            label: 'X',
            color: 'white',
            handler: () => {
              this.activeNotifyPastDates = null;
            }
          }]
        });
      }
    },

    setPeriodCount(count) {
      const newPeriods = Array.from({ length: count }, () => ({
        dates: { from: "", to: "" },
        action: null,
        delayed: 0,
        error: true
      }));
      this.selectedPeriods = newPeriods;
      this.externalAgencyStates = {};
    },

    updatePeriodFromShortDate(index, fromShort, toShort) {
      const formatShortDate = (short) => {
        if (!short || short.length !== 6 || isNaN(short)) return "";
        const day = short.slice(0, 2);
        const month = short.slice(2, 4);
        const yearShort = short.slice(4, 6);
        const year = `20${yearShort}`;
        return `${year}/${month}/${day}`;
      };

      const from = formatShortDate(fromShort);
      const to = formatShortDate(toShort);

      if (from && to) {
        this.selectedPeriods[index].dates = { from, to };
        this.selectedPeriods[index].error = false;
      } else if (from) {
        this.selectedPeriods[index].dates = { from, to: from };
        this.selectedPeriods[index].error = false;
      } else {
        this.selectedPeriods[index].dates = { from: "", to: "" };
        this.selectedPeriods[index].error = true;
      }
    },

    async fetchCalendarEvents() {
      try {
        this.loading = true;
        const response = await PeriodService.fetchCalendarEvents();
        if (!response.success) {
          throw new Error(response.message || 'Error al obtener eventos del calendario');
        }
        // Depurar los datos recibidos
      //  console.log('Datos de calendarEvents (detallado):', JSON.stringify(response.data, null, 2));
        this.calendarEvents = response.data.map(event => ({
          ...event,
          state_id: Number(event.state_id), // Asegurar que state_id sea un número
          date: event.date ? event.date.replace(/-/g, '/') : null, // Normalizar formato de fecha
        }));
        // Depurar después de la transformación
       // console.log('calendarEvents después de transformación:', JSON.stringify(this.calendarEvents, null, 2));
      } catch (error) {
        Notify.create({
          type: 'negative',
          message: error.message || 'Error al cargar eventos del calendario',
        });
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async fetchExternalAgencyStates(batchId) {
      try {
        const states = await AgencyService.getExternalAgencyStates(batchId);
        this.externalAgencyStates[batchId] = states.map(state => ({
          batch_id: state.batch_id,
          agency_id: state.agency_id,
          agency_name: state.agency_name,
          state: state.state,
          batch_fee_id: state.batch_fee_id, // Almacenar batch_fee_id
        }));
       // console.log('Fetched externalAgencyStates:', this.externalAgencyStates[batchId]);
      } catch (error) {
        Notify.create({
          type: 'negative',
          message: 'Error al cargar estados de agencias externas',
        });
        throw error;
      }
    },

    setExternalAgencyState(batchId, agencyId, state) {
      if (this.externalAgencyStates[batchId]) {
        const agencyState = this.externalAgencyStates[batchId].find(
          s => s.agency_id === agencyId
        );
        if (agencyState) {
          agencyState.state = state;
        } else {
          console.warn('Agency state not found:', { batchId, agencyId });
        }
      } else {
        console.warn('Batch ID not found in externalAgencyStates:', batchId);
      }
    },

    async saveExternalAgencyState(batchId, agencyId, state, batchFeeId) {
     // console.log('Calling saveExternalAgencyState:', { batchId, agencyId, batchFeeId, state });
      try {
        // Validar batch_fee_id
        if (!batchFeeId) {
          throw new Error(`No batch_fee_id provided for batch_id: ${batchId}, agency_id: ${agencyId}`);
        }
    
        // Intentar obtener agency_name desde externalAgencyStates
        let agencyName = "Unknown Agency";
        if (this.externalAgencyStates[batchId]) {
          const agencyState = this.externalAgencyStates[batchId].find(
            s => s.agency_id === agencyId && s.batch_fee_id === batchFeeId
          );
          if (agencyState && agencyState.agency_name) {
            agencyName = agencyState.agency_name;
          } else {
            // Si no está en externalAgencyStates, consultar la API
            const agencyData = await AgencyService.getAgency(agencyId, null); // building_origin puede no ser necesario aquí
            if (agencyData && agencyData.agency_name) {
              agencyName = agencyData.agency_name;
            }
          }
        }
    
        const payload = {
          batch_id: batchId,
          batch_fee_id: batchFeeId,
          agency_id: agencyId,
          agency_name: agencyName,
          state: state ? 1 : 0, // Convertir a 1/0 para la base de datos
        };
    
       // console.log('Payload enviado a createOrUpdateExternalAgencyState:', payload);
    
        // Usar createOrUpdateExternalAgencyState para enviar el payload completo
        const response = await AgencyService.createOrUpdateExternalAgencyState(payload);
       // console.log('saveExternalAgencyState successful:', response);
    
        // Actualizar el estado local
        this.setExternalAgencyState(batchId, agencyId, state);
    
        Notify.create({
          type: 'positive',
          message: 'Estado de agencia actualizado exitosamente',
        });
      } catch (error) {
        console.error('Error in saveExternalAgencyState:', error);
        // Intentar obtener más detalles del error del backend
        const errorMessage = error.response?.data?.message || error.message || 'Error desconocido';
        Notify.create({
          type: 'negative',
          message: `Error al actualizar el estado de la agencia: ${errorMessage}`,
        });
        throw error;
      }
    },
  },

  persist: true,
});

export default usePeriodsStore;