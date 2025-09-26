// src/stores/buildinginfo-store.js
import { defineStore } from "pinia";
import GroupService from "src/services/GroupService";

const useBuildingInfoStore = defineStore("buildingInfo", {
  state: () => ({
    importantComments: [], // Lista de comentarios importantes [{ buildingId, origin, comment }]
  }),

  actions: {
    async loadImportantComments(selectedGroups) {
      this.importantComments = []; // Reseteamos la lista
      if (!selectedGroups || selectedGroups.length === 0) return;

      // Cargar comentarios para cada grupo seleccionado
      for (const group of selectedGroups) {
        const { id_building, origin } = group;
        try {
          const response = await GroupService.getBuildingComments(id_building, origin);
          if (response.data.data?.important) {
            this.importantComments.push({
              buildingId: id_building,
              origin,
              comment: response.data.data.comments,
            });
          }
        } catch (error) {
          console.error(`Error cargando comentario para ${id_building}-${origin}:`, error.message);
        }
      }
    },

    reset() {
      this.importantComments = [];
    },
  },

  persist: true,
});

export default useBuildingInfoStore;