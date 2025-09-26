<script setup>
import { ref, onMounted, watch } from "vue";
import StopSalesEscBtnComponent from "./StopSalesEscBtnComponent.vue";
import useGroupsStore from "src/stores/groups-store";
const store = useGroupsStore();
import useBuildingsStore from "src/stores/buildings-store";
const storeBuildings = useBuildingsStore();
import useStepperStore from "src/stores/stepper-store";
const storeStep = useStepperStore();
import { useAccosStore } from "src/stores/accos-store";
import { useContractsStore } from "src/stores/contracts-store";
import { useFeesStore } from "src/stores/fees-store";
const storeAccos = useAccosStore();
const storeContracts = useContractsStore();
const storeFees = useFeesStore();

const options = ref([]);
const allValues = ref([]);
const tooltip = ref(false);

const cargarOpciones = () => {
  options.value = [];
  allValues.value = [];
  console.log('Buildings disponibles:', storeBuildings.buildings);
  if (store.groups.length > 0) {
    store.groups.forEach((x) => {
      const groupId = Number(x.id_building);
      const groupOrigin = x.origin.toLowerCase();

      const building = storeBuildings.buildings.find((b) => {
        const storeId = Number(b.id_building);
        const storeOrigin = b.origin.toLowerCase();
        return storeId === groupId && storeOrigin === groupOrigin;
      });

      const buildingName = building ? building.name : storeBuildings.selectedBuilding.name;

      console.log('Grupo:', {
        id_building: x.id_building,
        origin: x.origin,
        found: !!building,
        buildingName: buildingName
      });

      options.value.push({
        caption: `${x.origin}#${x.id_building} (${buildingName})`,
        label: `${x.origin} - ID: ${x.id_building}`,
        value: x,
        color: x.origin === "backnet" ? "cyan" : "orange",
      });
      allValues.value.push(x);
    });
  } else {
    let sistema = storeBuildings.selectedBuilding.origin || "backnet";
    let color = sistema === "as400" ? "orange" : "cyan";

    const building = {
      id_building: String(storeBuildings.selectedBuilding.id_building),
      origin: sistema,
      origen: sistema,
    };
    options.value.push({
      caption: `${sistema}#${building.id_building} (${storeBuildings.selectedBuilding.name})`,
      label: `Sistema: ${sistema} - ID: ${building.id_building} *`,
      value: building,
      color: color,
    });
    allValues.value.push(building);
    store.groups = [building];
  }

  console.log('Selected Groups:', store.selectedGroups);
};

const loadFromZero = async () => {
  store.selectedGroups = [];
  store.groups = [];
  store.commentsByGroup = {};
  store.importantByGroup = {};
  await store.loadGroups(
    storeBuildings.selectedBuilding.origin || "backnet",
    storeBuildings.selectedBuilding.id_building
  );
  cargarOpciones();
};

onMounted(async () => {
  console.log("Componente montado:", new Date().toISOString());
  store.loading = false;

  setTimeout(() => {
    tooltip.value = true;
  }, 2000);

  setTimeout(() => {
    tooltip.value = false;
  }, 4000);

  if (store.groups.length == 0) {
    await loadFromZero();
  } else {
    cargarOpciones();
  }
});

const deleteStores = ref(false);

watch(
  () => store.selectedGroups,
  (newValue, oldValue) => {
    console.log('selectedGroups actualizado:', newValue);
    if (oldValue.length == 0 && JSON.stringify(newValue) !== JSON.stringify(oldValue)) {
      deleteStores.value = true;
    }
  },
  { deep: true }
);

const nextStep = async () => {
  console.time('nextStep');
  console.log('Avanzando al siguiente paso. Selected Groups:', store.selectedGroups);
  if (store.selectedGroups.length === 0) {
    console.time('selectAll');
    store.selectedGroups = [...allValues.value];
    console.timeEnd('selectAll');
    console.log('Seleccionados todos los grupos:', store.selectedGroups);
  }
  console.time('saveComments');
  await store.saveComments();
  console.timeEnd('saveComments');
  if (deleteStores.value) {
    console.time('resetStores');
    await Promise.all([
      storeAccos.$reset(),
      storeContracts.$reset(),
      storeFees.$reset()
    ]);
    console.timeEnd('resetStores');
  }
  console.time('stepIncrement');
  storeStep.stepIncrement();
  console.timeEnd('stepIncrement');
  console.timeEnd('nextStep');
};

