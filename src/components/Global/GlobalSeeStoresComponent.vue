<script setup>
import { ref, onMounted, onBeforeUnmount } from "vue";

import useGlobalStore from "src/stores/global-store";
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

import useActionsStore from "src/stores/actions-store";
const storeActions = useActionsStore();

import useStepperStore from "src/stores/stepper-store";
const storeStep = useStepperStore();

import { Dialog } from "quasar";

const props = defineProps({
  mostrarDatosInformatica: {
    type: Boolean,
    default: false,
  },
});

const irPaso = (paso) => {
  storeStep.step = paso;
};

const verCompletos = ref(false);
const verFab = ref(false);

const confirmDeleteAll = (a) => {
  Dialog.create({
    title: `Borrado ${a} Correctamente`,
    message:
      'Se recomienda borrar todos los datos locales. Pulsa "OK" para proceder. ¿Vale?',
    cancel: true,
    persistent: true,
  })
    .onOk(() => {
      eliminarTodosDatosLocales();
    })
    .onCancel(() => {
      console.log("Eliminación cancelada");
    });
};

const eliminarDatosLocales = (action) => {
  localStorage.removeItem(action);
  sessionStorage.removeItem(action);
  confirmDeleteAll(action);
};

const eliminarTodosDatosLocales = () => {
  localStorage.clear();
  sessionStorage.clear(); //se puede comentar si solo queremos borrar los datos sin cerrar sesion
  location.reload();
};

onMounted(() => {
  verFab.value = true;
  if (props.mostrarDatosInformatica == true) {
    verCompletos.value = true;
  }
});

onBeforeUnmount(() => {
  verFab.value = false;
});

const uniqueFees = (fees) => {
  const seen = new Set();
  return fees.filter((fee) => {
    const duplicate = seen.has(fee.fee_name);
    seen.add(fee.fee_name);
    return !duplicate;
  });
};

