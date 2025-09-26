import { defineStore } from "pinia";
import { Notify } from "quasar";
import GroupService from "src/services/GroupService";
import GuaranteeService from "src/services/GuaranteeService";
import useBuildingInfoStore from "src/stores/building-info-store";

const useGroupsStore = defineStore("groups", {
  state: () => ({
    loading: false,
    groups: [],
    selectedGroups: [],
    unicId: {},
    commentsByGroup: {},
    importantByGroup: {},
    hasGuaranteesByGroup: {},
    existingComments: {}, // Nuevo: cache de comentarios existentes
    existingImportant: {}, // Nuevo: cache de importancia existente
  }),

  actions: {
    async loadGroups(system, id) {
      if (this.groups.length > 0) {
        return;
      }
    
      this.loading = true;
      try {
        let response;
        if (system) {
          response = await GroupService.getNewGroups(system, id);
        } else {
          throw new Error("Sistema no reconocido");
        }
    
        const { data } = response;
        this.groups = data.map(group => {
          const mappedGroup = {
            id_building: String(group.id_building || group.id_edificio || id),
            origin: group.origin || group.origen || system,
            origen: group.origen || group.origin || system,
            hunicId: group.HUNICID,
            verified: group.verificado,
            active: group.activo,
          };
          return mappedGroup;
        });
    
        this.unicId = {};
        if (data.length > 0) {
          this.unicId = { id: data[0].HUNICID || id, origin: "datastudio" };
        }
    
        await this.loadComments();
        await this.loadGuarantees();
        Notify.create({ message: `Grupos cargados: ${this.groups.length}` });
      } catch (error) {
        Notify.create({
          type: "negative",
          message: error.message || "Error al cargar los grupos.",
        });
      } finally {
        this.loading = false;
      }
    },

    async loadComments() {
      this.commentsByGroup = {};
      this.importantByGroup = {};
      this.existingComments = {};
      this.existingImportant = {};
      const commentPromises = this.groups.map(async (group) => {
        const key = `${group.id_building}-${group.origin}`;
        try {
          const response = await GroupService.getBuildingComments(group.id_building, group.origin);
          this.existingComments[key] = response.data.data?.comments || "";
          this.existingImportant[key] = Boolean(response.data.data?.important);
          this.commentsByGroup[key] = this.existingComments[key];
          this.importantByGroup[key] = this.existingImportant[key];
        } catch (error) {
          this.existingComments[key] = "";
          this.existingImportant[key] = false;
          this.commentsByGroup[key] = "";
          this.importantByGroup[key] = false;
          console.error(`Error cargando comentario para ${key}:`, error.message);
        }
      });
      await Promise.all(commentPromises);
    },

    async loadGuarantees() {
      this.hasGuaranteesByGroup = {};
      for (const group of this.groups) {
        const key = `${group.id_building}-${group.origin}`;
        try {
          const response = await GuaranteeService.getGuaranteesByOriginAndBuilding(group.origin, group.id_building);
          console.log(`Respuesta de garantías para ${key}:`, response.data);
          if (response.data.message) {
            console.error(`Error en garantías para ${key}:`, response.data.error);
            this.hasGuaranteesByGroup[key] = false;
          } else {
            const hasGuarantees = Array.isArray(response.data) ? response.data.length > 0 : 
                                 (response.data.hay_garantias === true || (response.data.datos && response.data.datos.length > 0));
            this.hasGuaranteesByGroup[key] = hasGuarantees;
            console.log(`hasGuaranteesByGroup[${key}] = ${hasGuarantees}`);
          }
        } catch (error) {
          let noGuarantees = false;
          try {
            const errorMessage = error.response?.data?.message || '';
            const parsedError = JSON.parse(errorMessage.match(/{.*}/)?.[0] || '{}');
            noGuarantees = parsedError.hay_garantias === false;
          } catch (parseError) {}
          
          this.hasGuaranteesByGroup[key] = false;
          if (noGuarantees) {
            console.log(`No hay garantías para este edificio: ${key}`);
          } else {
            console.error(`Error cargando garantías para ${key}:`, error.response?.data?.error || error.message);
          }
        }
      }
      console.log('Estado final de hasGuaranteesByGroup:', this.hasGuaranteesByGroup);
    },

    async saveComments() {
      const buildingInfoStore = useBuildingInfoStore();
      const savePromises = [];

      for (const group of this.groups) {
        const key = `${group.id_building}-${group.origin}`;
        const newComment = this.commentsByGroup[key] || "";
        const newImportant = Boolean(this.importantByGroup[key]);
        const existingComment = this.existingComments[key] || "";
        const existingImportant = Boolean(this.existingImportant[key]);

        if (newComment !== existingComment || newImportant !== existingImportant) {
          savePromises.push(
            GroupService.saveBuildingComment(
              group.id_building,
              group.origin,
              newComment,
              newImportant
            ).then((response) => {
              if (response.data.success) {
                this.existingComments[key] = newComment;
                this.existingImportant[key] = newImportant;
                Notify.create({
                  type: "positive",
                  message: `Comentario guardado para ${key}`,
                });
              }
            }).catch((error) => {
              Notify.create({
                type: "negative",
                message: `Error al guardar comentario para ${key}: ${error.message}`,
              });
            })
          );
        }
      }

      await Promise.all(savePromises);
      await buildingInfoStore.loadImportantComments(this.selectedGroups);
    },

    resetSelectedGroups() {
      this.selectedGroups = [];
      this.unicId = {};
      this.groups = [];
      this.commentsByGroup = {};
      this.importantByGroup = {};
      this.hasGuaranteesByGroup = {};
      this.existingComments = {};
      this.existingImportant = {};
    },
  },

  persist: true,
});

export default useGroupsStore;