<script setup>
import { computed, ref, watch, onMounted } from "vue"; // Añadimos watch y onMounted
import { useRouter } from "vue-router";
import { useQuasar, Dialog, Notify } from "quasar"; // Notify ya está bien
import AuthService from "src/services/AuthService";
import { useMonitorStore } from "src/stores/monitor-store";
import useGlobalStore from "src/stores/global-store";

const router = useRouter();
const $q = useQuasar();
const monitorStore = useMonitorStore();
const globalStore = useGlobalStore();

const isAuthenticated = computed(() => AuthService.isAuthenticated());
const logoutLoading = ref(false);
const descriptionDialog = ref(false);
const infoDialog = ref(false);

const officeMap = {
  'PMI': 1,
  'AGP': 2,
  'IBZ': 3
};

// Nuevas variables y funciones del GlobalMenuComponent
const loading = ref(false);
const fuenteAccesible = ref(false);

const toggleDarkMode = () => {
  globalStore.toggleDarkMode();
};

const openDoc = () => {
  // Ruta al archivo PDF en la carpeta public
  const pdfUrl = '/documents/Manual_usuario_Stopsales.pdf';
  
  // Crear un enlace temporal para descargar el archivo
  const link = document.createElement('a');
  link.href = pdfUrl;
  link.download = 'Manual_usuario_Stopsales.pdf'; // Nombre del archivo que se descargará
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Notificación opcional
  Notify.create({
    message: 'Descarga del Manual de Uso iniciada',
    type: 'positive',
    position: 'top'
  });
};

const appName = 'Aplicación Sidetours';

// Watch para la fuente accesible
watch(fuenteAccesible, (nuevo) => {
  if (nuevo) {
    document.body.style.fontFamily = 'Dyslexic';
  } else {
    document.body.style.fontFamily = 'Inclusive';
  }
  globalStore.setDyslexiaMode(nuevo);
});

// onMounted para inicializar valores
onMounted(() => {
  globalStore.setSavedDarkMode();
  fuenteAccesible.value = globalStore.dyslexiaMode;
});

// Funciones existentes del MainLayout
const handleCrisisClick = () => {
  // Verifica que monitorData.data sea un array
  if (!Array.isArray(monitorStore.monitorData.data)) {
    console.warn('monitorData.data no es un array:', monitorStore.monitorData.data);
    $q.notify({
      type: 'negative',
      message: 'No se pueden pausar los lotes en este momento. Intenta de nuevo.',
      position: 'center'
    });
    return;
  }

  // Obtener office_group_id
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

  // Filtrar lotes por usuario y oficina
  const userBatches = monitorStore.monitorData.data.filter(
    batch => batch.username === globalStore.globalUser.name && batch.office_group_id === officeGroupId
  );
  const hasSendingProcesses = userBatches.some(batch =>
    batch.batch_processes?.some(proc => proc.state_id === 1)
  );

  if (!hasSendingProcesses) {
    $q.notify({
      type: 'warning',
      message: 'Revise los lotes en la ventana de Monitor',
      position: 'center'
    });
    return;
  }

  Dialog.create({
    title: 'Confirmar acción',
    message: '¿Quieres pausar todos los envíos?',
    cancel: { label: 'Cancelar', color: 'negative', flat: true },
    ok: { label: 'OK', color: 'warning' },
    persistent: true
  }).onOk(() => {
    pauseAllProcesses(officeGroupId);
  });
};

const pauseAllProcesses = async (officeGroupId) => { 
  await monitorStore.pauseAllSendingProcesses($q, globalStore.globalUser.name, officeGroupId);
};

const menuCards = [
  {
    label: "Modificar estados",
    icon: "add_box",
    action: () => router.push("/stopsales"),
  },
  {
    label: "Informes",
    icon: "assessment",
    action: () => router.push("/reports"),
  },
  {
    label: "Monitor",
    icon: "monitor",
    action: () => router.push("/monitor")
  },
  {
    label: "Crisis",
    icon: "crisis_alert",
    action: handleCrisisClick,
  },
  {
    label: "Ajustes",
    icon: "settings",
    action: () => {}, 
  },
];

function goToSalesStops() {
  router.push("/stopsales");
}

function showInfoProject() {
  infoDialog.value = true;
}

