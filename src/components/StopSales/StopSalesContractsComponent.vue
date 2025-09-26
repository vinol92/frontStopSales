<script setup>
import { ref, onMounted, computed, watch } from 'vue';
import useGroupsStore from 'src/stores/groups-store';
import usePeriodsStore from 'src/stores/periods-store';
import { useAccosStore } from 'src/stores/accos-store';
import { useContractsStore } from 'src/stores/contracts-store';
import useStepperStore from 'src/stores/stepper-store';
import useActionsStore from 'src/stores/actions-store';
import { useFeesStore } from 'src/stores/fees-store';
import StopSalesEscBtnComponent from './StopSalesEscBtnComponent.vue';

const storeGroups = useGroupsStore();
const storePeriods = usePeriodsStore();
const storeAccos = useAccosStore();
const store = useContractsStore();
const storeStep = useStepperStore();
const actionsStore = useActionsStore();
const feesStore = useFeesStore();

const showDialog = ref(false);
const selectedRegimes = ref({});
const isUpdating = ref(false);
const idContracts = ref(null);

watch(() => store.selectedContracts, (newValue) => {
  if (isUpdating.value) return;
  idContracts.value = store.selectedContractIds || null;
  console.log('idContracts actualizado:', idContracts.value);
  feesStore.setIdContracts(idContracts.value);
}, { deep: true });

const previousStep = async () => {
  store.$reset();
  idContracts.value = null;
  feesStore.setIdContracts(null);
  await storeAccos.resetSelectedAccommodations(
    storeGroups.groups,
    storePeriods.selectedPeriods
  );
  storeStep.stepDecrement();
};

const formatDateToSpanish = (dateString) => {
  if (!dateString) return '';
  const [year, month, day] = dateString.split('-');
  return `${day}/${month}/${year}`;
};

const columns = computed(() => {
  const baseColumns = [
    {
      name: 'origin',
      required: false,
      label: 'Origen',
      align: 'right',
      field: 'origin',
      format: (val) => (val ? val.toLowerCase() : ''),
      sortable: true,
    },
    {
      name: 'id_contract',
      required: false,
      label: 'ID Contrato',
      align: 'right',
      field: 'id_contract',
      format: (val) => `${val || ''}`,
      sortable: true,
    },
    {
      name: 'contract_name',
      required: false,
      label: 'Nombre del Contrato',
      align: 'left',
      field: 'contract_name',
      format: (val) => (val ? val.toUpperCase() : ''),
      sortable: true,
    },
  ];
  if (actionsStore.selectedActions.hint) {
    baseColumns.push({
      name: 'regimenes',
      required: false,
      label: 'Regímenes',
      align: 'left',
      field: 'regimenes',
      format: (val) => (val && val.length ? val.join(',') : '-'),
      sortable: true,
    });
  }
  baseColumns.push(
    {
      name: 'id_building',
      required: false,
      label: 'ID Edificio',
      align: 'right',
      field: 'id_building',
      format: (val) => `${val || ''}`,
      sortable: true,
    },
    {
      name: 'start_contract_data',
      required: false,
      label: 'Inicio Contrato',
      align: 'center',
      field: 'start_contract_data',
      format: (val) => formatDateToSpanish(val),
      sortable: true,
    },
    {
      name: 'finish_contract_data',
      required: false,
      label: 'Fin Contrato',
      align: 'center',
      field: 'finish_contract_data',
      format: (val) => formatDateToSpanish(val),
      sortable: true,
    }
  );
  return baseColumns;
});

const uniqueContracts = computed(() => {
  const uniqueMap = new Map();
  store.contracts.forEach(contract => {
    const key = `${contract.id_contract}-${contract.origin}`;
    uniqueMap.set(key, contract);
  });
  return Array.from(uniqueMap.values()).sort((a, b) => {
    if (a.origin === b.origin) {
      return a.id_contract - b.id_contract;
    }
    return a.origin === 'as400' ? -1 : 1;
  });
});

const hasAs400Contracts = computed(() => {
  return uniqueContracts.value.some((contract) => contract.origin === 'as400');
});

