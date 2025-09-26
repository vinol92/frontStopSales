import { defineStore } from "pinia";
import { Notify } from "quasar";
import ContractService from "src/services/ContractService";
import useActionsStore from "src/stores/actions-store";

export const useContractsStore = defineStore("contracts", {
  state: () => ({
    loading: false,
    loadingPerCent: 100,
    selectedContracts: [],
    contracts: [],
    expandedGroups: new Set(),
  }),

  getters: {
    selectedContractIds(state) {
      const backnetContracts = state.selectedContracts
        .filter(contract => contract.origin === "backnet")
        .map(contract => contract.id_contract);
      return backnetContracts.length > 0 ? backnetContracts.join(",") : null;
    },
  },

  actions: {
    async loadContracts(accommodations, periods) {
      if (this.loading) {
        return;
      }

      const actionsStore = useActionsStore();

      const fetchContracts = async (origin, buildingId, codes, from, to) => {
        try {
          if (codes) {
            let response;
            console.log("Selected Action:", actionsStore.selectedActions);
            console.log("Periods:", JSON.stringify(periods, null, 2));
            if (actionsStore.selectedActions && actionsStore.selectedActions.hint && actionsStore.selectedActions.hint.trim()) {
              let regCode = actionsStore.selectedActions.hint;
              if (origin === "as400") {
                regCode = actionsStore.selectedActions.hint.split(',')[0].trim();
                console.log("Using first regime code for AS400:", regCode);
              } else {
                console.log("Using full hint for Backnet:", regCode);
              }

              if (!regCode) {
                console.warn(`No valid regime codes for ${origin}:`, actionsStore.selectedActions.hint);
                return;
              }

              console.log(`Using getContractsByRegime with regCode: ${regCode} for origin: ${origin}`);
              response = await ContractService.getContractsByRegime(
                origin,
                buildingId,
                codes,
                from.replace(/\//g, "-"),
                to.replace(/\//g, "-"),
                regCode
              );
            } else {
              console.log(`Using getContracts for origin: ${origin}`);
              response = await ContractService.getContracts(
                origin,
                buildingId,
                codes,
                from.replace(/\//g, "-"),
                to.replace(/\//g, "-")
              );
            }

            if (response.data.length === 0) {
              Notify.create({
                type: "warning",
                message: `No se encontraron contratos para los códigos ${codes} en ${origin}`,
              });
            }

            console.log(`Raw response for ${origin} - Building ${buildingId} - Codes ${codes}:`, response.data);

            const newContracts = response.data.filter(newContract =>
              !this.contracts.some(existingContract =>
                existingContract.id_contract === newContract.id_contract &&
                existingContract.origin === newContract.origin &&
                existingContract.regime_code === newContract.regime_code
              )
            );
            this.contracts.push(...newContracts);
            console.log(`Filtered new contracts for ${origin}:`, newContracts);
          }
        } catch (error) {
          console.error("Error recibido:", error.response?.data || error.message);
          let errorMessage = `Error al recoger datos de la API en ${origin}`;
          if (
            origin === "backnet" &&
            actionsStore.selectedActions &&
            error.response?.data?.message
          ) {
            let innerMessage = error.response.data.message;
            try {
              const parsed = JSON.parse(innerMessage.match(/{.*}/)?.[0] || "{}");
              innerMessage = parsed.message || innerMessage;
            } catch (e) {
              // Si no es un JSON válido, usamos el mensaje original
            }
            const errorMsg = innerMessage
              .toLowerCase()
              .replace(/\s+/g, " ")
              .trim();
            if (errorMsg.includes("no se encontraron contratos para los parametros proporcionados")) {
              errorMessage = "No hay contratos para este Régimen en Backnet";
            }
          }

          Notify.create({
            type: "negative",
            message: errorMessage,
          });
        }
      };

      this.loading = true;
      this.loadingPerCent = 0;
      this.contracts = [];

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

      const backnetAccosArray = Array.from(backnetAccos.values()).map(item => ({
        origin: item.origin,
        buildingId: item.buildingId,
        codes: item.codes.join(","),
      }));

      const as400AccosArray = Array.from(as400Accos.values()).map(item => ({
        origin: item.origin,
        buildingId: item.buildingId,
        codes: item.codes.join(","),
      }));

      try {
        const totalIterations = periods.length * (backnetAccosArray.length + as400AccosArray.length);
        let completedIterations = 0;

        for (const period of periods) {
          const { from, to } = period.dates;

          for (const accommodation of backnetAccosArray) {
            const { origin, buildingId, codes } = accommodation;
            await fetchContracts(origin, buildingId, codes, from, to);
            completedIterations++;
            this.loadingPerCent = ((completedIterations / totalIterations) * 100).toFixed(0);
          }

          for (const accommodation of as400AccosArray) {
            const { origin, buildingId, codes } = accommodation;
            await fetchContracts(origin, buildingId, codes, from, to);
            completedIterations++;
            this.loadingPerCent = ((completedIterations / totalIterations) * 100).toFixed(0);
          }
        }

        if (this.contracts.length === 0) {
          Notify.create({
            type: "negative",
            message: "No se encontraron datos de contratos para la búsqueda realizada",
          });
        }
      } catch (error) {
        console.error("General error loading contracts:", error.message);
        Notify.create({
          type: "negative",
          message: error?.message || "Error loading contracts 0-874-752",
        });
      } finally {
        const processData = (data) => {
          if (!Array.isArray(data) || data.length === 0) {
            console.log("No data to process or data is not an array:", data);
            return [];
          }
          const groupedContracts = new Map();
          data.forEach(item => {
            const key = `${item.id_contract || 'unknown'}-${item.origin || 'unknown'}`;
            if (!groupedContracts.has(key)) {
              groupedContracts.set(key, {
                ...item,
                regimenes: item.regime_code ? [item.regime_code] : [],
                regime_details: item.regime_code ? [{
                  regime_code: item.regime_code,
                  regime_name: item.regime_name || '',
                  regime_code_stps: item.origin === 'as400' ? null : (item.regime_code_stps ?? null)
                }] : [],
                compositeKey: `${item.id_contract || 'unknown'}-${item.origin || 'unknown'}-${item.id_accommodation || 'unknown'}-${item.start_contract_data || 'unknown'}`
              });
            } else {
              if (item.regime_code) {
                const contract = groupedContracts.get(key);
                if (!contract.regimenes.includes(item.regime_code)) {
                  contract.regimenes.push(item.regime_code);
                  contract.regime_details.push({
                    regime_code: item.regime_code,
                    regime_name: item.regime_name || '',
                    regime_code_stps: item.origin === 'as400' ? null : (item.regime_code_stps ?? null)
                  });
                }
              }
            }
          });
          const processedContracts = Array.from(groupedContracts.values());
          console.log("Processed contracts with regimenes and details:", processedContracts);
          return processedContracts;
        };
        this.contracts = processData(this.contracts);
        this.loading = false;
      }
    },

    updateSelectedRegimes(contractKey, selectedRegimeCodes) {
      const contract = this.selectedContracts.find(c => `${c.id_contract}-${c.origin}` === contractKey);
      if (contract) {
        contract.selected_regime_codes = selectedRegimeCodes;
        if (selectedRegimeCodes.length === 0) {
          this.selectedContracts = this.selectedContracts.filter(c => `${c.id_contract}-${c.origin}` !== contractKey);
        }
      }
    },

    clearRegimesForContract(id_contract, origin) {
      const contractKey = `${id_contract}-${origin}`;
      this.selectedContracts = this.selectedContracts.filter(c => `${c.id_contract}-${c.origin}` !== contractKey);
      this.expandedGroups.delete(contractKey);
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
  },
  persist: true,
});