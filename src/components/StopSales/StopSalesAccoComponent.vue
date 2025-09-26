<script setup>
import { ref, onMounted, computed, watch } from 'vue';
import useGroupsStore from 'src/stores/groups-store';
import useStepperStore from 'src/stores/stepper-store';
import { useAccosStore } from 'src/stores/accos-store';
import usePeriodsStore from 'src/stores/periods-store';
import useActionsStore from 'src/stores/actions-store';
import StopSalesEscBtnComponent from './StopSalesEscBtnComponent.vue';
import { Notify } from 'quasar';

const storeGroups = useGroupsStore();
const storeStep = useStepperStore();
const store = useAccosStore();
const storePeriods = usePeriodsStore();
const storeActions = useActionsStore();
const applyToAllByOrigin = ref(false);
// Opciones para el combo box de AS400
const as400Options = [
  'Tercer ocupante',
  'Tercer adulto',
  'Tercer chd',
];

const previousStep = () => {
  store.$reset();
  storeStep.stepDecrement();
};

const selectAll = (xNextStep) => {
  store.selectedAccos = [];
  store.accos.forEach(x => {
    x.accos.forEach(acc => {
      store.selectedAccos.push(acc);
      // Inicializar batchAllocations para cada acomodación
      store.updateBatchAllocation(acc.id || acc.code, acc.code, acc.origin, '');
    });
  });

  if (xNextStep) {
    setTimeout(() => {
      storeStep.stepIncrement();
    }, 150);
  }
};

const selectByName = (s) => {
  const accosToSelect = store.accos.flatMap(h => h.accos).filter(acc => acc.name === s);
  accosToSelect.forEach(acc => {
    if (!store.selectedAccos.includes(acc)) {
      store.selectedAccos.push(acc);
      // Inicializar batchAllocations
      store.updateBatchAllocation(acc.id || acc.code, acc.code, acc.origin, '');
    }
  });
};

const toggleSelectByBuilding = (origin, id_building) => {
  const buildingAccos = store.accos
    .filter(hotel => hotel.origin === origin && hotel.id_building === id_building)
    .flatMap(hotel => hotel.accos);

  const anySelected = buildingAccos.some(acc => store.selectedAccos.includes(acc));

  if (anySelected) {
    store.selectedAccos = store.selectedAccos.filter(acc => !buildingAccos.includes(acc));
    // Eliminar allocations de las acomodaciones desmarcadas
    buildingAccos.forEach(acc => {
      store.removeBatchAllocation(acc.id || acc.code, acc.origin);
    });
  } else {
    buildingAccos.forEach(acc => {
      store.selectedAccos.push(acc);
      // Inicializar batchAllocations
      store.updateBatchAllocation(acc.id || acc.code, acc.code, acc.origin, '');
    });
  }
};

const loadFromzero = async () => {
  store.selectedAccos = [];
  store.accos = [];
  store.accosName = [];
  await store.loadAccos(storeGroups.selectedGroups, storePeriods.selectedPeriods);
  store.accosName = store.accosName.sort((a, b) => a.localeCompare(b));
};

// Obtener acomodaciones únicas por code y name con sus fechas
const getUniqueAccos = (accos) => {
  const uniqueMap = new Map();
  accos.forEach(acco => {
    const key = `${acco.code}-${acco.name}`;
    if (uniqueMap.has(key)) {
      const existing = uniqueMap.get(key);
      existing.dates.push({
        start: acco.start_contract_data,
        end: acco.finish_contract_data,
      });
    } else {
      uniqueMap.set(key, {
        ...acco,
        dates: [{ start: acco.start_contract_data, end: acco.finish_contract_data }],
      });
    }
  });
  return Array.from(uniqueMap.values());
};

const getUniqueAccoCodesByOrigin = () => {
  const uniqueMap = new Map();
  store.accos.forEach(h => {
    h.accos.forEach(acco => {
      const key = `${h.origin}-${acco.code}`;
      if (!uniqueMap.has(key)) {
        uniqueMap.set(key, {
          code: acco.code,
          origin: h.origin,
          building_id: h.id_building,
          id: acco.id || acco.code,
        });
      }
    });
  });
  return Array.from(uniqueMap.values());
};

