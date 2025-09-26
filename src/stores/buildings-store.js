import { defineStore } from "pinia";
import BuildingService from "src/services/BuildingService";
import GroupService from "src/services/GroupService"; // Importamos GroupService
import { Dialog } from "quasar";

const useBuildingsStore = defineStore("buildings", {
  state: () => ({
    loading: false,
    buildings: [],
    selectedBuilding: undefined,
    importantComment: null, 
  }),

  actions: {
    async loadBuildings(office) {
      this.loading = true;
      try {
        if (this.buildings.length == 0) {
          const response = await BuildingService.getAllBuildings(office);
          this.buildings = response.data;
          Dialog.create({
            title: `Carga Finalizada`,
            message: `Edificios cargados: ${response.data.length}`,
          });
        }
      } catch (error) {
        Dialog.create({
          message: error || "Error Al Cargar Edificios 0-874-752",
        });
      } finally {
        this.loading = false;
      }
    },

    async loadImportantComment(buildingId, origin) {
      this.importantComment = null; // Reseteamos primero
      try {
        const response = await GroupService.getBuildingComments(buildingId, origin);
        if (response.data.data?.important) {
          this.importantComment = response.data.data.comments; // Guardamos solo si es importante
        }
      } catch (error) {
        console.error("Error cargando comentario importante:", error.message);
        this.importantComment = null; // En caso de error, no mostramos nada
      }
    },

    resetSelectedBuilding() {
      this.selectedBuilding = undefined;
      this.importantComment = null; // Limpiamos el comentario también
    },
  },

  persist: true,
});

export default useBuildingsStore;