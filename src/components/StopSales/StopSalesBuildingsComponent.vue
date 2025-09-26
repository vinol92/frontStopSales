<script setup>
import { ref, onMounted, watch, nextTick, computed } from 'vue';
import useBuildingsStore from 'src/stores/buildings-store';
import useActionsStore from 'src/stores/actions-store';
import useStepperStore from 'src/stores/stepper-store';
import useGlobalStore from 'src/stores/global-store';
import DOMPurify from 'dompurify';

const regimeCodeMap = {
  'Cierre Solo alojamiento': 'SA',
  'Cierre Alojamiento y desayuno': 'AD',
  'Cierre Media pensión': 'MP',
  'Cierre Pensión completa': 'PC',
  'Cierre Todo incluido': 'TI',
  'Apertura Solo alojamiento': 'SA',
  'Apertura Alojamiento y desayuno': 'AD',
  'Apertura Media pensión': 'MP',
  'Apertura Pensión completa': 'PC',
  'Apertura Todo incluido': 'TI'
};

const buildingsStore = useBuildingsStore();
const actionsStore = useActionsStore();
const storeGlobal = useGlobalStore();
const storeStep = useStepperStore();

const options = ref([]);
const btnContinue = ref();
const spanContinue = ref(false);
const selectedMainAction = ref(null);
const selectedRegimeAction = ref(null);
const selectedOpeningRegimeAction = ref(null);
const selectedSelectiveAction = ref(null);

const sanitizedComment = computed(() => {
  try {
    return buildingsStore.importantComment
      ? DOMPurify.sanitize(buildingsStore.importantComment)
      : '';
  } catch (error) {
    console.error('Error sanitizing comment:', error);
    return buildingsStore.importantComment || '';
  }
});

const selectiveActionNames = [
  'Cierre anticipado',
  'Paro interno',
  'Cierre por ocupación',
  'Apertura por ocupación'
];

const mainActions = computed(() => {
  // CAMBIO: Añadido 'Release' y 'Estancia minima' al filtro
  return [
    ...actionsStore.actions
      .filter(action => action.deactivated === 0 && ['Cierre', 'Apertura', 'Release', 'Estancia minima'].includes(action.label))
      .map(action => ({ label: action.label, value: action.value, isRegime: false, isOpeningRegime: false, isSelective: false })),
    { label: 'Cierre de régimen', value: 'regime', isRegime: true, isOpeningRegime: false, isSelective: false },
    { label: 'Apertura de régimen', value: 'apertura-regime', isRegime: false, isOpeningRegime: true, isSelective: false },
    { label: 'Cierre selectivo', value: 'selective', isRegime: false, isOpeningRegime: false, isSelective: true }
  ];
});

const regimeActions = computed(() => {
  return actionsStore.actions
    .filter(action => action.deactivated === 0 && action.label.startsWith('Cierre ') && regimeCodeMap[action.label]);
});

const openingRegimeActions = computed(() => {
  return actionsStore.actions
    .filter(action => action.deactivated === 0 && action.label.startsWith('Apertura ') && regimeCodeMap[action.label]);
});

const selectiveClosureActions = computed(() => {
  return actionsStore.actions
    .filter(action => action.deactivated === 0 && selectiveActionNames.includes(action.label));
});

const handleMainActionSelection = (value) => {
  selectedMainAction.value = value;
  if (value === 'regime') {
    selectedRegimeAction.value = regimeActions.value[0] || null;
    selectedOpeningRegimeAction.value = null;
    selectedSelectiveAction.value = null;
    if (selectedRegimeAction.value) {
      actionsStore.setSelectedAction(selectedRegimeAction.value.value, regimeCodeMap[selectedRegimeAction.value.label]);
    } else {
      actionsStore.setSelectedAction(null, null);
    }
  } else if (value === 'apertura-regime') {
    selectedOpeningRegimeAction.value = openingRegimeActions.value[0] || null;
    selectedRegimeAction.value = null;
    selectedSelectiveAction.value = null;
    if (selectedOpeningRegimeAction.value) {
      actionsStore.setSelectedAction(selectedOpeningRegimeAction.value.value, regimeCodeMap[selectedOpeningRegimeAction.value.label]);
    } else {
      actionsStore.setSelectedAction(null, null);
    }
  } else if (value === 'selective') {
    selectedSelectiveAction.value = selectiveClosureActions.value[0] || null;
    selectedRegimeAction.value = null;
    selectedOpeningRegimeAction.value = null;
    if (selectedSelectiveAction.value) {
      actionsStore.setSelectedAction(selectedSelectiveAction.value.value, null);
    } else {
      actionsStore.setSelectedAction(null, null);
    }
  } else {
    // CAMBIO: Para Release y Estancia minima, funciona igual que Cierre/Apertura
    actionsStore.setSelectedAction(value, null);
    selectedRegimeAction.value = null;
    selectedOpeningRegimeAction.value = null;
    selectedSelectiveAction.value = null;
  }
};

