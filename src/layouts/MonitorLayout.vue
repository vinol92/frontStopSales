<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar, Dialog } from 'quasar';
import { useMonitorStore } from 'src/stores/monitor-store';
import useGlobalStore from 'src/stores/global-store';
import AuthService from 'src/services/AuthService';

const router = useRouter();
const $q = useQuasar();
const monitorStore = useMonitorStore();
const globalStore = useGlobalStore();
const logoutLoading = ref(false);
const infoDialog = ref(false); // Nueva variable para el diálogo de información

const officeMap = {
  'PMI': 1,
  'AGP': 2,
  'IBZ': 3
};

const handleBack = () => {
  router.push('/');
};

const handleCrisisClick = () => {
  if (!Array.isArray(monitorStore.monitorData.data)) {
    console.warn('monitorData.data no es un array:', monitorStore.monitorData.data);
    $q.notify({
      type: 'negative',
      message: 'No se pueden pausar los lotes en este momento. Intenta de nuevo.',
      position: 'center'
    });
    return;
  }

  const userOffice = globalStore.globalUser.user_office;
  const officeGroupId = officeMap[userOffice];
  if (!officeGroupId) {
    $q.notify({
      type: 'negative',
      message: 'No se pudo determinar la oficina del usuario.',
      position: 'center'
    });
    return;
  }

  const userBatches = monitorStore.monitorData.data.filter(
    batch => batch.username === globalStore.globalUser.name && batch.office_group_id === officeGroupId
  );
  const hasSendingProcesses = userBatches.some(batch =>
    batch.batch_processes?.some(proc => proc.state_id === 1)
  );

  if (!hasSendingProcesses) {
    $q.notify({
      type: 'warning',
      message: 'No hay lotes para pausar en esta oficina.',
      position: 'center'
    });
    return;
  }

  Dialog.create({
    title: 'Confirmar acción',
    message: '¿Quieres pausar todos los envíos de la oficina actual?',
    cancel: { label: 'Cancelar', color: 'negative', flat: true },
    ok: { label: 'OK', color: 'warning' },
    persistent: true
  }).onOk(() => {
    pauseAllProcesses(officeGroupId);
  });
};

const pauseAllProcesses = async (officeGroupId) => {
  await monitorStore.pauseAllSendingProcesses($q, globalStore.globalUser.name, officeGroupId);
  await monitorStore.fetchMonitorData($q, { page: 1, perPage: 20 });
};

const goToModifyStates = () => {
  router.push('/stopsales');
};

const goToReports = () => {
  router.push('/reports'); // Nueva función para navegar a Informes
};

const showInfoProject = () => {
  infoDialog.value = true; // Nueva función para abrir el diálogo de información
};