const hasBacknetContracts = computed(() => {
  return uniqueContracts.value.some((contract) => contract.origin === 'backnet');
});

const selectedContractsProxy = computed({
  get() {
    return store.selectedContracts;
  },
  set(selected) {
    isUpdating.value = true;
    store.selectedContracts = selected.map(contract => ({
      ...contract,
      selected_regime_codes: actionsStore.selectedActions.hint && contract.regimenes
        ? [...contract.regimenes]
        : []
    }));
    isUpdating.value = false;
  }
});

const selectRowsByOrigin = (origin) => {
  const contractsOfOrigin = uniqueContracts.value.filter((contract) => contract.origin === origin);
  const allSelected = contractsOfOrigin.every((contract) =>
    store.selectedContracts.some(
      (selected) => selected.id_contract === contract.id_contract && selected.origin === contract.origin
    )
  );
  let newSelection = [...store.selectedContracts];
  if (allSelected) {
    newSelection = newSelection.filter((contract) => contract.origin !== origin);
    const groupIndicesToRemove = [];
    groupedSelectedContracts.value.forEach((group, index) => {
      if (group.origin === origin) {
        groupIndicesToRemove.push(index);
      }
    });
    groupIndicesToRemove.forEach((index) => {
      delete selectedRegimes.value[index];
    });
    selectedRegimes.value = { ...selectedRegimes.value };
  } else {
    const newContracts = uniqueContracts.value.filter(
      (contract) =>
        contract.origin === origin &&
        !newSelection.some(
          (selected) => selected.id_contract === contract.id_contract && selected.origin === contract.origin
        )
    );
    newSelection = [...newSelection, ...newContracts.map(contract => ({
      ...contract,
      selected_regime_codes: actionsStore.selectedActions.hint ? [...contract.regimenes] : []
    }))];
  }
  isUpdating.value = true;
  store.selectedContracts = newSelection;
  isUpdating.value = false;
};

const groupedSelectedContracts = computed(() => {
  const grouped = {};
  store.selectedContracts.forEach((contract) => {
    const key = `${contract.id_contract}-${contract.origin}`;
    if (!grouped[key]) {
      grouped[key] = {
        id_contract: contract.id_contract,
        origin: contract.origin,
        contract_name: contract.contract_name,
        regimes: actionsStore.selectedActions.hint ? (contract.regime_details || []) : [],
      };
    }
  });
  return Object.values(grouped);
});

const onRowClick = (evt, row) => {
  const isSelected = store.selectedContracts.some(
    c => c.id_contract === row.id_contract && c.origin === row.origin
  );
  isUpdating.value = true;
  if (isSelected) {
    store.clearRegimesForContract(row.id_contract, row.origin);
    const groupIndex = groupedSelectedContracts.value.findIndex(
      (g) => g.id_contract === row.id_contract && g.origin === row.origin
    );
    delete selectedRegimes.value[groupIndex];
    selectedRegimes.value = { ...selectedRegimes.value };
  } else {
    const contractToAdd = store.contracts.find(
      c => c.id_contract === row.id_contract && c.origin === row.origin
    );
    if (contractToAdd && !store.selectedContracts.some(c =>
      c.id_contract === contractToAdd.id_contract &&
      c.origin === contractToAdd.origin &&
      c.start_contract_data === contractToAdd.start_contract_data &&
      c.finish_contract_data === contractToAdd.finish_contract_data
    )) {
      store.selectedContracts = [
        ...store.selectedContracts,
        {
          ...contractToAdd,
          selected_regime_codes: actionsStore.selectedActions.hint ? [...contractToAdd.regimenes] : []
        }
      ];
    }
  }
  isUpdating.value = false;
};

