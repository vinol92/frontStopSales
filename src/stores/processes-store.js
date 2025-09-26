import { defineStore } from "pinia";
import ProcessesService from "src/services/ProcessesService";
import { useFeesStore } from "src/stores/fees-store";
import { useAgencyStore } from "src/stores/agency-store";
import { Notify } from "quasar";

export const useProcessesStore = defineStore("processes", {
  state: () => ({
    loading: false,
    processes: [],
    selectedProcesses: [],
  }),

  actions: {
    async loadProcesses() {
      this.loading = true;
      try {
        if (this.processes.length == 0) {
          this.processes = [
            {
              id: "1",
              process_name: "Backnet",
              last_activation: null,
              api_name: "processBacknet",
              description: "",
              created_at: null,
              updated_at: null,
            },
            {
              id: "2",
              process_name: "AS400",
              last_activation: null,
              api_name: "processAS400",
              description: "",
              created_at: null,
              updated_at: null,
            },
            {
              id: "3",
              process_name: "Schauinsland",
              last_activation: null,
              api_name: "ProcessSLR",
              description: "",
              created_at: null,
              updated_at: null,
            },
            {
              id: "4",
              process_name: "Enviar emails",
              last_activation: null,
              api_name: "ProcessSendEMailTO",
              description: "",
              created_at: null,
              updated_at: null,
            },
          ];
        }
        await this.checkSchauinslandAgencies();
      } catch (error) {
        Notify.create({
          message: error || "Error Al Cargar Procesos 7-424-674",
        });
      } finally {
        this.loading = false;
      }
    },

    async checkSchauinslandAgencies() {
      const storeFees = useFeesStore();
      const storeAgencies = useAgencyStore();
      const schauinslandAgencyIds = {
        as400: ["2202"],
        backnet: ["1716", "3678", "4579", "4580"],
      };

      const hasSchauinslandInFees = storeFees.selectedFees.some(
        (fee) =>
          (fee.origin === "as400" &&
            schauinslandAgencyIds.as400.includes(fee.agency_id)) ||
          (fee.origin === "backnet" &&
            schauinslandAgencyIds.backnet.includes(fee.agency_id))
      );

      const hasSchauinslandInAgencies = storeAgencies.selectedAgencies.some(
        (agency) =>
          (agency.building_origin === "as400" &&
            schauinslandAgencyIds.as400.includes(agency.agency_id)) ||
          (agency.building_origin === "backnet" &&
            schauinslandAgencyIds.backnet.includes(agency.agency_id))
      );

      const hasSchauinsland = hasSchauinslandInFees && hasSchauinslandInAgencies;

      if (hasSchauinsland) {
        const currentProcessIds = this.selectedProcesses.map((p) => p.id);
        if (!currentProcessIds.includes("3")) {
          const schauinslandProcess = this.processes.find((p) => p.id === "3");
          if (schauinslandProcess) {
            this.selectedProcesses.push(schauinslandProcess);
            console.log(
              "Schauinsland añadido a selectedProcesses:",
              this.selectedProcesses
            );
          }
        }
      } else {
        this.selectedProcesses = this.selectedProcesses.filter(
          (p) => p.id !== "3"
        );
        console.log(
          "Schauinsland eliminado de selectedProcesses:",
          this.selectedProcesses
        );
      }
    },

    addSelectedProcesses(processIds) {
      this.selectedProcesses = [];
      this.selectedProcesses = this.processes.filter((process) =>
        processIds.includes(process.id)
      );
      Notify.create({
        message: `Procesos seleccionados: ${this.selectedProcesses.length}`,
      });
    },

    test() {
      // console.info('test');
    },
  },
  persist: true,
});
////