watch(selectedRegimeAction, (newValue) => {
  if (newValue && selectedMainAction.value === 'regime') {
    actionsStore.setSelectedAction(newValue.value, regimeCodeMap[newValue.label]);
  } else if (!newValue && selectedMainAction.value === 'regime') {
    actionsStore.setSelectedAction(null, null);
  }
});

watch(selectedOpeningRegimeAction, (newValue) => {
  if (newValue && selectedMainAction.value === 'apertura-regime') {
    actionsStore.setSelectedAction(newValue.value, regimeCodeMap[newValue.label]);
  } else if (!newValue && selectedMainAction.value === 'apertura-regime') {
    actionsStore.setSelectedAction(null, null);
  }
});

watch(selectedSelectiveAction, (newValue) => {
  if (newValue && selectedMainAction.value === 'selective') {
    actionsStore.setSelectedAction(newValue.value, null);
  } else if (!newValue && selectedMainAction.value === 'selective') {
    actionsStore.setSelectedAction(null, null);
  }
});

const filterFn = (val, update) => {
  update(() => {
    const needle = val.toLowerCase();
    const isNumeric = !isNaN(val) && val.trim() !== '';
    options.value = buildingsStore.buildings.filter((building) => {
      if (isNumeric) {
        return building.id_building.toString().includes(val);
      } else {
        return building.name.toLowerCase().includes(needle);
      }
    });
  });
};

const loadFromZero = async () => {
  buildingsStore.selectedBuilding = undefined;
  buildingsStore.buildings = [];
  await buildingsStore.loadBuildings(storeGlobal.globalUser.user_office);
};

const updatePrimaryColor = () => {
  const selectedLabel = actionsStore.selectedActions.label?.toLowerCase() || '';
  let newColor;
  if (selectedLabel.includes('apertura')) {
    newColor = '#239b56';
  } else if (selectedLabel === 'cierre') {
    newColor = '#dc002e';
  } else {
    newColor = '#e67e22';
  }
  document.documentElement.style.setProperty('--q-primary', newColor);
  storeStep.setActionColor(newColor);
};

const syncSelectedMainAction = () => {
  const selectedValue = actionsStore.selectedActions.value;
  const selectedLabel = actionsStore.selectedActions.label;

  if (!selectedValue || !selectedLabel) return;

  // Verificar si es una acción principal directa (Cierre, Apertura, Release, Estancia minima)
  const mainAction = mainActions.value.find(action => action.value === selectedValue && !action.isRegime && !action.isOpeningRegime && !action.isSelective);
  if (mainAction) {
    selectedMainAction.value = selectedValue;
    return;
  }

  // Verificar si es un cierre de régimen
  if (selectedLabel.startsWith('Cierre ') && regimeCodeMap[selectedLabel]) {
    selectedMainAction.value = 'regime';
    selectedRegimeAction.value = regimeActions.value.find(action => action.value === selectedValue) || null;
    return;
  }

  // Verificar si es una apertura de régimen
  if (selectedLabel.startsWith('Apertura ') && regimeCodeMap[selectedLabel]) {
    selectedMainAction.value = 'apertura-regime';
    selectedOpeningRegimeAction.value = openingRegimeActions.value.find(action => action.value === selectedValue) || null;
    return;
  }

  // Verificar si es un cierre selectivo
  if (selectiveActionNames.includes(selectedLabel)) {
    selectedMainAction.value = 'selective';
    selectedSelectiveAction.value = selectiveClosureActions.value.find(action => action.value === selectedValue) || null;
    return;
  }
};

onMounted(async () => {
  await Promise.all([
    buildingsStore.loadBuildings(storeGlobal.globalUser.user_office),
    actionsStore.fetchActions(),
  ]);
  options.value = buildingsStore.buildings;
  syncSelectedMainAction(); // Sincronizar la selección visual inicial basada en el store
  updatePrimaryColor();
});

watch(() => actionsStore.selectedActions.value, () => {
  syncSelectedMainAction(); // Sincronizar si cambia en el store (por si hay cambios externos)
  updatePrimaryColor();
});

watch(() => buildingsStore.selectedBuilding, async (newBuilding) => {
  if (newBuilding) {
    await buildingsStore.loadImportantComment(newBuilding.id_building, newBuilding.origin);
  } else {
    buildingsStore.importantComment = null;
  }
  await nextTick(() => {
    if (buildingsStore.selectedBuilding && actionsStore.selectedActions.value !== null) {
      if (btnContinue.value) {
        btnContinue.value.$el.focus();
        spanContinue.value = true;
        setTimeout(() => {
          spanContinue.value = false;
        }, 2000);
      }
    }
  });
});
</script>