// Manejar selección de una acomodación única
const toggleAccoSelection = (uniqueAcco, originalAccos) => {
  const relatedAccos = originalAccos.filter(
    acc => acc.code === uniqueAcco.code && acc.name === uniqueAcco.name
  );
  const allSelected = relatedAccos.every(acc => store.selectedAccos.includes(acc));

  if (allSelected) {
    store.selectedAccos = store.selectedAccos.filter(acc => !relatedAccos.includes(acc));
    // Eliminar allocations de las acomodaciones desmarcadas
    relatedAccos.forEach(acc => {
      store.removeBatchAllocation(acc.id || acc.code, acc.origin);
    });
  } else {
    relatedAccos.forEach(acc => {
      if (!store.selectedAccos.includes(acc)) {
        store.selectedAccos.push(acc);
        // Inicializar batchAllocations
        store.updateBatchAllocation(acc.id || acc.code, acc.code, acc.origin, '');
      }
    });
  }
};

// Computado para verificar si la acción es Cierre por ocupación (15), Apertura por ocupación (16), Estancia mínima (17) o Release (18)
const isOccupancyAction = computed(() => {
  return [15, 16, 17, 18].includes(storeActions.selectedActions?.value);
});

// Computado para determinar si mostrar el recuadro de batch allocation
const showBatchAllocationSection = computed(() => {
  const actionId = storeActions.selectedActions?.value;
  if ([15, 16].includes(actionId)) {
    // Para ocupación normal, mostrar para todos
    return isOccupancyAction.value && store.selectedAccos.length > 0;
  } else if ([17, 18].includes(actionId)) {
    // Para Release y Estancia mínima, solo mostrar si hay backnet seleccionado
    return isOccupancyAction.value && 
           store.selectedAccos.some(acc => acc.origin === 'backnet') && 
           store.selectedAccos.length > 0;
  }
  return false;
});

// Computado para filtrar acomodaciones que deben mostrar input
const filteredAccosForAllocation = computed(() => {
  const actionId = storeActions.selectedActions?.value;
  if ([15, 16].includes(actionId)) {
    // Para ocupación normal, mostrar todas
    return store.selectedAccos;
  } else if ([17, 18].includes(actionId)) {
    // Para Release y Estancia mínima, solo mostrar backnet
    return store.selectedAccos.filter(acc => acc.origin === 'backnet');
  }
  return [];
});

// Manejar cambio en allocation_value
const updateAllocationValue = (accommodationId, code, origin, value) => {
  store.setApplyToAllByOrigin(applyToAllByOrigin.value);
  if (applyToAllByOrigin.value) {
    // Aplicar el valor a todas las acomodaciones seleccionadas del mismo origen
    store.selectedAccos
      .filter(acc => acc.origin === origin)
      .forEach(acc => {
        store.updateBatchAllocation(acc.id || acc.code, acc.code, acc.origin, value);
      });
  } else {
    // Actualizar solo la acomodación específica
    store.updateBatchAllocation(accommodationId, code, origin, value);
  }
};

const nextStep = async () => {
  // Validar que todas las acomodaciones seleccionadas tengan allocation_value
  if (isOccupancyAction.value) {
    const actionId = storeActions.selectedActions?.value;
    let accommodationsToValidate;
    
    if ([17, 18].includes(actionId)) {
      // Para Release y Estancia mínima, validar solo backnet
      accommodationsToValidate = store.selectedAccos.filter(acc => acc.origin === 'backnet');
    } else {
      // Para ocupación normal, validar todas
      accommodationsToValidate = store.selectedAccos;
    }
    
    const missingValues = accommodationsToValidate.some(acc => {
      const alloc = store.batchAllocations.find(
        alloc => alloc.accommodationId === (acc.id || acc.code) && alloc.origin === acc.origin
      );
      return !alloc || !alloc.allocationValue;
    });
    
    if (missingValues) {
      Notify.create({
        type: 'negative',
        message: [17, 18].includes(actionId) 
          ? 'Por favor, completa el valor para todas las acomodaciones Backnet seleccionadas.'
          : 'Por favor, completa el valor de ocupación para todas las acomodaciones seleccionadas.',
      });
      return;
    }
  }
  await store.saveComments();
  storeStep.stepIncrement();
};