const previousStep = () => {
  store.$reset();
  storeStep.stepDecrement();
};
</script>

<template>
  <q-toolbar class="q-pa-none q-ma-none">
    <div class="text-h6">Grupos {{ store.groups.length }}</div>
    <q-space></q-space>
    <q-btn label="Volver a Cargar" @click="loadFromZero" :loading="store.loading"></q-btn>
  </q-toolbar>

  <div class="row" v-if="!store.loading">
    <div class="col">
      <div class="col text-body2">Sistemas:</div>
      <div class="q-pa-md">
        <q-list>
          <q-item
            v-for="option in options"
            :key="`${option.value.id_building}-${option.value.origin}`"
            v-ripple
            tag="label"
            style="margin-bottom: 1.5rem;"
          >
            <q-item-section side top>
              <q-checkbox v-model="store.selectedGroups" :val="option.value" :color="option.color" />
            </q-item-section>
            <q-item-section>
              <q-item-label>{{ option.label }}</q-item-label>
              <q-item-label :class="`text-uppercase text-body1 text-${option.color}`">{{
                option.caption
              }}</q-item-label>
            </q-item-section>
          </q-item>
        </q-list>
        <div class="text-left q-mb-md">
          <div class="text-h4 text-primary">
            {{ store.selectedGroups.length }} hotel{{ store.selectedGroups.length === 1 ? "" : "es" }}
          </div>
        </div>
      </div>
      <div class="text-caption">
        {{
          store.unicId?.id
            ? `*Fuente: DataStudio (unic-id: ${store.unicId.id})`
            : `*No encontrado en DataStudio`
        }}
      </div>
    </div>

    <div class="col q-pl-md">
      <div class="row">
        <div class="col text-body2">Comentarios:</div>
        <div class="col-2 text-body2 text-center">Importante:</div>
      </div>
      <div v-for="group in store.groups" :key="`${group.id_building}-${group.origin}`" class="q-mt-md row items-center">
        <div class="col">
          <q-editor
  v-model="store.commentsByGroup[`${group.id_building}-${group.origin}`]"
  :toolbar="[
    ['bold', 'italic', 'underline'],
    ['unordered', 'ordered', 'hr'],
    ['removeFormat']
  ]"
  :placeholder="'Escribe aquí...'"
  :style="{ minHeight: '120px', border: '1px solid #ccc', borderRadius: '8px' }"
  :class="group.origin === 'backnet' ? 'editor-toolbar-cyan' : 'editor-toolbar-orange'"
/>
        </div>
        <div class="col-2 text-center">
          <q-checkbox
            v-model="store.importantByGroup[`${group.id_building}-${group.origin}`]"
            :color="group.origin === 'backnet' ? 'cyan' : 'orange'"
            :true-value="true"
            :false-value="false"
            :indeterminate-value="null"
            @update:model-value="newValue => store.importantByGroup[`${group.id_building}-${group.origin}`] = Boolean(newValue)"
          />
        </div>
      </div>
    </div>
  </div>
  <div v-else style="min-height: 150px;">
    <q-spinner></q-spinner> Espere...
  </div>
  <q-stepper-navigation>
    <q-btn
      @click="nextStep"
      color="primary"
      :label="store.selectedGroups.length > 0 ? 'Siguiente' : 'Seleccionar Todo y Continuar'"
      :loading="store.loading"
    >
    </q-btn>
    <span>
      <StopSalesEscBtnComponent @click="previousStep" @esc-pressed="previousStep"></StopSalesEscBtnComponent>
      <q-tooltip v-model="tooltip" class="bg-primary text-body2">
        Presione ESC o PASO ANTERIOR para ir atrás.
      </q-tooltip>
    </span>
  </q-stepper-navigation>
</template>

<style>
.editor-toolbar-cyan .q-editor__toolbar {
  background-color: rgba(0, 187, 212, 0.74); 
  color: black;
}

.editor-toolbar-orange .q-editor__toolbar {
  background-color: rgba(255, 152, 0, 0.74); 
  color: black;
}

</style>