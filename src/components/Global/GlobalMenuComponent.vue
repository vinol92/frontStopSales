<!-- <script setup>
import { onMounted, ref, watch } from 'vue';
import { Notify } from 'quasar';

import useGlobalStore from 'src/stores/global-store';
const store = useGlobalStore();

import GlobalStepperComponent from './GlobalStepperComponent.vue'; // Se queda por si acaso, pero no se usa
import GlobalSeeStoresComponent from './GlobalSeeStoresComponent.vue'; // No se usa, pero lo dejamos

const loading = ref(false);

const toggleDarkMode = () => {
  store.toggleDarkMode();
};

const openDoc = () => {
  Notify.create({ message: 'No Disponible', type: 'negative' });
};

const appName = 'Aplicación Sidetours';
const fuenteAccesible = ref(false);

const drawer = ref(false);

watch(fuenteAccesible, (nuevo, viejo) => {
  if (nuevo) {
    document.body.style.fontFamily = 'Dyslexic';
  } else {
    document.body.style.fontFamily = 'Inclusive';
  }
  store.setDyslexiaMode(nuevo);
});

onMounted(() => {
  store.setSavedDarkMode();
  fuenteAccesible.value = store.dyslexiaMode;
  const hostname = window.location.hostname;
});
</script> -->

<!-- <template>
  <q-btn :loading="loading" push color="black" class="q-ma-xs">
    <q-img placeholder="Sidetours" width="30px" class="q-mr-sm" src="/logo.svg"></q-img>
    Menú Sidetours
    <q-menu max-width="55rem">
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
              <q-toggle checked-icon="check" @click="toggleDarkMode" dense v-model="store.darkMode"
                label="Modo Oscuro" />
            </q-item>
            <q-item>
              <q-toggle checked-icon="check" dense v-model="fuenteAccesible" label="Fuente para la Dislexia" />
            </q-item>
          </q-list>
        </div>
      </div>
    </q-menu>
  </q-btn>
</template> -->