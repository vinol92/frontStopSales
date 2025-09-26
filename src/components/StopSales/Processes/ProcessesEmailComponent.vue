<script setup>
import { ref, watch } from "vue";
import { useEmailsStore } from "src/stores/emails-store";
import AttachEmailComponent from "./AttachEmailComponent.vue";
import useBuildingsStore from "src/stores/buildings-store";
import useGroupsStore from "src/stores/groups-store"; // Nueva importación
import { Notify } from "quasar";

const store = useEmailsStore();
const storeGroups = useGroupsStore(); // Nuevo store
const storeBuildings = useBuildingsStore();

const showGeneral = ref(false);
const showAdicional = ref(false);
const showAttachOrder = ref(store.isAttachOrderChecked);
const showConfirmHotel = ref(false);

const emit = defineEmits([
  "update:general",
  "update:adicional",
  "update:confirmHotel",
]); // Añadir update:confirmHotel

// Generamos las plantillas iniciales al cargar el componente, si están marcadas
if (showGeneral.value) store.generateGeneralTemplate();
if (showAdicional.value) store.generateAditionalTemplate();

watch(showConfirmHotel, async (newValue) => {
  console.log("showConfirmHotel cambiado a:", newValue);
  if (newValue) {
    // Buscar un edificio con origin: "as400" en selectedGroups
    const as400Group = storeGroups.selectedGroups.find(
      (group) => group.origin.toLowerCase() === "as400"
    );
    if (!as400Group) {
      Notify.create({
        type: "negative",
        message: "No hay un edificio con origen AS400 seleccionado",
      });
      showConfirmHotel.value = false;
      emit("update:confirmHotel", false);
      return;
    }

    const idBuilding = as400Group.id_building;
    if (!idBuilding) {
      Notify.create({
        type: "negative",
        message: "No se pudo obtener el ID del edificio AS400",
      });
      showConfirmHotel.value = false;
      emit("update:confirmHotel", false);
      return;
    }

    const result = await store.fetchHotelEmailAndPrepare(idBuilding);
    Notify.create({
      type: result.success ? "positive" : "negative",
      message: result.message,
    });
    if (!result.success) {
      showConfirmHotel.value = false;
      emit("update:confirmHotel", false);
    }
  } else {
    store.clearHotelEmail();
    emit("update:confirmHotel", false);
  }
});

// Depurar cambios en comment y forzar regeneración
watch(
  () => store.comment,
  (newValue) => {
    console.log("store.comment actualizado:", newValue);
    if (showGeneral.value) {
      store.generateGeneralTemplate(); // Regenerar infoBody con el nuevo comentario
      store.updateEmailsWithComment(); // Forzar regeneración de correos
    }
  }
);

// Depurar cambios en infoBody
watch(
  () => store.infoBody,
  (newValue) => {
    console.log("store.infoBody actualizado:", newValue);
  }
);

// Depurar cambios en agencyBCC
watch(
  () => store.agencyBCC,
  (newValue) => {
    console.log("store.agencyBCC actualizado:", newValue);
    if (showAdicional.value) {
      store.generateAditionalTemplate(); // Regenerar aditionalInfoBody para la vista previa
      emit("update:adicional", {
        enabled: showAdicional.value,
        agencyBCC: newValue,
        aditionalInfoBody: store.aditionalInfoBody,
      });
    }
  }
);

watch(showGeneral, (newValue) => {
  console.log("showGeneral cambiado a:", newValue);
  if (newValue) {
    store.generateGeneralTemplate(); // Generamos la plantilla al activar
  } else {
    store.infoBody = ""; // Limpiamos al desactivar
    store.comment = ""; // Limpiamos el comentario
    store.updateEmailsWithComment(); // Forzar regeneración de correos
  }
  emit("update:general", newValue);
});

watch(showAdicional, (newValue) => {
  console.log("showAdicional cambiado a:", newValue);
  if (newValue) {
    store.generateAditionalTemplate(); // Generamos la plantilla al activar
  } else {
    store.agencyBCC = "";
    store.aditionalInfoBody = ""; // Limpiamos al desactivar
  }
  emit("update:adicional", {
    enabled: newValue,
    agencyBCC: store.agencyBCC,
    aditionalInfoBody: store.aditionalInfoBody,
  });
});

watch(showAttachOrder, (newValue) => {
  store.isAttachOrderChecked = newValue;
  console.log("showAttachOrder cambiado a:", newValue);
});

const handleAttachOrderClick = () => {
  if (!showAttachOrder.value) {
    store.originalInfoExtra = "";
  }
};
</script>

<template>
  <div class="row full-width">
    <div class="col-12 q-pl-md">
      <div class="text-h5">General</div>
      <q-checkbox
        v-model="showGeneral"
        label="Pulse para añadir y enviar información general a las agencias seleccionadas previamente"
      />
      <div v-if="showGeneral">
        <q-input
          v-model="store.comment"
          label="Comentario"
          placeholder="Escriba aquí el comentario que aparecerá en el correo"
          class="q-mb-md"
          :rules="[(val) => val.length <= 500 || 'Máximo 500 caracteres']"
        />
        <q-card flat bordered class="q-mb-md">
          <q-card-section>
            <div v-html="store.infoBody"></div>
          </q-card-section>
        </q-card>
      </div>

      <div class="text-h5 q-mt-xl">Remitentes Adicionales</div>
      <q-checkbox
        label="Pulse para añadir remitentes adicionales"
        v-model="showAdicional"
      />
      <div v-if="showAdicional">
        <q-input
          autofocus
          class="q-mb-md"
          v-model="store.agencyBCC"
          placeholder="persona1@ejemplo.com;nombre2@ejemplo.com"
          label="Añada destinatarios"
          hint="Truco: Para varios destinatarios separe con punto y coma"
          :rules="[
            (val) =>
              !val ||
              val
                .split(/[,;]/)
                .every(
                  (email) =>
                    email.trim() === '' ||
                    /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(
                      email.trim()
                    )
                ) ||
              'Por favor, ingrese correos electrónicos válidos separados por coma o punto y coma',
          ]"
        />
        <q-card flat bordered class="q-mb-md">
          <q-card-section>
            <div v-html="store.aditionalInfoBody"></div>
          </q-card-section>
        </q-card>
      </div>

      <div class="text-h5 q-mt-xl">Pegar orden del hotel</div>
      <q-checkbox
        v-model="showAttachOrder"
        label="Pulse para pegar la orden original del hotel"
        @click="handleAttachOrderClick"
      />
      <div v-if="showAttachOrder">
        <AttachEmailComponent />
      </div>
      <div class="text-h5 q-mt-xl">Confirmar al hotel</div>
      <q-checkbox
        v-model="showConfirmHotel"
        label="Pulse para enviar confirmación al hotel"
      />
    </div>
  </div>
</template>
