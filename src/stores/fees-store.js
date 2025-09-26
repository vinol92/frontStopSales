import { defineStore } from "pinia";
import { Notify } from "quasar";
import FeeService from "src/services/FeeService";
import useGlobalStore from "./global-store";
import { useAgencyStore } from "./agency-store";

export const useFeesStore = defineStore("fees", {
  state: () => ({
    loading: false,
    loadingPerCent: 100,
    selectedFees: [],
    fees: [],
    expandedGroups: new Set(),
    idContracts: null,
  }),

  actions: {
    setIdContracts(idContracts) {
      this.idContracts = idContracts || null;
      console.log("feesStore.setIdContracts:", this.idContracts);
    },

    async loadFees(accommodations, periods) {
      if (this.loading) {
        return;
      }

      this.fees = [];
      const globalStore = useGlobalStore();
      const agencyStore = useAgencyStore();
      const user_office = globalStore.globalUser?.user_office || null;

      if (!user_office || typeof user_office !== "string") {
        Notify.create({
          type: "negative",
          message: "Error: Debes iniciar sesión o user_office no es válido",
        });
        this.loading = false;
        return;
      }

      const officeCode = user_office.substring(0, 2);

      const fetchFees = async (
        origin,
        buildingId,
        codes,
        from,
        to,
        officeCode,
        idContracts
      ) => {
        try {
          if (codes) {
            const response = await FeeService.getFees(
              origin,
              buildingId,
              codes,
              from.replace(/\//g, "-"),
              to.replace(/\//g, "-"),
              origin === "as400" ? officeCode : undefined,
              origin === "backnet" ? idContracts : undefined
            );

            if (response.length === 0) {
              Notify.create({
                type: "warning",
                message: `No se encontraron tarifas para los parámetros proporcionados en ${origin}`,
              });
            }

            this.fees.push(...response);
          }
        } catch (error) {
          console.error("Error en fetchFees:", error.message);
          let errorMessage = `Error al recoger datos de la API en ${origin}`;
          if (error.message.includes("Route [login] not defined")) {
            errorMessage = "Error de autenticación en la API remota. Verifica el token o los contratos seleccionados.";
          } else if (error.message.includes("No se encontraron tarifas")) {
            errorMessage = "No se encontraron tarifas para los parámetros proporcionados.";
          }
          Notify.create({
            type: "negative",
            message: errorMessage,
          });
        }
      };

      this.loading = true;
      this.loadingPerCent = 0;
      this.fees = [];

      const backnetAccos = new Map();
      const as400Accos = new Map();

      for (const accommodation of accommodations) {
        const { origin, id_building: buildingId, code } = accommodation;
        const key = `${origin}-${buildingId}`;

        if (origin === "backnet") {
          if (!backnetAccos.has(key)) {
            backnetAccos.set(key, { origin, buildingId, codes: [] });
          }
          if (!backnetAccos.get(key).codes.includes(code)) {
            backnetAccos.get(key).codes.push(code);
          }
        }

        if (origin === "as400") {
          if (!as400Accos.has(key)) {
            as400Accos.set(key, { origin, buildingId, codes: [] });
          }
          if (!as400Accos.get(key).codes.includes(code)) {
            as400Accos.get(key).codes.push(code);
          }
        }
      }

      const backnetAccosArray = Array.from(backnetAccos.values()).map(
        (item) => ({
          origin: item.origin,
          buildingId: item.buildingId,
          codes: item.codes.join(","),
        })
      );

      const as400AccosArray = Array.from(as400Accos.values()).map((item) => ({
        origin: item.origin,
        buildingId: item.buildingId,
        codes: item.codes.join(","),
      }));

      try {
        const totalIterations =
          periods.length * (backnetAccosArray.length + as400AccosArray.length);
        let completedIterations = 0;

        for (const period of periods) {
          const { from, to } = period.dates;

          for (const accommodation of backnetAccosArray) {
            const { origin, buildingId, codes } = accommodation;
            await fetchFees(origin, buildingId, codes, from, to, officeCode, this.idContracts);
            completedIterations++;
            this.loadingPerCent = Math.round(
              (completedIterations / totalIterations) * 100
            );
          }

          for (const accommodation of as400AccosArray) {
            const { origin, buildingId, codes } = accommodation;
            await fetchFees(origin, buildingId, codes, from, to, officeCode, undefined);
            completedIterations++;
            this.loadingPerCent = Math.round(
              (completedIterations / totalIterations) * 100
            );
          }
        }

        if (this.fees.length === 0) {
          Notify.create({
            type: "warning",
            message: "No se encontraron datos de fees para la búsqueda realizada",
          });
        }
      } catch (error) {
        Notify.create({
          type: "negative",
          message: error?.message || "Error loading fees 5-442-434",
        });
      } finally {
        console.log("Datos crudos de this.fees antes de procesar:", this.fees);

      const processData = (data) => {
          if (!Array.isArray(data) || data.length === 0) {
            return [];
          }
          return data.map((item) => {
            let emailsArray = [];
            if (item.origin === "as400") {
              emailsArray = [
                item.email1,
                item.email2,
                item.email3,
                item.email4,
                item.email5,
              ].filter((email) => email && email.trim() !== "");
            } else if (item.origin === "backnet") {
              emailsArray =
                item.email1 && item.email1.trim() !== ""
                  ? [item.email1]
                  : ["No tiene email"];
            }

            const agencyData = agencyStore.agencies.find(
              (a) => a.agency_id === item.agency_id && a.building_origin === item.origin
            );

            const processedItem = {
              ...item,
              start_fee_data: item.start_fee_data,
              finish_fee_data: item.finish_fee_data,
              compositeKey: `${item.fee_id || "unknown"}-${
                item.origin || "unknown"
              }-${item.id_building || "unknown"}-${
                item.finish_fee_data || "unknown"
              }-${item.agency_id || "unknown"}`,
              agency_id: item.agency_id,
              agency_name: item.agency_name,
              emails: emailsArray,
              external_stop_sale: agencyData?.external_stop_sale || false,
            };
            return processedItem;
          });
        };

        this.fees = processData(this.fees);
        console.log("Datos procesados de this.fees:", this.fees);
        this.loading = false;
        console.log(
          "Conteo de agencias por fee_id en store.fees:",
          this.fees.reduce((acc, fee) => {
            const key = `${fee.fee_id}-${fee.origin}`;
            acc[key] = (acc[key] || 0) + 1;
            return acc;
          }, {})
        );
      }
    },

    async test() {
      this.loading = true;
      try {
        const timeout = Math.floor(Math.random() * (5000 - 1000 + 1)) + 1000;
        await new Promise((resolve) => {
          setTimeout(() => {
            resolve();
          }, timeout);
        });
      } catch (e) {
        Notify.create({
          type: "negative",
          message: `Error: ${e}`,
        });
      } finally {
        this.loading = false;
      }
    },

    async resetSelectedFees() {
      this.fees = [];
      this.selectedFees = [];
      this.expandedGroups = new Set();
      this.loading = false;
      this.loadingPerCent = 100;
      this.idContracts = null;
    },
  },
  persist: true,
});