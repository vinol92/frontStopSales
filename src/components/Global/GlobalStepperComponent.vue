<script setup>
import { onMounted } from 'vue';
import useGlobalStore from 'src/stores/global-store';
const storeGlobal = useGlobalStore();
import useBuildingsStore from "src/stores/buildings-store";
const storeBuildings = useBuildingsStore();
import useGroupsStore from "src/stores/groups-store";
const storeGroups = useGroupsStore();
import usePeriodsStore from "src/stores/periods-store";
const storePeriods = usePeriodsStore();
import { useAccosStore } from "src/stores/accos-store";
const storeAccos = useAccosStore();
import { useContractsStore } from "src/stores/contracts-store";
const storeContracts = useContractsStore();
import { useFeesStore } from "src/stores/fees-store";
const storeFees = useFeesStore();
import { useEmailsStore } from "src/stores/emails-store";
const storeEmails = useEmailsStore();
import { useProcessesStore } from "src/stores/processes-store";
const storeProcesses = useProcessesStore();
import useActionsStore from 'src/stores/actions-store';
const storeActions = useActionsStore();
import userStepperStore from 'src/stores/stepper-store.js';
const store = userStepperStore();
import { watch } from 'vue';

// Array de pasos con íconos representativos
const pasos = [
  { name: 'x', icon: 'start' },
  { name: 'hotel', icon: 'hotel' },
  { name: 'grupo', icon: 'group' },
  { name: 'fechas', icon: 'event' },
  { name: 'acomodaciones', icon: 'bed' },
  { name: 'contratos', icon: 'description' },
  { name: 'agencias', icon: 'business' },
  { name: 'procesos', icon: 'settings' },
  { name: 'finalizar', icon: 'check_circle' }
];

// Función para obtener los íconos de los pasos completados
const getIcons = () => {
  return pasos.slice(1, store.step).map(paso => paso.icon);
};

// Eliminar duplicados en Fees por fee_id
const uniqueFees = () => {
  const seen = new Set();
  return storeFees.selectedFees.filter(fee => {
    const duplicate = seen.has(fee.fee_id);
    seen.add(fee.fee_id);
    return !duplicate;
  });
};

// Función para obtener las acomodaciones disponibles por origen
const getAccosByOrigin = (origin) => {
  return storeAccos.accos
    .filter(group => group.origin === origin)
    .flatMap(group => group.accos);
};

// Función para verificar si todas las acomodaciones de un origen están seleccionadas
const areAllAccosSelected = (origin) => {
  const availableAccos = getAccosByOrigin(origin);
  const selectedAccos = storeAccos.selectedAccos.filter(acco => acco.origin === origin);
  return availableAccos.length > 0 && selectedAccos.length === availableAccos.length;
};

// Función para obtener las acomodaciones seleccionadas de un origen
const getSelectedAccosByOrigin = (origin) => {
  return storeAccos.selectedAccos.filter(acco => acco.origin === origin);
};

// Función para resetear stores según el paso al que se retrocede
const resetStoresFromStep = (newStep) => {
  const stepToStore = {
    1: [storeBuildings, storeGroups, storePeriods],
    2: [storeGroups, storePeriods],
    3: [storePeriods],
    4: [],
    5: [],
    6: [],
    7: [],
    8: [],
    9: []
  };

  const storesToReset = stepToStore[newStep] || [];
  storesToReset.forEach(store => {
    if (store === storeGroups) store.resetSelectedGroups();
    else if (store === storeBuildings) store.resetSelectedBuilding();
    else if (store === storePeriods) store.resetSelectedPeriods();
  });
};

// Función para manejar el clic en el rating
const handleStepClick = (step) => {
  if (step < store.step) { // Solo permitir retroceder, no avanzar
    store.step = step; // Actualiza el paso (el watch manejará el reseteo)
  }
};

// Watch para detectar cambios en store.step
watch(() => store.step, (newStep, oldStep) => {
  if (newStep < oldStep) {
    resetStoresFromStep(newStep);
  }
});

// Cargar acciones al montar el componente
onMounted(() => {
  storeActions.fetchActions();
});
</script>

