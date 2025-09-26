<script setup>
import { ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useQuasar } from 'quasar';
import AuthService from 'src/services/AuthService';

const router = useRouter();
const route = useRoute(); // Para detectar la ruta actual, si necesitas personalizar el diálogo
const $q = useQuasar();
const logoutLoading = ref(false);
const infoDialog = ref(false); // Nueva variable para controlar el diálogo de información

const handleBack = () => {
  router.push('/');
};

const goToModifyStates = () => {
  router.push('/stopsales');
};

const goToMonitor = () => {
  router.push('/monitor');
};

// Nueva función para abrir el diálogo de información
const showInfoProject = () => {
  infoDialog.value = true;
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
            <q-icon name="assessment"></q-icon>
            Informes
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

        <!-- Botón Información (nuevo) -->
        <q-btn
          icon="info"
          color="yellow-10"
          push
          @click="showInfoProject"
          class="q-mr-sm"
        >
          <q-tooltip>Guía rápida</q-tooltip>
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
            <h5>Guía rápida de Informes</h5>
            <!-- Contenido del diálogo, esperando tus instrucciones -->
 <!-- Descripción -->
            
              <p>La sección de <strong>Informes</strong> permite generar tablas personalizadas con los datos de los cierres completados correctamente, filtrados por los campos necesarios.</p> 
              <p> Los usuarios pueden seleccionar qué columnas mostrar en la tabla y descargar los resultados en formato <strong>PDF</strong> o <strong>Excel</strong>. </p>
             <p> Solo se muestran los <strong>lotes que han finalizado con éxito</strong>, excluyendo aquellos fallidos o cancelados. Esta pestaña presenta todos los cierres generados por el programa, independientemente de la oficina o el usuario que los haya creado.</p>
            <p> En el futuro, se añadirá la funcionalidad de enviar los informes directamente por correo electrónico.</p>
            <!-- Tutorial -->
            <h6>Tutorial básico</h6>
            <ol>
              <li>
                <p><strong>Generar la tabla</strong>: Haz clic en el botón con el símbolo de lupa ("Generar tabla"). Esto desplegará un formulario con todos los campos disponibles de un cierre.</p>
              </li>
              
              <li>
                <strong>Filtrar y personalizar columnas</strong>: 
                <ul>
                  <li>Los <strong>checkbox</strong> a la izquierda de cada campo permiten ocultar o mostrar columnas en la tabla. Desmarcar un checkbox oculta la columna, pero no afecta al filtrado (por ejemplo, puedes buscar por ID de lote aunque no muestres la columna de ID).</li>
                  <br><li>Para filtrar por <strong>acomodación</strong>, <strong>contrato</strong>, <strong>fee</strong> o <strong>agencia</strong>, introduce los valores separados por comas (,).</li>
                  <br><li>Si filtras por un campo como agencia, la tabla mostrará solo los datos de esa agencia, incluso si el lote incluye cierres para otras agencias, permitiendo una visualización más precisa.</li>
                </ul>
              </li><br>
              <li>
                <p><strong>División de registros</strong>: Los datos se organizan por <strong>fechas</strong> y <strong>orígenes</strong> (Backnet y AS400). Si un cierre incluye múltiples fechas o ambos orígenes, se dividirá en registros separados, cada uno con los datos específicos del origen o la fecha correspondiente.</p>
              </li>
              <li>
                <strong>Descargar la tabla</strong>: Una vez configurada la tabla con los filtros y columnas deseados, haz clic en el botón "Descargar" para exportarla como:
                <ul>
                  <li><strong>PDF</strong>: Genera un documento que incluye el nombre del edificio, los contratos y costes de los registros filtrados, las fechas de inicio y fin correspondientes a los parámetros buscados, y las acomodaciones incluidas en los registros.</li>
                  <li><strong>Excel</strong>: Exporta la tabla en formato de hoja de cálculo para análisis adicional.</li>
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