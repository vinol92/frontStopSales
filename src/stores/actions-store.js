import { defineStore } from "pinia";
import actionService from "src/services/actionService";

const useActionsStore = defineStore("actions", {
  state: () => ({
    loading: false,
    actions: [],
    selectedActions: { value: null, label: null, regCode: null, hint: null }, // Añadido hint
  }),

  actions: {
    async fetchActions() {
      this.loading = true;
      try {
        const response = await actionService.getActions();
        console.log("Datos recibidos:", response.data);

        if (response.data && Array.isArray(response.data)) {
          this.actions = response.data.map(action => ({
            label: action.name,
            value: action.id,
            deactivated: action.deactivated,
            hint: action.hint || null, // Usar hint de la API o null
          }));

          if (this.actions.length > 0) {
            const firstActiveAction = this.actions.find(action => action.deactivated === 0) || this.actions[0];
            this.selectedActions.value = firstActiveAction.value;
            this.selectedActions.label = firstActiveAction.label;
            this.selectedActions.regCode = null;
            this.selectedActions.hint = firstActiveAction.hint; // Añadido hint
          }
        } else {
          console.error("La API no devolvió un array:", response.data);
        }
      } catch (error) {
        console.error("Error cargando las acciones:", error);
      } finally {
        this.loading = false;
      }
    },

    setSelectedAction(value, regCode = null) {
      this.selectedActions.value = value;
      this.selectedActions.regCode = regCode;
      const selectedAction = this.actions.find(action => action.value === value);
      if (selectedAction) {
        this.selectedActions.label = selectedAction.label;
        this.selectedActions.hint = selectedAction.hint; // Añadido hint
      } else {
        this.selectedActions.label = null;
        this.selectedActions.hint = null;
      }
    },
  },

  persist: false,
});

export default useActionsStore;