<template>
  <q-page-sticky class="text-green-10" position="bottom-right" :offset="[18, 40]">
    <q-rating
      v-model="store.step"
      size="2em"
      color="white"
      :max="store.step - 1"
      :icon="getIcons()"
      class="circled-icons"
      @click="handleStepClick(store.step)" 
    >
      <template v-slot:tip-1>
        <q-tooltip class="text-body2 q-ma-md dynamic-tooltip">
          <div class="text-h6">EDIFICIO</div>
          <ul>
            <li>{{ storeActions.selectedActions.label || 'No seleccionado' }}</li>
            <li>{{ storeBuildings.selectedBuilding.id_building }} - {{ storeBuildings.selectedBuilding.name }}</li>
          </ul>
        </q-tooltip>
      </template>

      <template v-slot:tip-2>
        <q-tooltip class="text-body2 q-ma-md dynamic-tooltip">
          <div class="text-h6">GRUPOS</div>
          <ul>
            <li v-for="n in storeGroups.selectedGroups" :key="n">
              {{ n.origen }} - {{ n.id_building }}
            </li>
          </ul>
          <div v-if="storeGroups.comments" class="comments">Comentarios: {{ storeGroups.comments }}</div>
        </q-tooltip>
      </template>

      <template v-slot:tip-3>
        <q-tooltip class="text-body2 q-ma-md dynamic-tooltip">
          <div class="text-h6">FECHAS</div>
          <ul>
            <li v-for="(x, index) in storePeriods.selectedPeriods" :key="index">
              Del {{ x.dates.from.split('/')[2] || 'XX' }}/{{ x.dates.from.split('/')[1] || 'XX' }} al
              {{ x.dates.to.split('/')[2] || 'XX' }}/{{ x.dates.to.split('/')[1] || 'XX' }}/{{ x.dates.to.split('/')[0] || 'XXXX' }}
            </li>
          </ul>
        </q-tooltip>
      </template>

      <template v-slot:tip-4>
        <q-tooltip class="text-body2 q-ma-md dynamic-tooltip">
          <div class="text-h6">ACOMODACIONES</div>
          <ul>
            <!-- AS400: Mostrar "AS400 - Todas" si todas están seleccionadas, sino listar -->
            <template v-if="areAllAccosSelected('as400')">
              <li>AS400 - Todas</li>
            </template>
            <template v-else>
              <li v-for="n in getSelectedAccosByOrigin('as400')" :key="`${n.code}-${n.origin}`">
                ({{ n.origin }}) {{ n.code }} - {{ n.name }}
              </li>
            </template>
            <!-- Backnet: Mostrar "Backnet - Todas" si todas están seleccionadas, sino listar -->
            <template v-if="areAllAccosSelected('backnet')">
              <li>Backnet - Todas</li>
            </template>
            <template v-else>
              <li v-for="n in getSelectedAccosByOrigin('backnet')" :key="`${n.code}-${n.origin}`">
                ({{ n.origin }}) {{ n.code }} - {{ n.name }}
              </li>
            </template>
          </ul>
        </q-tooltip>
      </template>

      <template v-slot:tip-5>
        <q-tooltip class="text-body2 q-ma-md dynamic-tooltip">
          <div class="text-h6">CONTRATOS</div>
          <ul>
            <li v-for="n in storeContracts.selectedContracts" :key="n">
              ID: {{ n.id_contract }} ({{ n.origin }}) {{ n.contract_name }}
            </li>
          </ul>
        </q-tooltip>
      </template>

      <template v-slot:tip-6>
        <q-tooltip class="text-body2 q-ma-md dynamic-tooltip">
          <div class="text-h6">TARIFAS</div>
          <ul>
            <li v-for="n in uniqueFees()" :key="n.fee_id">
              ID: {{ n.fee_id }} ({{ n.origin }}) {{ n.fee_name }}
            </li>
          </ul>
        </q-tooltip>
      </template>

      <template v-slot:tip-7>
        <q-tooltip class="text-body2 q-ma-md dynamic-tooltip">
          <div class="text-h6">PROCESOS</div>
          <ul>
            <li v-for="x in storeProcesses.selectedProcesses" :key="x">
              {{ x.api_name }} ({{ x.id }})
            </li>
          </ul>
        </q-tooltip>
      </template>
    </q-rating>
  </q-page-sticky>
</template>

<style>
.circled-icons .q-rating__icon {
  background-color: var(--q-primary);
  border-radius: 50%;
  padding: 0.2rem;
  margin: 0.2rem;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
}

.dynamic-tooltip {
  max-width: none;
  max-height: none;
  width: auto;
  height: auto;
  display: inline-block;
  overflow: visible;
}

.dynamic-tooltip ul {
  padding-left: 20px;
  margin: 0;
  list-style-type: disc;
}

.dynamic-tooltip li {
  margin: 4px 0;
  padding: 0;
  white-space: nowrap;
}

.dynamic-tooltip .comments {
  margin-top: 8px;
}
</style>