<template>
  <q-card>
    <q-card-section>
      <q-toolbar class="q-px-sm">
        <div>
          Tu oficina: {{ storeGlobal.globalUser.user_office }} <br>
          <q-skeleton v-if="buildingsStore.loading" style="width:150px;" type="text" />
          <span v-else>
            Edificios Cargados: {{ buildingsStore.buildings.length || '0' }}
          </span>
        </div>
        <q-space></q-space>
        <q-btn :disable="buildingsStore.loading || actionsStore.loading" @click="loadFromZero">
          {{ buildingsStore.loading || actionsStore.loading ? 'CARGANDO' : 'VOLVER A CARGAR' }}
        </q-btn>
      </q-toolbar>
    </q-card-section>

    <q-card-section>
      <div v-if="mainActions.length > 0" class="q-mb-lg">
        <p>Selecciona una acción:</p>
        <div class="action-container">
          <q-option-group
            :options="mainActions"
            type="radio"
            v-model="selectedMainAction"
            @update:model-value="handleMainActionSelection"
            :disable="actionsStore.loading"
            inline
            color="primary"
            class="action-options"
          />
          <q-select
            v-if="selectedMainAction === 'regime'"
            v-model="selectedRegimeAction"
            :options="regimeActions"
            option-label="label"
            option-value="value"
            filled
            label="Selecciona un régimen"
            class="action-select"
            :disable="actionsStore.loading"
          />
          <q-select
            v-if="selectedMainAction === 'apertura-regime'"
            v-model="selectedOpeningRegimeAction"
            :options="openingRegimeActions"
            option-label="label"
            option-value="value"
            filled
            label="Selecciona un régimen"
            class="action-select"
            :disable="actionsStore.loading"
          />
          <q-select
            v-if="selectedMainAction === 'selective'"
            v-model="selectedSelectiveAction"
            :options="selectiveClosureActions"
            option-label="label"
            option-value="value"
            filled
            label="Selecciona un cierre selectivo"
            class="action-select"
            :disable="actionsStore.loading"
          />
        </div>
      </div>
      <div v-else-if="actionsStore.loading" class="q-mb-lg">
        <q-skeleton type="text" />
      </div>
      <div v-else class="q-mb-lg">
        <p>No hay acciones disponibles.</p>
      </div>

      <q-select
        :placeholder="buildingsStore.buildings.length < 1 ? '' : 'Seleccione...'"
        filled
        v-model="buildingsStore.selectedBuilding"
        use-input
        option-value="id_building"
        :option-label="(option) => `${option.id_building} - ${option.name} (${option.origin?.toUpperCase()})`"
        hide-selected
        fill-input
        :disable="buildingsStore.loading"
        clearable
        input-debounce="100"
        @filter="filterFn"
        :options="options"
        :loading="buildingsStore.loading"
      >
        <template v-slot:no-option>
          <q-item>
            <q-item-section class="text-grey">No hay resultados</q-item-section>
          </q-item>
        </template>
      </q-select>

      <div v-if="buildingsStore.importantComment" class="q-mt-md">
        <q-card flat bordered class="bg-warning">
          <q-card-section>
            <div class="text-subtitle2">Comentario Importante:</div>
            <div v-html="sanitizedComment"></div>
          </q-card-section>
        </q-card>
      </div>

      <q-stepper-navigation class="q-mt-md">
        <q-btn
          v-if="!buildingsStore.selectedBuilding || actionsStore.selectedActions.value === null"
          color="primary"
          disabled
          :label="`SELECCIONE ${!buildingsStore.selectedBuilding ? 'EDIFICIO' : selectedMainAction === 'regime' ? 'RÉGIMEN' : selectedMainAction === 'apertura-regime' ? 'RÉGIMEN DE APERTURA' : selectedMainAction === 'selective' ? 'CIERRE SELECTIVO' : 'ACCIÓN'}`"
        />
        <q-btn
          ref="btnContinue"
          v-else
          @click="storeStep.stepIncrement()"
          color="primary"
          :label="`Continuar con ${buildingsStore.selectedBuilding?.name}`"
        />
        <transition name="fade">
          <span v-if="spanContinue" class="q-mx-lg">(Pulsa Enter Para Continuar)</span>
        </transition>
      </q-stepper-navigation>
    </q-card-section>
  </q-card>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.5s ease;
}

.fade-enter,
.fade-leave-to {
  opacity: 0;
}

.action-container {
  display: flex;
  align-items: center;
  gap: 16px;
}

.action-options {
  flex-shrink: 0;
}

.action-select {
  width: 250px;
}
</style>