const onRegimeRowClick = (evt, row, groupIndex) => {
  if (!actionsStore.selectedActions.hint) return;
  const currentSelected = selectedRegimes.value[groupIndex] || [];
  const isSelected = currentSelected.some(
    (regime) => regime.regime_code === row.regime_code
  );

  isUpdating.value = true;
  if (isSelected) {
    selectedRegimes.value[groupIndex] = currentSelected.filter(
      (regime) => regime.regime_code !== row.regime_code
    );
  } else {
    selectedRegimes.value[groupIndex] = [...currentSelected, row];
  }
  selectedRegimes.value = { ...selectedRegimes.value };
  isUpdating.value = false;

  const group = groupedSelectedContracts.value[groupIndex];
  if (group) {
    store.updateSelectedRegimes(
      `${group.id_contract}-${group.origin}`,
      selectedRegimes.value[groupIndex].map(r => r.regime_code)
    );
  }
};

const initializeSelectedRegimes = (groupIndex, regimes) => {
  if (!actionsStore.selectedActions.hint) return;
  if (!selectedRegimes.value[groupIndex] || selectedRegimes.value[groupIndex].length !== regimes.length) {
    isUpdating.value = true;
    selectedRegimes.value[groupIndex] = regimes;
    selectedRegimes.value = { ...selectedRegimes.value };
    isUpdating.value = false;
  }
};

const handleShowExpansion = (group) => {
  if (!actionsStore.selectedActions.hint) return;
  const groupIndex = groupedSelectedContracts.value.findIndex(
    (g) => g.id_contract === group.id_contract && g.origin === group.origin
  );
  if (groupIndex !== -1) {
    initializeSelectedRegimes(groupIndex, group.regimes);
    store.expandedGroups.add(`${group.id_contract}-${group.origin}`);
  }
};

const handleHideExpansion = (group) => {
  if (!actionsStore.selectedActions.hint) return;
  const groupIndex = groupedSelectedContracts.value.findIndex(
    (g) => g.id_contract === group.id_contract && g.origin === group.origin
  );
  if (groupIndex !== -1) {
    isUpdating.value = true;
    selectedRegimes.value[groupIndex] = group.regimes;
    selectedRegimes.value = { ...selectedRegimes.value };
    isUpdating.value = false;
    store.updateSelectedRegimes(
      `${group.id_contract}-${group.origin}`,
      group.regimes.map(r => r.regime_code)
    );
    store.expandedGroups.delete(`${group.id_contract}-${group.origin}`);
  }
};

const getSelectedString = () => {
  return store.selectedContracts.length === 0
    ? 'Ningún Contrato Seleccionado'
    : `${actionsStore.selectedActions.hint ? 'Regímenes' : 'Seleccionados'}: ${store.selectedContracts.length} contrato${store.selectedContracts.length > 1 ? 's' : ''}`;
};

const getSelectedRegimesString = (groupIndex) => {
  if (!actionsStore.selectedActions.hint) return '';
  const selectedCount = selectedRegimes.value[groupIndex]?.length || 0;
  const totalCount = groupedSelectedContracts.value[groupIndex]?.regimes.length || 0;
  return selectedCount === 0
    ? 'Ningún régimen seleccionado'
    : `${selectedCount} de ${totalCount} seleccionado${selectedCount > 1 ? 's' : ''}`;
};

const loadFromZero = async () => {
  store.contracts = [];
  store.selectedContracts = [];
  selectedRegimes.value = {};
  store.expandedGroups = new Set();
  idContracts.value = null;
  feesStore.setIdContracts(null);
  await store.loadContracts(storeAccos.selectedAccos, storePeriods.selectedPeriods);
};

const handleNextStep = async () => {
  const hasBacknetSelected = store.selectedContracts.some(
    (contract) => contract.origin === 'backnet'
  );
  if (hasBacknetContracts.value && !hasBacknetSelected) {
    showDialog.value = true;
  } else {
    feesStore.setIdContracts(idContracts.value);
    storeStep.stepIncrement();
  }
};

const handleSelectAllBacknetAndContinue = async () => {
  selectRowsByOrigin('backnet');
  idContracts.value = store.selectedContractIds || null;
  feesStore.setIdContracts(idContracts.value);
  showDialog.value = false;
  storeStep.stepIncrement();
};

const handleContinueWithoutSelecting = async () => {
  idContracts.value = null;
  feesStore.setIdContracts(null);
  showDialog.value = false;
  storeStep.stepIncrement();
};

