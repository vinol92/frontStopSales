<!-- <script setup>
import { onMounted } from "vue";
import useActionsStore from "stores/actions-store.js";

const store = useActionsStore();

onMounted(() => {
  store.fetchActions(); 
});
</script>
<template>
  <div v-if="store.actions.length > 0">
    <p>Selecciona una acción:</p>

    <q-option-group
      :options="store.actions"
      type="radio"
      v-model="store.selectedActions.value"
      @update:model-value="store.setSelectedAction"
    />


  </div>

  <div v-else>
    <p>No hay acciones disponibles.</p>
  </div>
</template> -->
<script setup>
// Vacío, pero presente para evitar el error
</script>

<template>
  <div>
    <!-- Este componente ya no se usa, la lógica está en StopSalesBuildingsComponent -->
  </div>
</template>