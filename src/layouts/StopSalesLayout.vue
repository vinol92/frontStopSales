<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import { useQuasar, Dialog } from "quasar";
import GlobalSeeStoresComponent from "src/components/Global/GlobalSeeStoresComponent.vue";
import GlobalStepperComponent from "src/components/Global/GlobalStepperComponent.vue";
import useStepperStore from "src/stores/stepper-store";
import useBuildingsStore from "src/stores/buildings-store";
import useGroupsStore from "src/stores/groups-store";
import usePeriodsStore from "src/stores/periods-store";
import useGlobalStore from "src/stores/global-store";
import { useMonitorStore } from "src/stores/monitor-store"; // Añadimos monitor-store
import AuthService from "src/services/AuthService"; // Añadimos AuthService para logout
import { useFeesStore } from "src/stores/fees-store";
import { useEmailsStore } from "src/stores/emails-store";
import { useAgencyStore } from "src/stores/agency-store";

const storeFees = useFeesStore();
const storeEmails = useEmailsStore();
const storeAgency = useAgencyStore();

const store = useStepperStore();
const storeBuildings = useBuildingsStore();
const storeGroups = useGroupsStore();
const storePeriods = usePeriodsStore();
const globalStore = useGlobalStore();
const monitorStore = useMonitorStore(); // Instanciamos monitor-store
const router = useRouter();
const $q = useQuasar();

const drawer = ref(false);
const logoutLoading = ref(false); // Para el estado de carga del logout

const eliminarDatosLocales = (dataKeys) => {
  dataKeys.forEach((key) => {
    localStorage.removeItem(key);
    console.log(`Datos eliminados para: ${key}`);
  });

  storeBuildings.resetSelectedBuilding();
  storeGroups.resetSelectedGroups();
  storePeriods.resetSelectedPeriods();
  storeFees.resetSelectedFees();
  storeAgency.resetSelectedAgencies();
  storeEmails.resetEmails();
};

const handleBack = () => {
  eliminarDatosLocales(["buildingData", "groupData", "periodData"]);
  store.step = 1;
  document.documentElement.style.setProperty("--q-primary", "#dc002e");
  store.setActionColor("#dc002e");
};

// Nueva función para ir a Monitor
const goToMonitor = () => {
  router.push("/monitor");
};

// Función para Crisis (copiada de MonitorLayout)
const handleCrisisClick = () => {
  const userBatches = monitorStore.monitorData.filter(
    (batch) => batch.username === globalStore.globalUser.name
  );
  const hasSendingProcesses = userBatches.some((batch) =>
    batch.batch_processes?.some((proc) => proc.state_id === 1)
  );

  if (!hasSendingProcesses) {
    $q.notify({
      type: "warning",
      message: "Revise los lotes en Monitor",
      position: "center",
    });
    return;
  }

  Dialog.create({
    title: "Confirmar acción",
    message: "¿Quieres pausar todos los envíos?",
    cancel: { label: "Cancelar", color: "negative", flat: true },
    ok: { label: "OK", color: "warning" },
    persistent: true,
  }).onOk(() => {
    pauseAllProcesses();
  });
};

const pauseAllProcesses = async () => {
  await monitorStore.pauseAllSendingProcesses($q, globalStore.globalUser.name);
};

// Función de logout (copiada de MonitorLayout)
async function logout() {
  try {
    logoutLoading.value = true;
    await AuthService.logout();
    router.push("/login");
    $q.notify({ type: "positive", message: "Sesión cerrada correctamente" });
  } catch (error) {
    $q.notify({ type: "negative", message: error });
  } finally {
    logoutLoading.value = false;
  }
}
</script>

<template>
  <q-layout view="hHr LpR lFr">
    <q-header bordered class="bg-primary text-white">
      <q-toolbar>
        <q-breadcrumbs>
          <q-btn
            flat
            icon="arrow_back_ios"
            @click="handleBack"
            label="VOLVER"
            to="/"
          >
            <q-tooltip class="text-body1 text-center"
              >Regresa a la página Principal</q-tooltip
            >
          </q-btn>
          <q-breadcrumbs-el>
            <q-icon name="add"></q-icon>
            Crear Paros de Venta
          </q-breadcrumbs-el>
        </q-breadcrumbs>
        <q-space />

        <!-- Botón Datos Inform. -->
        <q-btn
          v-if="
            globalStore.globalUser &&
            (globalStore.globalUser.id_department == 1 ||
              globalStore.globalUser.id_department == 7)
          "
          icon="terminal"
          class="q-mr-sm"
          color="info"
          label="Datos Inform."
          push
          @click="drawer = !drawer"
        >
          <q-tooltip class="bg-light-green-10 text-white">
            Abre el Panel de Datos Locales de la Aplicación. <br />
            Solamente Informática.
          </q-tooltip>
        </q-btn>

        <!-- Botón Monitor -->
        <q-btn
          icon="monitor"
          color="secondary"
          push
          @click="goToMonitor"
          class="q-mr-sm"
        >
          <q-tooltip>Ir a Monitor</q-tooltip>
        </q-btn>

        <!-- Botón Crisis -->
        <q-btn
          icon="crisis_alert"
          color="warning"
          label="Crisis"
          push
          @click="handleCrisisClick"
          class="q-mr-sm"
        >
          <q-tooltip class="bg-light-10 text-white">
            Pausar todos los envíos de procesos automáticos
          </q-tooltip>
        </q-btn>

        <!-- Botón Logout -->
        <q-btn
          icon="logout"
          color="negative"
          push
          @click="logout"
          :loading="logoutLoading"
        >
          <q-tooltip>Cerrar sesión</q-tooltip>
        </q-btn>
      </q-toolbar>
    </q-header>

    <q-page-container>
      <router-view />
      <GlobalStepperComponent></GlobalStepperComponent>
    </q-page-container>

    <q-drawer
      v-model="drawer"
      side="right"
      elevated
      class="bg-light-green-10 text-white"
    >
      <GlobalSeeStoresComponent
        mostrarDatosInformatica
      ></GlobalSeeStoresComponent>
    </q-drawer>
  </q-layout>
</template>