const uniqueAccos = (accos) => {
  const seen = new Set();
  return accos.filter((acco) => {
    const duplicate = seen.has(acco.name);
    seen.add(acco.name);
    return !duplicate;
  });
};
</script>
<template>
  <q-page-sticky
    style="z-index: 9999 !important"
    v-if="verFab && verCompletos"
    position="bottom-right"
    :offset="[18, 40]"
  >
    <q-btn
      round
      push
      size="xl"
      rounded
      class="bg-negative text-white shadow-0"
      icon="delete"
      @click="eliminarTodosDatosLocales"
    >
      <q-tooltip class="bg-primary text-white text-h6">
        Borrar Todos los Datos Locales
      </q-tooltip>
    </q-btn>
  </q-page-sticky>

  <q-toolbar>
    <q-toolbar-title v-if="verCompletos" class="text-h6">
      Datos Informática
    </q-toolbar-title>
    <q-toolbar-title v-else class="text-h6">
      <q-icon name="check" color="primary" />
      Revisión
    </q-toolbar-title>
  </q-toolbar>

  <div v-if="verCompletos" class="q-pa-lg text-primary bg-transparent">
    <!-- Card: Global -->
    <q-card class="q-mb-md">
      <q-card-section class="bg-primary text-white">
        <div class="text-h6">Global User</div>
        <p class="text-overline q-mb-none">global-store.js</p>
      </q-card-section>
      <q-card-section>
        <div>globalUser:</div>
        <pre class="debug-pre">{{ storeGlobal.globalUser }}</pre>
        <div>tokens:</div>
        <pre class="debug-pre">{{ storeGlobal.tokens }}</pre>
        <q-btn
          color="negative"
          label="ELIMINAR ESTOS"
          @click="eliminarDatosLocales('global')"
          class="shadow-10"
        />
      </q-card-section>
    </q-card>

    <!-- Card: Hotel -->
    <q-card class="q-mb-md">
      <q-card-section class="bg-primary text-white">
        <div class="text-h6">Hotel</div>
        <p class="text-overline q-mb-none">building-store.js</p>
      </q-card-section>
      <q-card-section>
        <div>selectedBuilding:</div>
        <pre class="debug-pre">{{ storeBuildings.selectedBuilding }}</pre>
        <q-btn
          color="negative"
          label="ELIMINAR ESTOS"
          @click="eliminarDatosLocales('buildings')"
          class="shadow-10"
        />
      </q-card-section>
    </q-card>

    <!-- Card: Grupos -->
    <q-card class="q-mb-md">
      <q-card-section class="bg-primary text-white">
        <div class="text-h6">Grupos</div>
        <p class="text-overline q-mb-none">groups-store.js</p>
      </q-card-section>
      <q-card-section>
        <div>selectedGroups:</div>
        <pre class="debug-pre">{{ storeGroups.selectedGroups }}</pre>
        <div>comments:</div>
        <pre class="debug-pre">{{ storeGroups.comments }}</pre>
        <q-btn
          color="negative"
          label="ELIMINAR ESTOS"
          @click="eliminarDatosLocales('groups')"
          class="shadow-10"
        />
      </q-card-section>
    </q-card>

    <!-- Card: Fechas -->
    <q-card class="q-mb-md">
      <q-card-section class="bg-primary text-white">
        <div class="text-h6">Fechas</div>
        <p class="text-overline q-mb-none">periods-store.js</p>
      </q-card-section>
      <q-card-section>
        <div>selectedPeriods:</div>
        <pre class="debug-pre">{{ storePeriods.selectedPeriods }}</pre>
        <q-btn
          color="negative"
          label="ELIMINAR ESTOS"
          @click="eliminarDatosLocales('periods')"
          class="shadow-10"
        />
      </q-card-section>
    </q-card>

    <!-- Card: Acomodaciones -->
    <q-card class="q-mb-md">
      <q-card-section class="bg-primary text-white">
        <div class="text-h6">Acomodaciones</div>
        <p class="text-overline q-mb-none">accos-store.js</p>
      </q-card-section>
      <q-card-section>
        <div>selectedAccos:</div>
        <pre class="debug-pre">{{ storeAccos.selectedAccos }}</pre>
        <q-btn
          color="negative"
          label="ELIMINAR ESTOS"
          @click="eliminarDatosLocales('accos')"
          class="shadow-10"
        />
      </q-card-section>
    </q-card>

    <!-- Card: Contratos -->
    <q-card class="q-mb-md">
      <q-card-section class="bg-primary text-white">
        <div class="text-h6">Contratos</div>
        <p class="text-overline q-mb-none">contracts-store.js</p>
      </q-card-section>
      <q-card-section>
        <div>selectedContracts:</div>
        <pre class="debug-pre">{{ storeContracts.selectedContracts }}</pre>
        <q-btn
          color="negative"
          label="ELIMINAR ESTOS"
          @click="eliminarDatosLocales('contracts')"
          class="shadow-10"
        />
      </q-card-section>
    </q-card>

    <!-- Card: Tarifas -->
    <q-card class="q-mb-md">
      <q-card-section class="bg-primary text-white">
        <div class="text-h6">Tarifas</div>
        <p class="text-overline q-mb-none">fees-store.js</p>
      </q-card-section>
      <q-card-section>
        <div>selectedFees:</div>
        <pre class="debug-pre">{{ storeFees.selectedFees }}</pre>
        <q-btn
          color="negative"
          label="ELIMINAR ESTOS"
          @click="eliminarDatosLocales('fees')"
          class="shadow-10"
        />
      </q-card-section>
    </q-card>

    <!-- Card: Procesos -->
    <q-card class="q-mb-md">
      <q-card-section class="bg-primary text-white">
        <div class="text-h6">Procesos</div>
        <p class="text-overline q-mb-none">processes-store.js</p>
      </q-card-section>
      <q-card-section>
        <div>selectedProcesses:</div>
        <pre class="debug-pre">{{ storeProcesses.selectedProcesses }}</pre>
        <q-btn
          color="negative"
          label="ELIMINAR ESTOS"
          @click="eliminarDatosLocales('processes')"
          class="shadow-10"
        />
      </q-card-section>
    </q-card>

    <!-- Card: Email -->
    <q-card class="q-mb-md">
      <q-card-section class="bg-primary text-white">
        <div class="text-h6">Email</div>
        <p class="text-overline q-mb-none">emails-store.js</p>
      </q-card-section>
      <q-card-section>
        <div>infoExtra:</div>
        <pre class="debug-pre">{{ storeEmails.infoExtra }}</pre>
        <div>orderBuildingInfoExtra:</div>
        <pre class="debug-pre">{{ storeEmails.originalInfoExtra }}</pre>
        <div>agencyInfoExtra:</div>
        <pre class="debug-pre">{{ storeEmails.agencyInfoExtra }}</pre>
        <div>agencyBCC:</div>
        <pre class="debug-pre">{{ storeEmails.agencyBCC }}</pre>
        <q-btn
          color="negative"
          label="ELIMINAR ESTOS"
          @click="eliminarDatosLocales('emails')"
          class="shadow-10"
        />
      </q-card-section>
    </q-card>

    <!-- Card: Acciones -->
    <q-card class="q-mb-md text-primary">
      <q-card-section class="bg-primary text-white">
        <div class="text-h6">Acciones</div>
        <p class="text-overline q-mb-none">actions-store.js</p>
      </q-card-section>
      <q-card-section>
        <div>selectedActions:</div>
        <pre class="debug-pre text-secondary">{{
          storeActions.selectedActions
        }}</pre>
        <q-btn
          color="negative"
          label="ELIMINAR ESTOS"
          @click="eliminarDatosLocales('actions')"
          class="shadow-10"
        />
      </q-card-section>
    </q-card>
  </div>

  <div v-else class="q-pa-md text-primary">
    <div class="bg-transparent">
      <q-card class="q-pa-md">
        <q-list bordered>
          <q-item>
            <q-item-section class="text-primary">
              <q-btn @click="irPaso(1)" align="left" flat dense link
                >1. Hotel:</q-btn
              >
            </q-item-section>
            <q-item-section class="store-text">
              {{ storeBuildings.selectedBuilding?.name || "XX" }}
            </q-item-section>
          </q-item>

          <q-item>
            <q-item-section class="text-primary">
              <q-btn @click="irPaso(2)" align="left" flat dense link
                >2. Grupo:</q-btn
              >
            </q-item-section>
            <q-item-section class="store-text">
              <span v-if="storeGroups.selectedGroups.length === 0"
                >Ninguno</span
              >
              <span v-else>
                {{ storeGroups.selectedGroups.length === 1 ? "" : "" }}
                {{ storeGroups.selectedGroups.map((g) => g.origin).join(", ") }}
              </span>
            </q-item-section>
          </q-item>

          <q-item>
            <q-item-section class="text-primary">
              <q-btn @click="irPaso(3)" align="left" flat dense link
                >3. Fechas:</q-btn
              >
            </q-item-section>
            <q-item-section class="store-text">
              <q-list>
                <q-item
                  v-for="(x, index) in storePeriods.selectedPeriods"
                  :key="index"
                >
                  <q-item-section>
                    Del {{ x.dates.from.split("/")[2] || "XX" }}/
                    {{ x.dates.from.split("/")[1] || "XX" }} al
                    {{ x.dates.to.split("/")[2] || "XX" }}/
                    {{ x.dates.to.split("/")[1] || "XX" }}/
                    {{ x.dates.to.split("/")[0] || "XXXX" }}
                  </q-item-section>
                </q-item>
              </q-list>
            </q-item-section>
          </q-item>

          <q-item>
            <q-item-section class="text-primary">
              <q-btn @click="irPaso(4)" align="left" flat dense link
                >4. Acomodaciones:</q-btn
              >
            </q-item-section>
            <q-item-section class="store-text">
              {{
                uniqueAccos(storeAccos?.selectedAccos)
                  .map((a) =>
                    a.origin.toLowerCase() === "backnet"
                      ? a.description
                      : a.name
                  )
                  .join(", ") || "N/A"
              }}
            </q-item-section>
          </q-item>

          <q-item>
            <q-item-section class="text-primary">
              <q-btn @click="irPaso(5)" align="left" flat dense
                >5. Contratos:</q-btn
              >
            </q-item-section>
            <q-item-section class="store-text">
              {{
                storeContracts?.selectedContracts
                  .map((c) => c.contract_name)
                  .join(", ") || "N/A"
              }}
            </q-item-section>
          </q-item>

          <q-item>
            <q-item-section class="text-primary">
              <q-btn @click="irPaso(6)" align="left" flat dense link
                >6. Tarifas:</q-btn
              >
            </q-item-section>
            <q-item-section class="store-text">
              {{
                uniqueFees(storeFees?.selectedFees)
                  .map(
                    (aj) =>
                      aj.fee_id + " - " + aj.fee_name + "(" + aj.origin + ")"
                  )
                  .join(", ")
              }}
            </q-item-section>
          </q-item>

          <q-item>
            <q-item-section class="text-primary">
              <q-btn @click="irPaso(7)" align="left" flat dense link
                >7. Procesos:</q-btn
              >
            </q-item-section>
            <q-item-section class="store-text">
              {{
                storeProcesses?.selectedProcesses
                  .map((p) => p.process_name)
                  .join(", ")
              }}
            </q-item-section>
          </q-item>

          <q-item>
            <q-item-section class="text-primary">
              <q-btn @click="irPaso(8)" align="left" flat dense link
                >8. Acciones:</q-btn
              >
            </q-item-section>
            <q-item-section class="store-text">
              {{ storeActions?.selectedActions.label }}
            </q-item-section>
          </q-item>
        </q-list>
      </q-card>
    </div>
  </div>
</template>

<style scoped>
.debug-pre {
  max-height: 250px;
  overflow-y: auto;
  overflow-x: auto;
}

/* Forzar el texto de los stores a negro en la sección de Revisión */
.store-text {
  color: #000 !important;
}
</style>