function showProjectDescription() {
  infoDialog.value = false;
  descriptionDialog.value = true;
}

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
  <q-layout view="lHh Lpr lFf">
    <q-header>
      <q-toolbar>
        <q-toolbar-title class="row items-center">
          <div class="logo-container">
            <img
              alt="Quasar logo"
              src="~assets/icon.png"
              style="width: 40px; height: 40px;"
            />
          </div>
          STOP SALES 2.0
        </q-toolbar-title>

        <!-- Botón para Paros de Venta -->
        <!-- <q-btn
          v-if="isAuthenticated"
          label="Paros de venta"
          color="secondary"
          @click="goToSalesStops"
          class="q-mr-sm"
        /> -->

        <!--info-->
        <q-btn
          v-if="isAuthenticated"
          icon="info"
          color="yellow-10"
          @click="showInfoProject"
          class="q-mr-sm"
        />

        <!-- Botón de cerrar sesión -->
        <q-btn
          v-if="isAuthenticated"
          icon="logout"
          color="negative"
          @click="logout"
          :loading="logoutLoading"
          class="q-mr-sm"
        />
      </q-toolbar>
    </q-header>

    <q-page-container class="full-height" v-if="isAuthenticated">
      <div v-if="isAuthenticated" class="menu-container">
        <div class="menu-grid">
          <q-card
            v-for="(card, index) in menuCards"
            :key="index"
            @click="card.label !== 'Ajustes' ? card.action() : null"
            class="menu-card"
            flat
            bordered
          >
            <q-card-section class="card-content">
              <div class="text-center">
                <q-icon :name="card.icon" size="3rem" class="q-mb-md" />
                <div class="text-h6 text-center">{{ card.label }}</div>
                <!-- Menú para el botón Ajustes -->
                <q-menu v-if="card.label === 'Ajustes'" max-width="55rem">
                  <div class="row no-wrap q-pa-md">
                    <div class="col">
                      <div class="text-h6"><b>{{ appName }}</b></div>
                      <q-list>
                        <q-item v-close-popup clickable @click="openDoc">
                          <q-item-section>
                            <q-item-label>
                              <q-icon name="description" />
                              Manual de Uso
                            </q-item-label>
                          </q-item-section>
                        </q-item>
                      </q-list>
                    </div>

                    <q-separator vertical inset class="q-mx-md" />
                    <div class="col" style="width:500px !important;">
                      <div class="text-h6">Opciones de Accesibilidad</div>
                      <q-list>
                        <q-item>
                          <q-toggle checked-icon="check" @click="toggleDarkMode" dense v-model="globalStore.darkMode"
                            label="Modo Oscuro" />
                        </q-item>
                        <q-item>
                          <q-toggle checked-icon="check" dense v-model="fuenteAccesible" label="Fuente para la Dislexia" />
                        </q-item>
                      </q-list>
                    </div>
                  </div>
                </q-menu>
              </div>
            </q-card-section>
          </q-card>
        </div>
      </div>

      <!-- Diálogo de Información del Proyecto -->
      <q-dialog v-model="infoDialog">
        <q-card class="q-pa-md">
          <q-card-section>
            <h4>Información del Proyecto</h4>
            <p>Versión: 2.0.0</p>

            <h5>Desarrolladores implicados:</h5>
            <ul style="list-style: none; padding: 0">
              <li>🚀 Volkan C. (Supervisor & Software Engineer)</li>
              <li>💻 Vincent O. (Frontend & Backend Developer)</li>
              <li>💻 Sergio R. (Frontend Developer)</li>
              <li>🛠️ Ian M. (Nova & Backend Developer)</li>
            </ul>
          </q-card-section>

          <!-- Botón de Descripción -->
          <q-card-actions align="center">
            <q-btn
              color="orange"
              label="Descripción del proyecto"
              icon="info"
              @click="showProjectDescription"
            />
          </q-card-actions>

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

      <!-- Diálogo de Descripción del Proyecto -->
      <q-dialog v-model="descriptionDialog">
        <q-card class="q-pa-md">
          <q-card-section>
            <h4>Descripción del Proyecto</h4>

            <p>
              Esta aplicación permite la
              <strong>gestión centralizada</strong> de los
              <strong>paros de venta</strong> y <strong>aperturas</strong> de
              los sistemas <strong>Backnet</strong> y <strong>AS400</strong>.
              Los usuarios pueden
              <strong>crear, modificar, monitorear y cerrar</strong>
              tanto paros de venta como aperturas, brindando un control total
              sobre la disponibilidad de productos en estas plataformas.
            </p>

            <p>
              La aplicación sigue una <strong>arquitectura por capas</strong>,
              separada en las capas de <strong>infraestructura</strong>,
              <strong>negocio</strong> y <strong>aplicación</strong>. Esta
              organización permite mayor escalabilidad, facilidad de
              mantenimiento y separación de responsabilidades. Los paros de
              venta y aperturas están directamente vinculados con la
              disponibilidad de los productos, afectando la visibilidad de los
              mismos en las plataformas de venta de forma automática.
            </p>

            <p>
              La aplicación unifica la gestión de <strong>Backnet</strong> y
              <strong>AS400</strong>, dos sistemas con flujos de trabajo
              independientes, bajo una sola interfaz, permitiendo a los usuarios
              realizar acciones de forma simultánea en ambos sistemas. La
              sincronización de la información se realiza en
              <strong>tiempo real</strong> a través de servicios y APIs,
              asegurando la coherencia de los datos y la actualización inmediata
              de los cambios.
            </p>

            <p>
              Cada acción realizada en la aplicación se registra mediante
              <strong>logs de auditoría</strong>, permitiendo la trazabilidad de
              todas las operaciones. Los logs de cada sistema (Backnet y AS400)
              se almacenan de forma separada, facilitando su consulta y análisis
              en caso de auditorías o revisiones de seguridad.
            </p>

            <h4>Principales funcionalidades de la aplicación</h4>
            <ul>
              <li>
                🚀 <strong>Gestión de paros de venta</strong>: Creación,
                modificación y cierre de paros de venta para controlar la
                disponibilidad de productos.
              </li>
              <li>
                💡 <strong>Gestión de aperturas</strong>: Reactivación de la
                disponibilidad de productos previamente bloqueados mediante la
                creación, modificación y cierre de aperturas.
              </li>
              <li>
                ⚙️ <strong>Integración con Backnet y AS400</strong>:
                Sincronización en tiempo real para que los cambios aplicados
                afecten a ambos sistemas de forma automática.
              </li>
              <li>
                📊 <strong>Seguimiento y auditoría</strong>: Registro de todas
                las acciones realizadas por los usuarios, permitiendo la
                trazabilidad completa de los cambios.
              </li>
              <li>
                🔐 <strong>Control de acceso</strong>: Los usuarios deben
                autenticarse para acceder a la aplicación, asegurando la
                seguridad y privacidad de la información.
              </li>
            </ul>

            <h4>Flujo de Trabajo: Cómo realizar un paro o una apertura</h4>

            <ol>
              <li>
                <strong>Acceso a la aplicación</strong>: El usuario inicia
                sesión mediante sus credenciales. Si la autenticación es
                correcta, accede a la interfaz principal.
              </li>

              <li>
                <strong>Selección del sistema</strong>: El usuario elige si
                desea gestionar un paro o una apertura para Backnet, AS400 o
                ambos sistemas de forma simultánea.
              </li>

              <li>
                <strong>Selección del producto</strong>: El usuario selecciona
                el producto que desea gestionar. Puede buscar el producto por
                nombre, código o cualquier otro identificador relevante.
              </li>

              <li>
                <strong>Definición del tipo de operación</strong>: El usuario
                elige si quiere crear, modificar o cerrar un paro o apertura.
                <ul>
                  <li>
                    🔴 <strong>Paro de venta</strong>: Se define un intervalo de
                    fechas donde el producto no estará disponible.
                  </li>
                  <li>
                    🟢 <strong>Apertura</strong>: Se reactiva la disponibilidad
                    de un producto previamente bloqueado.
                  </li>
                </ul>
              </li>

              <li>
                <strong>Ingreso de los parámetros de la operación</strong>:
                <ul>
                  <li>
                    📅 Fechas de inicio y fin (para definir el intervalo de la
                    operación).
                  </li>
                  <li>
                    📦 Productos o elementos afectados (pueden ser varios
                    productos al mismo tiempo).
                  </li>
                  <li>
                    ✍️ Comentarios o notas opcionales (para facilitar la
                    trazabilidad del proceso).
                  </li>
                </ul>
              </li>

              <li>
                <strong>Confirmación y ejecución</strong>: El usuario confirma
                la operación. La aplicación se encarga de enviar la solicitud a
                los sistemas Backnet y AS400, garantizando la sincronización en
                tiempo real.
              </li>

              <li>
                <strong>Monitoreo y trazabilidad</strong>: La aplicación muestra
                un resumen de la operación realizada e informa sobre el estado
                de cada sistema. Se pueden visualizar los logs de auditoría para
                verificar las acciones realizadas.
              </li>

              <li>
                <strong>Notificación de éxito o error</strong>: La aplicación
                notifica al usuario si la operación fue completada con éxito o
                si se produjo algún error. En caso de error, se muestra una
                descripción para facilitar su corrección.
              </li>
            </ol>

            <h4>Aspectos Técnicos</h4>

            <p>
              La aplicación sigue una
              <strong>arquitectura por capas</strong> que separa la
              funcionalidad en tres niveles: <strong>infraestructura</strong>,
              <strong>negocio</strong> y <strong>aplicación</strong>. Esta
              separación permite una <strong>escalabilidad eficiente</strong>
              y facilita el mantenimiento, ya que cada capa tiene una
              responsabilidad clara y definida.
            </p>

            <p>
              La conexión con <strong>Backnet</strong> y
              <strong>AS400</strong> se gestiona mediante
              <strong>APIs y servicios web</strong>, lo que permite la
              sincronización de las operaciones en <strong>tiempo real</strong>.
              La información se actualiza de forma automática en ambos sistemas,
              garantizando la coherencia de los datos en todo momento.
            </p>

            <p>
              Los <strong>logs de auditoría</strong> almacenan cada acción
              realizada por los usuarios, incluyendo información sobre
              <strong>quién hizo la acción</strong>,
              <strong>qué acción realizó</strong>,
              <strong>cuándo la hizo</strong> y
              <strong>cuál fue el resultado</strong>. Esto permite la
              <strong>trazabilidad completa</strong> y facilita el análisis
              posterior de cualquier operación realizada en la plataforma.
            </p>

            <h4>Aspectos técnicos clave de la aplicación</h4>
            <ul>
              <li>
                📡 <strong>Conexión a Backnet y AS400</strong>: La aplicación se
                conecta con ambos sistemas mediante
                <strong>APIs RESTful</strong> que permiten enviar y recibir
                datos de forma segura y en tiempo real.
              </li>
              <li>
                ⚙️ <strong>Arquitectura por Capas</strong>: Las capas de
                <strong>infraestructura</strong>, <strong>negocio</strong> y
                <strong>aplicación</strong> están claramente definidas,
                garantizando la separación de responsabilidades.
              </li>
              <li>
                🗃️ <strong>Gestión de Logs</strong>: Cada acción realizada se
                registra de forma
                <strong>separada para cada sistema</strong> (Backnet y AS400),
                facilitando la auditoría de las operaciones.
              </li>
              <li>
                🔐 <strong>Control de Acceso</strong>: Solo los usuarios
                autenticados pueden acceder a la aplicación y realizar
                operaciones, garantizando la seguridad de la información.
              </li>
              <li>
                🚀 <strong>Escalabilidad</strong>: La aplicación está diseñada
                para <strong>soportar múltiples usuarios concurrentes</strong> y
                la sincronización en tiempo real con Backnet y AS400.
              </li>
              <li>
                📊 <strong>Auditoría Completa</strong>: La aplicación registra
                las acciones de los usuarios en un
                <strong>log de auditoría</strong>, facilitando la trazabilidad
                de los cambios realizados.
              </li>
              <li>
                ⚠️ <strong>Manejo de Errores</strong>: Se manejan errores de
                conexión y operaciones fallidas mediante
                <strong>reintentos automáticos</strong> y la generación de logs
                de errores específicos.
              </li>
            </ul>

            <p>
              En conclusión, esta aplicación de
              <strong>gestión de paros de venta y aperturas</strong> proporciona
              una solución eficiente, segura y escalable para gestionar la
              disponibilidad de productos en <strong>Backnet</strong> y
              <strong>AS400</strong>.
            </p>
          </q-card-section>

          <q-card-actions align="right">
            <q-btn
              flat
              color="primary"
              label="Cerrar"
              @click="descriptionDialog = false"
            />
          </q-card-actions>
        </q-card>
      </q-dialog>
    </q-page-container>

    <q-page-container>
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<style scoped>
.q-page-container:first-child {
  min-height: calc(100vh - 50px); /* Resta la altura del header */
  display: flex;
  justify-content: center; /* Centrado horizontal */
  align-items: flex-start; /* Alinea al inicio verticalmente */
}

.q-page-container:last-child {
  display: flex;
  justify-content: center;
  align-items: flex-start;
  min-height: 0; /* Evita que el segundo contenedor añada altura extra */
}

.menu-container {
  width: 100%;
  max-width: 1300px;
  padding: 80px 20px; /* Más padding-top para bajar las QCards */
  margin: 40px auto; /* Centra el contenedor horizontalmente */
  display: flex;
  justify-content: center; /* Asegura centrado del contenido */
}

.menu-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 30px;
  width: 100%;
  max-width: 1200px; /* Limita el ancho del grid para mejor control */
  justify-content: center; /* Centra las columnas del grid */
  justify-items: center; /* Centra las tarjetas dentro de las celdas del grid */
}

.menu-card {
  aspect-ratio: 1 / 1;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: transform 0.3s ease;
  width: 100%;
  max-width: 250px; /* Asegura que las tarjetas no se estiren demasiado */
}

.menu-card:hover {
  transform: scale(1.05);
}

.card-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  width: 100%;
  height: 100%;
}

.logo-container {
  width: 50px;
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 10px;
}
</style>