watch(applyToAllByOrigin, (newValue) => {
  store.setApplyToAllByOrigin(newValue);
});

onMounted(async () => {
  await store.loadAccos(storeGroups.selectedGroups, storePeriods.selectedPeriods);
  store.accosName = store.accosName.sort((a, b) => a.localeCompare(b));
});
</script>

<template>
  <q-toolbar class="q-ma-none q-pa-none">
    <div class="text-h6">Acomodaciones</div>
    <q-space></q-space>
    <div>
      <q-btn
        v-if="store.accos.length > 0 || store.accos.length === 0"
        @click="loadFromzero()"
        class="q-mr-sm"
        label="VOLVER A CARGAR"
      />
    </div>
  </q-toolbar>

  <div v-if="store.loading">
    <q-spinner></q-spinner> Cargando datos...
    ({{ ((store.accos.length / storeGroups.selectedGroups.length) * 100).toFixed(0) }}%)
  </div>

  <div v-else>
    <div v-if="store.accos.length === 0">
      <div class="q-mb-md q-pa-md" style="border: 1px solid #ccc; text-align: center">
        <p class="text-h6">
          No se encontraron acomodaciones para el edificio #
          <span class="text-red">{{ storeGroups.selectedGroups[0]?.id_building }}</span>
          y las fechas
          <span class="text-red"
            >{{ storePeriods.selectedPeriods[0]?.dates.from }} -
            {{ storePeriods.selectedPeriods[0]?.dates.to }}</span
          >
        </p>
      </div>
    </div>
    <div v-else class="row q-ma-none q-pa-none">
      <div v-if="store.accos.length > 0" class="col-3 q-pr-sm q-pb-sm">
        <q-btn
          v-if="store.selectedAccos.length === 0"
          @click="selectAll(false)"
          flat
          class="full-width"
          >Seleccionar Todas las Acomodaciones</q-btn
        >
        <q-btn
          v-else
          @click="store.selectedAccos = []"
          flat
          class="full-width"
          >Desmarcar Todas las Acomodaciones</q-btn
        >
        <q-btn
          @click="selectByName(a)"
          dense
          v-for="a in store.accosName"
          :key="a"
          flat
          class="full-width text-primary"
        >
          {{ a }}
          <q-tooltip
            :class="{
              'text-uppercase': true,
              'bg-cyan': [...new Set(store.accos.flatMap(h => h.accos).filter(acc => acc.name === a).map(acc => acc.origin))].length === 1 && store.accos.find(h => h.accos.some(acc => acc.name === a && acc.origin === 'backnet')),
              'bg-orange': [...new Set(store.accos.flatMap(h => h.accos).filter(acc => acc.name === a).map(acc => acc.origin))].length === 1 && !store.accos.find(h => h.accos.some(acc => acc.name === a && acc.origin === 'backnet')),
              'bg-gradient': [...new Set(store.accos.flatMap(h => h.accos).filter(acc => acc.name === a).map(acc => acc.origin))].length > 1
            }"
          >
            {{ [...new Set(store.accos.flatMap(h => h.accos).filter(acc => acc.name === a).map(acc => acc.origin))].join(', ') }}
          </q-tooltip>
        </q-btn>
      </div>

      <div class="col-3 q-pr-sm q-pb-sm" :key="h.id_building + '-' + h.origin" v-for="h in store.accos">
        <q-card class="q-pa-xs shadow-0" bordered dense>
          <q-toolbar class="q-px-xs">
            <q-toolbar-title
              v-if="h.origin == 'backnet'"
              class="text-uppercase text-cyan"
              style="flex-grow: 1; min-width: 0"
            >
              #{{ h.id_building }} - <span style="font-size: 15px">{{ h.origin }}</span>
              <q-tooltip class="bg-cyan text-uppercase">{{ h.origin }}</q-tooltip>
            </q-toolbar-title>
            <q-toolbar-title
              v-else
              class="text-uppercase text-orange"
              style="flex-grow: 1; min-width: 0"
            >
              #{{ h.id_building }} - <span style="font-size: 15px">{{ h.origin }}</span>
              <q-tooltip class="bg-orange text-uppercase">{{ h.origin }}</q-tooltip>
            </q-toolbar-title>

            <q-btn
              outline
              dense
              @click="toggleSelectByBuilding(h.origin, h.id_building)"
            >
              {{ h.accos.some(acc => store.selectedAccos.includes(acc)) ? 'DESMARCAR HOTEL' : 'MARCAR HOTEL' }}
            </q-btn>
          </q-toolbar>
          <q-card-section>
            <q-list>
              <q-item v-for="x in getUniqueAccos(h.accos)" class="q-px-none" :key="x.code + '-' + x.name">
                <q-item-section side top>
                 <q-checkbox
        :model-value="h.accos.filter(acc => acc.code === x.code && acc.name === x.name).every(acc => store.selectedAccos.includes(acc))"
        @update:model-value="toggleAccoSelection(x, h.accos)"
      />
                </q-item-section>
                <q-item-section>
                  <q-item-label class="text-h6">{{ x.code }}</q-item-label>
                  <q-item-label class="text-primary" caption>
                    {{ x.name }}
                    </q-item-label>
                  <q-item-label caption v-for="(date, index) in x.dates" :key="index">
                    <small>
                      {{ new Date(date.start).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' }) }} al
                      {{ new Date(date.end).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' }) }}
                    </small>
                  </q-item-label>
                </q-item-section>
              </q-item>
            </q-list>
          </q-card-section>
        </q-card>
      </div>

      <!-- QCard para comentarios -->
      <div class="col-3 q-pl-sm q-pb-sm">
        <q-card class="q-pa-sm shadow-0" bordered dense>
          <q-card-section class="q-pb-xs">
            <div class="text-h6">Comentarios</div>
            <div class="text-caption text-grey">Añadir como el hotel nombra a las acomodaciones</div>
          </q-card-section>
          <q-card-section>
            <q-list dense class="comment-list">
              <q-item v-for="acc in getUniqueAccoCodesByOrigin()" :key="acc.origin + '-' + acc.code" class="q-px-none">
                <q-item-section side class="aco-code-section">
                  <q-item-label
                    class="text-bold"
                    :class="acc.origin === 'backnet' ? 'text-cyan' : 'text-orange'"
                  >
                    {{ acc.code }}
                  </q-item-label>
                </q-item-section>
                <q-item-section>
                  <q-input
                    v-model="store.commentsByAcco[`${acc.building_id}-${acc.origin}-${acc.id}-${acc.code}`]"
                    dense
                    outlined
                    placeholder="Escribe aquí..."
                    :input-style="{ fontSize: '14px' }"
                    class="comment-input"
                  />
                </q-item-section>
              </q-item>
            </q-list>
          </q-card-section>
        </q-card>
      </div>

      <!-- Recuadro dinámico para batch_allocation -->
      <div v-if="showBatchAllocationSection" class="col-12 q-mt-md">
        <q-card class="q-pa-sm shadow-0" bordered dense>
          <q-card-section class="q-pb-xs">
            <div class="text-h6">
              {{ storeActions.selectedActions?.value === 17 ? 'Estancia Mínima' : 
                 storeActions.selectedActions?.value === 18 ? 'Release' : 'Seleccione la ocupación' }}
            </div>
            <q-checkbox
              v-model="applyToAllByOrigin"
              label="Aplicar el mismo valor a todas las acomodaciones del mismo origen"
              dense
              class="q-mt-sm"
            />
          </q-card-section>
          <q-card-section class="allocation-table">
            <div class="allocation-row">
              <q-item
                v-for="acc in filteredAccosForAllocation"
                :key="(acc.id || acc.code) + '-' + acc.origin"
                class="q-px-sm q-py-xs allocation-item"
              >
                <q-item-section side class="aco-code-section">
                  <q-item-label
                    class="text-bold"
                    :class="acc.origin === 'backnet' ? 'text-cyan' : 'text-orange'"
                  >
                    {{ acc.code }}
                  </q-item-label>
                </q-item-section>
                <q-item-section class="allocation-input-section">
                <q-input
  v-if="acc.origin === 'backnet'"
  :model-value="store.batchAllocations.find(alloc => alloc.accommodationId === (acc.id || acc.code) && alloc.origin === acc.origin)?.allocationValue || ''"
  type="number"
  dense
  outlined
:placeholder="[17, 18].includes(storeActions.selectedActions?.value) ? '(0-999)' : '(0-9)'"
  class="backnet-input"
  :input-style="{ fontSize: '14px' }"
  :rules="[
    val => (val !== null && val !== '') || 'Campo requerido',
    val => Number.isInteger(Number(val)) || 'Solo números enteros',
    val => ([17, 18].includes(storeActions.selectedActions?.value) 
      ? (val >= 0 && val <= 999) || 'Número entre 0 y 999' 
      : (val >= 0 && val <= 9) || 'Número entre 0 y 9')
  ]"
  @update:model-value="val => updateAllocationValue(acc.id || acc.code, acc.code, acc.origin, val)"
/>
                  <q-select
                    v-else-if="[15, 16].includes(storeActions.selectedActions?.value)"
                    :model-value="store.batchAllocations.find(alloc => alloc.accommodationId === (acc.id || acc.code) && alloc.origin === acc.origin)?.allocationValue || ''"
                    :options="as400Options"
                    dense
                    outlined
                    placeholder="Selecciona una opción"
                    class="as400-select"
                    :input-style="{ fontSize: '14px' }"
                    :rules="[val => !!val || 'Campo requerido']"
                    @update:model-value="val => updateAllocationValue(acc.id || acc.code, acc.code, acc.origin, val)"
                  />
                </q-item-section>
              </q-item>
            </div>
          </q-card-section>
        </q-card>
      </div>

      <q-stepper-navigation>
        <span v-if="store.selectedAccos.length > 0">
          <q-btn
            :disabled="store.loading"
            @click="nextStep"
            color="primary"
            label="Siguiente"
          />
        </span>
        <span v-else>
          <q-btn
            v-if="store.accos.length > 0"
            :disabled="store.loading"
            @click="selectAll(true)"
            color="primary"
            label="Seleccionar Todas y Continuar"
          />
        </span>
        <span>
          <StopSalesEscBtnComponent
            @click="previousStep"
            @esc-pressed="previousStep"
          ></StopSalesEscBtnComponent>
        </span>
      </q-stepper-navigation>
    </div>
  </div>
</template>

<style>
.bg-gradient {
  background: linear-gradient(90deg, #00bcd4 50%, #ff9800 50%);
  color: white;
}

.comment-list .q-item {
  min-height: 28px;
  padding: 2px 0;
}

.comment-list .aco-code-section {
  min-width: 15%;
  width: 12%;
  max-width: 4rem;
}

.comment-list .comment-input {
  width: 95%;
  min-width: 8rem;
  max-width: 20rem;
}

/* Estilos para el recuadro dinámico de allocation */
.allocation-table {
  padding: 8px;
}

.allocation-row {
  display: flex;
  flex-wrap: wrap;
  gap: 16px; /* Espacio entre las entradas */
}

.allocation-item {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 4px 8px;
  min-width: 200px; /* Ancho mínimo para cada celda */
}

.allocation-input-section {
  width: auto;
  min-width: 0;
}

.aco-code-section {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 15%;
  max-width: 4rem;
  height: 28px; /* Igualar la altura del input/select */
}

.backnet-input {
  width: 150px; /* Más pequeño para Backnet */
}

.as400-select {
  width: 200px; /* Un poco más grande para AS400 */
}
.allocation-table .q-checkbox {
  margin-left: 8px;
}
</style>