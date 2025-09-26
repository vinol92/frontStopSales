import { defineStore } from "pinia";
import { Notify } from "quasar";
import AccoService from "src/services/AccoService";

export const useAccosStore = defineStore("accos", {
  state: () => ({
    loading: false,
    selectedAccos: [],
    accos: [],
    accosName: [],
    commentsByAcco: {},
    dirtyComments: [],
    batchAllocations: [],
    applyToAllByOrigin: false, 
  }),

  actions: {
    // Acción para actualizar applyToAllByOrigin
    setApplyToAllByOrigin(value) {
      this.applyToAllByOrigin = value;
    },

    updateBatchAllocation(accommodationId, code, origin, allocationValue) {
      const index = this.batchAllocations.findIndex(
        (alloc) => alloc.accommodationId === accommodationId && alloc.origin === origin
      );
      if (index !== -1) {
        this.batchAllocations[index].allocationValue = allocationValue;
      } else {
        this.batchAllocations.push({
          accommodationId,
          code,
          origin,
          allocationValue,
        });
      }
    },

    removeBatchAllocation(accommodationId, origin) {
      this.batchAllocations = this.batchAllocations.filter(
        (alloc) => !(alloc.accommodationId === accommodationId && alloc.origin === origin)
      );
    },

    clearBatchAllocations() {
      this.batchAllocations = [];
    },

    markCommentAsDirty(key) {
      if (!this.dirtyComments.includes(key)) {
        this.dirtyComments.push(key);
      }
    },

    clearDirtyComments() {
      this.dirtyComments = [];
    },

    async loadAccos(groups, periods = []) {
      this.loading = true;
      try {
        let foundAccos = false;
        let foundBacknetAccos = false;
        let foundAs400Accos = false;

        this.accos = [];
        this.commentsByAcco = {};
        this.dirtyComments = [];
        this.batchAllocations = [];

        for (const group of groups) {
          const groupAccos = { id_building: group.id_building, origin: group.origen, accos: [] };

          for (const p of periods) {
            let response = null;
            try {
              if (group.origen === "backnet") {
                response = await AccoService.getAccosBacknet(
                  group.origen,
                  group.id_building,
                  p.dates.from.replace(/\//g, "-"),
                  p.dates.to.replace(/\//g, "-")
                );
              } else if (group.origen === "as400") {
                response = await AccoService.getAccosAs(
                  group.origen,
                  group.id_building,
                  p.dates.from.replace(/\//g, "-"),
                  p.dates.to.replace(/\//g, "-")
                );
              }

              if (response?.data && response.data.length > 0) {
                foundAccos = true;
                if (group.origen === "backnet") foundBacknetAccos = true;
                if (group.origen === "as400") foundAs400Accos = true;
                this._processAccoResponse(response, group.id_building, group.origen, p, groupAccos);
              }
            } catch (error) {
              console.error("Error en la petición de acomodaciones:", error);
            }
          }

          if (groupAccos.accos.length > 0) {
            this.accos.push(groupAccos);
          }
        }

        await this.loadComments();

        if (!foundAccos) {
          Notify.create({
            type: "warning",
            message: "No se encontraron acomodaciones para estas fechas.",
          });
        } else {
          if (!foundBacknetAccos) {
            Notify.create({
              type: "warning",
              message: "No se encontraron acomodaciones para el grupo de origen Backnet.",
            });
          }
          if (!foundAs400Accos) {
            Notify.create({
              type: "warning",
              message: "No se encontraron acomodaciones para el grupo de origen AS400.",
            });
          }
        }
      } catch (e) {
        console.error("Error al cargar acomodaciones:", e);
        Notify.create({
          type: "negative",
          message: `Error inesperado: ${e.message}`,
        });
      } finally {
        this.loading = false;
      }
    },

    _processAccoResponse(response, id_building, origin, period, groupAccos) {
  if (response && response.data) {
    const modifiedAccos = response.data.map(item => ({
      ...item,
      id_building: item.id_building || id_building,
      name: item.name || "Sin nombre",
      code: item.code,
      description: item.description || "",
      start_contract_data: period.dates.from.replace(/\//g, "-"),
      finish_contract_data: period.dates.to.replace(/\//g, "-"),
      origin: origin
    }));

    groupAccos.accos.push(...modifiedAccos);

    modifiedAccos.forEach(x => {
      if (!this.accosName.includes(x.name)) {
        this.accosName.push(x.name);
      }
    });
  }
    },

    async loadComments() {
      this.commentsByAcco = {};
      for (const group of this.accos) {
        for (const acco of group.accos) {
          const key = `${group.id_building}-${group.origin}-${acco.id || acco.code}-${acco.code}`;
          try {
            const response = await AccoService.getAccommodationComments(
              group.id_building,
              group.origin,
              acco.id || acco.code,
              acco.code
            );
            this.commentsByAcco[key] = response.data.data?.accommodation_comment || "";
          } catch (error) {
            this.commentsByAcco[key] = "";
            console.error(`Error cargando comentario para ${key}:`, error.message);
          }
        }
      }
    },

    async saveComments() {
      for (const key of this.dirtyComments) {
        const [id_building, origin, id, code] = key.split('-');
        const newComment = this.commentsByAcco[key] || '';

        try {
          const existingResponse = await AccoService.getAccommodationComments(
            id_building,
            origin,
            id,
            code
          );
          const existingComment = existingResponse.data.data?.accommodation_comment || "";

          if (newComment !== existingComment) {
            const response = await AccoService.saveAccommodationComment(
              id_building,
              origin,
              id,
              code,
              newComment
            );
            if (response.data.success) {
              Notify.create({
                type: "positive",
                message: newComment === ''
                  ? `Comentario eliminado para ${code}`
                  : `Comentario guardado para ${code}`,
              });
            }
          }
        } catch (error) {
          const errorMessage = error.response?.data?.error || "Servicio no disponible";
          Notify.create({
            type: "negative",
            message: `Error al guardar comentario para ${code}: ${errorMessage}`,
          });
        }
      }
      this.clearDirtyComments();
    },

    addSelectedAcco(acco) {
      this.selectedAccos.push({ ...acco });
    },

    async test() {
      this.loading = true;
      try {
        const timeout = Math.floor(Math.random() * (5000 - 1000 + 1)) + 1000;
        await new Promise((resolve) => setTimeout(resolve, timeout));
      } catch (e) {
        Notify.create({ message: `Error: ${e}` });
      } finally {
        this.loading = false;
      }
    },

    async resetSelectedAccommodations() {
      this.accos = [];
      this.accosName = [];
      this.selectedAccos = [];
      this.dirtyComments = [];
      this.batchAllocations = [];
      this.applyToAllByOrigin = false;
    },
  },

  persist: {
    beforeRestore(ctx) {
      ctx.store.$state.dirtyComments = Array.isArray(ctx.store.$state.dirtyComments) ? ctx.store.$state.dirtyComments : [];
      ctx.store.$state.batchAllocations = Array.isArray(ctx.store.$state.batchAllocations) ? ctx.store.$state.batchAllocations : [];
      ctx.store.$state.applyToAllByOrigin = typeof ctx.store.$state.applyToAllByOrigin === 'boolean' ? ctx.store.$state.applyToAllByOrigin : false;
    },
    beforeSave(ctx) {
      ctx.store.$state.dirtyComments = Array.isArray(ctx.store.$state.dirtyComments) ? ctx.store.$state.dirtyComments : [];
      ctx.store.$state.batchAllocations = Array.isArray(ctx.store.$state.batchAllocations) ? ctx.store.$state.batchAllocations : [];
      ctx.store.$state.applyToAllByOrigin = typeof ctx.store.$state.applyToAllByOrigin === 'boolean' ? ctx.store.$state.applyToAllByOrigin : false;
    }
  }
});