import { defineStore } from 'pinia';

const useStepperStore = defineStore('stepper', {
  state: () => ({
    step: 1,
    actionColor: '#dc002e', // Añadimos el color inicial (rojo por defecto)
  }),

  actions: {
    current_step() {
      return this.step - 1;
    },

    stepIncrement() {
      this.step++;
    },

    stepDecrement() {
      if (this.step > 0) {
        this.step--;
      }
    },

    setActionColor(color) {
      this.actionColor = color; // Método para actualizar el color de la acción
    },
  },
  persist: true,
});

export default useStepperStore;