watch(selectedRegimes, (newValue) => {
  if (isUpdating.value || !actionsStore.selectedActions.hint) return;
  console.log("selectedRegimes cambió:", JSON.stringify(newValue, null, 2));
  Object.keys(newValue).forEach((groupIndex) => {
    const group = groupedSelectedContracts.value[groupIndex];
    if (group && newValue[groupIndex]?.length >= 0) {
      store.updateSelectedRegimes(
        `${group.id_contract}-${group.origin}`,
        newValue[groupIndex].map(r => r.regime_code)
      );
    }
  });
}, { deep: true });

watch(() => store.selectedContracts, (newValue) => {
  if (isUpdating.value || !actionsStore.selectedActions.hint) return;
  console.log("selectedContracts cambió:", JSON.stringify(newValue, null, 2));
  Object.keys(selectedRegimes.value).forEach((groupIndex) => {
    const group = groupedSelectedContracts.value[groupIndex];
    if (!group) {
      isUpdating.value = true;
      delete selectedRegimes.value[groupIndex];
      selectedRegimes.value = { ...selectedRegimes.value };
      isUpdating.value = false;
    }
  });
}, { deep: true });

onMounted(async () => {
  if (store.contracts.length === 0) {
    await store.loadContracts(storeAccos.selectedAccos, storePeriods.selectedPeriods);
  }
});
</script>