async function logout() {
  try {
    logoutLoading.value = true;
    await AuthService.logout();
    router.push('/login');
    $q.notify({ type: 'positive', message: 'Sesión cerrada correctamente' });
  } catch (error) {
    $q.notify({ type: 'negative', message: error });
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
          <q-btn flat icon="arrow_back_ios" @click="handleBack" label="VOLVER">
            <q-tooltip>Regresa a la página Principal</q-tooltip>
          </q-btn>
          <q-breadcrumbs-el>
            <q-icon name="monitor"></q-icon>
            Monitor de Batches
          </q-breadcrumbs-el>
        </q-breadcrumbs>
        <q-space />
        
        <!-- Botón Modificar Estados -->
        <q-btn 
          icon="add_box" 
          color="secondary"
          push 
          @click="goToModifyStates"
          class="q-mr-sm"
        >
          <q-tooltip>Ir a Modificar Estados</q-tooltip>
        </q-btn>

        <!-- Botón Informes (nuevo) -->
        <q-btn 
          icon="assessment"
          color="secondary"
          push 
          @click="goToReports"
          class="q-mr-sm"
        >
          <q-tooltip>Ir a Informes</q-tooltip>
        </q-btn>

        <!-- Botón Información (nuevo) -->
        <q-btn
          icon="info"
          color="yellow-10"
          push
          @click="showInfoProject"
          class="q-mr-sm"
        >
          <q-tooltip>Información de Monitor</q-tooltip>
        </q-btn>

        <!-- Botón Crisis -->
        <q-btn 
          icon="crisis_alert" 
          class="q-mr-sm"
          color="warning"
          label="Crisis" 
          push 
          @click="handleCrisisClick"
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
      <!-- Diálogo de Información -->
      <q-dialog v-model="infoDialog">
        <q-card class="q-pa-md">
         <q-card-section>
  <h5 class="q-mb-md">Guía rápida de Monitor</h5>
  <!-- Descripción -->
  <p class="q-mb-md">
    La sección de <strong>Monitor</strong> muestra los lotes realizados, filtrados por oficina y sus estados. Aquí se presenta información general sobre los tipos de lotes enviados a los paros automáticos, que pueden dirigirse a los orígenes <strong>AS400</strong>, <strong>Backnet</strong>, <strong>envío de email</strong> o <strong>Schausinland</strong>. Cada lote se representa con colores indicativos que reflejan su estado actual.
  </p>

  <!-- Tutorial -->
  <h6 class="q-mb-md">Tutorial básico</h6>
  <ol>
    <li class="q-mb-md">
      <p><strong>Filtrado de paros</strong>: </p>
      <ul>
        <li class="q-mb-sm">Al inicio, encontrarás un desplegable con las opciones "Paros de:" y "Toda la oficina". Por defecto, se cargan los paros realizados por la oficina seleccionada, pero puedes filtrarlos por usuario específico.</li>
        <li class="q-mb-sm">Junto al desplegable, hay un icono de lupa que, al pulsarlo, despliega un formulario para filtrar por diferentes campos.</li>
        <li class="q-mb-sm">El campo <strong>Origen</strong> se refiere al proceso de paro automático, que puede ser <strong>Backnet</strong>, <strong>AS400</strong>, <strong>envío de email</strong> o <strong>Schausinland</strong>.</li>
        <li class="q-mb-sm">El filtrado por <strong>fechas</strong> se refiere a la fecha en la que <strong>se realizó el paro de ventas</strong>, no a la fecha en que el paro está activo.</li>
      </ul>
    </li>
    <li class="q-mb-md">
      <p><strong>Botón de Crisis</strong>: </p>
      <ul>
        <li class="q-mb-sm">Ubicado en la esquina superior derecha, el botón <strong>Crisis</strong> (en color amarillo) permite pausar todos los procesos en estado <strong>"En envíos"</strong> (color azul). Al activarlo, estos procesos se detienen y no se procesan en los paros automáticos durante al menos 10 minutos.</li>
        <li class="q-mb-sm">Tras pulsar el botón, aparecen dos opciones:
          <ul>
            <li><strong>Continuar envíos</strong>: Reactiva los procesos pausados, devolviéndolos a su estado inicial para que se procesen nuevamente en los paros automáticos.</li>
            <li><strong>Cancelar envío</strong>: Permite seleccionar registros en estado <strong>"Pausado"</strong> para cancelarlos. Al cancelar un proceso, se cancela el lote completo, requiriendo repetir el proceso desde el inicio para realizar el paro de ventas.</li>
          </ul>
        </li>
        <li class="q-mb-sm">Si no se selecciona <strong>Continuar envíos</strong>, los procesos pausados se reactivarán automáticamente tras 10 minutos.</li>
      </ul>
    </li>
    <li class="q-mb-md">
      <p><strong>Tabla de Monitor</strong>: </p>
      <ul>
        <li class="q-mb-sm">Cada lote puede contener hasta <strong>cuatro registros</strong> por fecha, correspondientes a los paros en <strong>AS400</strong>, <strong>Backnet</strong>, <strong>envío de email</strong> y <strong>Schausinland</strong>.</li>
        <li class="q-mb-sm">En la columna <strong>Acomodaciones</strong>, para el registro de <strong>envío de email</strong>, se muestra el número de agencias o emails generados.</li>
        <li class="q-mb-sm">En la columna <strong>More Info</strong>, un icono permite acceder a información detallada del paro para cada origen:
          <ul>
            <li>Para <strong>Backnet</strong> y <strong>AS400</strong>, se muestra un listado de contratos, costes, contratos de venta/fees y las agencias afectadas por el paro.</li>
            <li>Para <strong>envío de email</strong>, se presenta un listado de los emails generados.</li>
            <li>Para <strong>Schausinland</strong>, se muestra un mensaje con el proceso realizado y detalles del paro.</li>
          </ul>
        </li>
      </ul>
    </li>
  </ol>
</q-card-section>
          <q-card-actions align="right">
            <q-btn
              flat
              color="primary"
              label="Cerrar"
              @click="infoDialog = false"
            />
          </q-card-actions>
        </q-card>
      </q-dialog>
    </q-page-container>
  </q-layout>
</template>