<template>
  <div class="q-pa-none">
    <q-dialog v-model="showDialog">
      <q-card>
        <q-card-section>
          <div class="text-h6">Advertencia</div>
        </q-card-section>
        <q-card-section class="q-pt-none">
          Para cerrar en backnet se ha de marcar un contrato.
        </q-card-section>
        <q-card-actions align="right">
          <q-btn
            flat
            label="Volver"
            color="primary"
            @click="showDialog = false"
          />
          <q-btn
            flat
            label="Marcar todos y continuar"
            color="primary"
            @click="handleSelectAllBacknetAndContinue"
          />
          <q-btn
            flat
            label="Continuar sin marcar"
            color="primary"
            @click="handleContinueWithoutSelecting"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <q-table v-if="!store.loading" dense :rows-per-page-options="[0]"
      class="my-sticky-header-column-table q-ma-none" flat bordered :rows="uniqueContracts" :columns="columns"
      row-key="compositeKey" :selected-rows-label="getSelectedString" selection="multiple"
      v-model:selected="selectedContractsProxy" @row-click="onRowClick">
      <template v-slot:top="props">
        <div class="col-4 q-table__title">
          Contratos ({{ store.loadingPerCent }}% cargado)
        </div>
        <q-space />
        <q-btn
          v-if="hasAs400Contracts"
          flat
          color="orange"
          label="AS400"
          class="q-mr-sm"
          @click="selectRowsByOrigin('as400')"
        >
          <q-tooltip>Seleccionar/Deseleccionar todas los contratos de AS400</q-tooltip>
        </q-btn>
        <q-btn
          v-if="hasBacknetContracts"
          flat
          color="cyan"
          label="Backnet"
          class="q-mr-sm"
          @click="selectRowsByOrigin('backnet')"
        >
          <q-tooltip>Seleccionar/Deseleccionar todas los contratos de Backnet</q-tooltip>
        </q-btn>
        <q-btn @click="loadFromZero" :loading="store.loading">
          VOLVER A CARGAR
        </q-btn>
        <q-btn flat round :icon="props.inFullscreen ? 'fullscreen_exit' : 'fullscreen'" @click="props.toggleFullscreen"
          class="q-ml-md">
          <q-tooltip>Ver en Pantalla Completa</q-tooltip>
        </q-btn>
      </template>
    </q-table>
    <q-toolbar v-else>
      <div v-if="store.loading">
        <q-spinner></q-spinner> Cargando datos... ({{ store.loadingPerCent }}%)
      </div>
      <div v-if="!store.loading && store.contracts.length == 0">(Sin resultados)</div>
      <q-space></q-space>
      <q-btn
        v-if="hasAs400Contracts"
        flat
        color="orange"
        label="AS400"
        class="q-mr-sm"
        @click="selectRowsByOrigin('as400')"
      >
        <q-tooltip>Seleccionar/Deseleccionar todas los contratos de AS400</q-tooltip>
      </q-btn>
      <q-btn
        v-if="hasBacknetContracts"
        flat
        color="cyan"
        label="Backnet"
        class="q-mr-sm"
        @click="selectRowsByOrigin('backnet')"
      >
        <q-tooltip>Seleccionar/Deseleccionar todas los contratos de Backnet</q-tooltip>
      </q-btn>
      <q-btn @click="loadFromZero">
        VOLVER A CARGAR
      </q-btn>
    </q-toolbar>

    <div class="text-overline q-mt-md" v-if="store.selectedContracts.length">
      <span class="q-table__title">{{ actionsStore.selectedActions.hint ? 'Regímenes' : 'Seleccionados' }}:</span>
      <div>
        <q-list v-if="actionsStore.selectedActions.hint">
          <q-expansion-item
            v-for="(group, index) in groupedSelectedContracts"
            :key="index"
            :label="`ID: ${group.id_contract} (${group.origin}) ${group.contract_name} (${group.regimes.length} regímenes)`"
            dense
            expand-icon="arrow_drop_down"
            @show="handleShowExpansion(group)"
            @hide="handleHideExpansion(group)"
          >
            <q-card>
              <q-card-section>
                <strong>Regímenes afectados:</strong>
                <q-table
                  dense
                  flat
                  bordered
                  :rows="group.regimes"
                  :columns="[
                    { name: 'selection' },
                    {
                      name: 'id_contract',
                      label: 'ID Contrato',
                      field: () => group.id_contract,
                      align: 'right',
                      sortable: true,
                      format: (val) => `${val || ''}`,
                    },
                    {
                      name: 'regime_code',
                      label: 'Código de Régimen',
                      field: 'regime_code',
                      align: 'left',
                      sortable: true,
                      format: (val) => val || '',
                    },
                    {
                      name: 'regime_name',
                      label: 'Nombre de Régimen',
                      field: 'regime_name',
                      align: 'left',
                      sortable: true,
                      format: (val) => val || '',
                    },
                  ]"
                  row-key="regime_code"
                  selection="multiple"
                  :selected-rows-label="() => getSelectedRegimesString(index)"
                  v-model:selected="selectedRegimes[index]"
                  @row-click="(evt, row) => onRegimeRowClick(evt, row, index)"
                />
              </q-card-section>
            </q-card>
          </q-expansion-item>
        </q-list>
        <q-list v-else>
          <q-item
            v-for="(group, index) in groupedSelectedContracts"
            :key="index"
            dense
          >
            <q-item-section>
              ID: {{ group.id_contract }} ({{ group.origin }}) {{ group.contract_name }}
            </q-item-section>
          </q-item>
        </q-list>
      </div>
    </div>

    <q-stepper-navigation>
      <q-btn @click="handleNextStep" color="primary" label="Siguiente" />
      <span>
        <StopSalesEscBtnComponent @click="previousStep" @esc-pressed="previousStep"></StopSalesEscBtnComponent>
      </span>
    </q-stepper-navigation>
  </div>
</template>

<style scoped>
.my-sticky-header-column-table td:first-child {
  background-color: grey;
}

.my-sticky-header-column-table tr th {
  position: sticky;
  top: 40px;
  z-index: 2;
  background: grey;
}

.my-sticky-header-column-table thead tr:last-child th {
  top: 480px;
  z-index: 3;
}

.my-sticky-header-column-table thead tr:first-child th {
  top: 0 !important;
  z-index: 1;
}

.my-sticky-header-column-table tr:first-child th:first-child {
  z-index: 3;
}

.my-sticky-header-column-table td:first-child {
  z-index: 1;
}

.my-sticky-header-column-table td:first-child,
.my-sticky-header-column-table th:first-child {
  position: sticky;
  left: 0;
}

.my-sticky-header-column-table tbody {
  scroll-margin-top: 48px;
}
</style>