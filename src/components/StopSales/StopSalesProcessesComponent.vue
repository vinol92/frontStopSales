<script setup>
import { ref, onMounted, watch, computed } from "vue";
import ProcessesEmailComponent from "./Processes/ProcessesEmailComponent.vue";
import { useProcessesStore } from "src/stores/processes-store";
import { useEmailsStore } from "src/stores/emails-store";
import useStepperStore from "src/stores/stepper-store";
import useGroupsStore from "src/stores/groups-store";
import { useAccosStore } from "src/stores/accos-store";
import StopSalesEscBtnComponent from "./StopSalesEscBtnComponent.vue";
import { useFeesStore } from "src/stores/fees-store";
import { useAgencyStore } from "src/stores/agency-store";

const store = useProcessesStore();
const storeEmails = useEmailsStore();
const storeStep = useStepperStore();
const storeGroups = useGroupsStore();
const storeAccos = useAccosStore();
const storeFees = useFeesStore();
const agencyStore = useAgencyStore();

const previousStep = () => {
  store.$reset();
  storeEmails.resetEmails();
  storeFees.resetSelectedFees();
  agencyStore.resetSelectedAgencies();
  storeStep.stepDecrement();
};

const expandedState = ref([false, false, false, false]);
const isGeneralChecked = ref(false);
const isAdicionalChecked = ref(false);
const isConfirmHotelChecked = ref(false);

const handleConfirmHotelUpdate = (value) => {
  isConfirmHotelChecked.value = value;
  console.log("Evento update:confirmHotel recibido:", value);
};

const isProcessLocked = (processName) => {
  const selectedOrigins = storeGroups.selectedGroups.map((group) => group.origin);
  const hasAccommodations = (origin) => {
    return storeAccos.selectedAccos.some((acco) => acco.origin === origin);
  };

  if (
    processName === "Backnet" &&
    selectedOrigins.includes("backnet") &&
    hasAccommodations("backnet")
  )
    return true;
  if (
    processName === "AS400" &&
    selectedOrigins.includes("as400") &&
    hasAccommodations("as400")
  )
    return true;
  if (processName === "Schauinsland") {
    const schauinslandAgencyIds = {
      as400: ["2202"],
      
    };
    const hasSchauinslandInFees = storeFees.selectedFees.some(
      (fee) =>
        (fee.origin === "as400" &&
          schauinslandAgencyIds.as400.includes(fee.agency_id)) 
    );
    const hasSchauinslandInAgencies = agencyStore.selectedAgencies.some(
      (agency) =>
        (agency.building_origin === "as400" &&
          schauinslandAgencyIds.as400.includes(agency.agency_id)) 
    );
    return hasSchauinslandInFees && hasSchauinslandInAgencies;
  }
  return false;
};
//////
const isProcessDisabled = (processName) => {
  if (
    processName === "Backnet" ||
    processName === "AS400" ||
    processName === "Schauinsland"
  ) {
    return !isProcessLocked(processName);
  }
  return false;
};

const nonExpandableProcesses = computed(() => {
  return store.processes.filter((item) => item.process_name !== "Enviar emails");
});

const emailProcess = computed(() => {
  return store.processes.find((item) => item.process_name === "Enviar emails");
});

watch(
  expandedState,
  (nuevo) => {
    const selected = [];
    nuevo.forEach((value, key) => {
      if (value && store.processes[key]) {
        selected.push(store.processes[key]);
      }
    });

    if (JSON.stringify(store.selectedProcesses) !== JSON.stringify(selected)) {
      store.selectedProcesses = selected;
      const isEmailProcessSelected = selected.some(
        (process) => process.id === "4"
      );
      if (!isEmailProcessSelected) {
        console.log(
          "Limpiando emails porque el proceso de emails no está seleccionado"
        );
        storeEmails.clearEmails();
        isGeneralChecked.value = false;
        isAdicionalChecked.value = false;
        isConfirmHotelChecked.value = false;
      }
      console.log(
        "Enviar emails a: seleccionado:",
        isEmailProcessSelected,
        "General:",
        isGeneralChecked.value,
        "Adicional:",
        isAdicionalChecked.value,
        "ConfirmHotel:",
        isConfirmHotelChecked.value
      );
    }
  },
  { deep: true }
);

const handleGeneralUpdate = async (value) => {
  isGeneralChecked.value = value;
  console.log("Evento update:general recibido:", value);
  const isEmailProcessSelected = store.selectedProcesses.some(
    (process) => process.id === "4"
  );
  if (isEmailProcessSelected && value) {
    console.log("Preparando emails al marcar General");
    await storeEmails.prepareEmailsForGeneral();
  } else {
    console.log("Limpiando emails porque no se cumplen las condiciones");
    storeEmails.clearEmails();
  }
};

const handleAdicionalUpdate = ({ enabled, agencyBCC, aditionalInfoBody }) => {
  console.log("Evento update:adicional recibido:", {
    enabled,
    agencyBCC,
    aditionalInfoBody,
  });
  isAdicionalChecked.value = enabled;
  const isEmailProcessSelected = store.selectedProcesses.some(
    (process) => process.id === "4"
  );
  if (isEmailProcessSelected && enabled) {
    storeEmails.agencyBCC = agencyBCC;
    storeEmails.aditionalInfoBody = aditionalInfoBody;
  } else {
    storeEmails.agencyBCC = "";
    storeEmails.aditionalInfoBody = "";
  }
};

const nextStep = async () => {
  if (storeEmails.isLoading) {
    console.log("Carga de emails en curso, no se puede avanzar");
    return;
  }
  const isEmailProcessSelected = store.selectedProcesses.some(
    (process) => process.id === "4"
  );
  console.log(
    "Avanzando al siguiente paso - ProcessSendEMailTO:",
    isEmailProcessSelected,
    "General:",
    isGeneralChecked.value,
    "Adicional:",
    isAdicionalChecked.value,
    "ConfirmHotel:",
    isConfirmHotelChecked.value
  );

  if (isEmailProcessSelected) {
    storeEmails.setCheckboxStates({
      general: isGeneralChecked.value,
      adicional: isAdicionalChecked.value,
      confirmHotel: isConfirmHotelChecked.value,
    });
  }

  if (isEmailProcessSelected) {
    console.log("agencyBCC:", storeEmails.agencyBCC);
    if (isGeneralChecked.value && !storeEmails.emailsPrepared) {
      console.log("Preparando emails para General");
      await storeEmails.prepareEmailsForGeneral();
    }
    if (isAdicionalChecked.value && storeEmails.agencyBCC) {
      console.log(
        "Emails antes de procesar Adicional:",
        JSON.stringify(storeEmails.emails, null, 2)
      );
      if (isGeneralChecked.value) {
        console.log("Actualizando correos con remitentes adicionales");
        await storeEmails.updateEmailsWithAgencyBCC();
      } else {
        console.log("Preparando emails solo para remitentes adicionales");
        const confirmHotelEmail = storeEmails.emails.find(
          (email) => email.agency_name === "Confirmacion al hotel"
        );
        await storeEmails.prepareEmailsForAdditionalOnly();
        if (
          confirmHotelEmail &&
          !storeEmails.emails.some((e) => e.agency_id === "0001")
        ) {
          storeEmails.emails.push(confirmHotelEmail);
        }
        console.log(
          "Emails después de prepareEmailsForAdditionalOnly:",
          JSON.stringify(storeEmails.emails, null, 2)
        );
        if (!storeEmails.emails.some((e) => e.agency_id === "0000")) {
          console.warn("No se generó email para Remitentes Adicionales");
        }
      }
    } else if (isGeneralChecked.value) {
      console.log(
        "Correos ya preparados para General, asegurando to_extra limpio"
      );
      await storeEmails.updateEmailsWithAgencyBCC();
    } else if (
      !isConfirmHotelChecked.value &&
      !storeEmails.emails.some(
        (email) => email.agency_name === "Confirmacion al hotel"
      )
    ) {
      console.log(
        "Emails antes de limpiar:",
        JSON.stringify(storeEmails.emails, null, 2)
      );
      console.log("Limpiando emails porque no se cumplen las condiciones");
      storeEmails.clearEmails();
    }
  }
  // console.log(
  //   "Emails finales antes de avanzar:",
  //   JSON.stringify(storeEmails.emails, null, 2)
  // );
  storeStep.stepIncrement();
};

onMounted(async () => {
  store.processes = [];
  await store.loadProcesses();

  store.selectedProcesses = [];
  expandedState.value = [false, false, false, false];
  store.processes.forEach((process, index) => {
    if (isProcessLocked(process.process_name)) {
      expandedState.value[index] = true;
      store.selectedProcesses.push(process);
    }
  });
});
</script>

<template>
  <q-list bordered class="rounded-borders" v-if="store.processes.length > 0">
    <q-toolbar class="q-mb-md">
      <div class="row items-center">
        <div
          v-for="(item, index) in nonExpandableProcesses"
          :key="index"
          class="q-mr-md"
        >
          <q-toggle
            v-model="expandedState[index]"
            :label="item.process_name"
            checked-icon="check"
            class="text-body1 text-weight-bold"
            :disable="
              isProcessLocked(item.process_name) ||
              isProcessDisabled(item.process_name)
            "
          />
          <span class="text-caption q-ml-sm">{{ item.description }}</span>
        </div>
      </div>
    </q-toolbar>

    <q-expansion-item
      v-if="emailProcess"
      :key="emailProcess.id"
      :icon="emailProcess.icon"
      :label="emailProcess.label"
      :caption="emailProcess.caption"
      v-model="expandedState[store.processes.indexOf(emailProcess)]"
    >
      <template v-slot:header>
        <q-toolbar>
          <q-toggle
            v-model="expandedState[store.processes.indexOf(emailProcess)]"
            :label="emailProcess.process_name"
            checked-icon="check"
            style="z-index: 1"
            class="text-body1 q-mr-xl text-weight-bold"
            :disable="isProcessLocked(emailProcess.process_name)"
          />
          <q-space />
          <span class="text-caption text-right">{{
            emailProcess.description
          }}</span>
        </q-toolbar>
      </template>
      <template v-slot:default>
        <q-toolbar class="q-mb-md">
          <div
            class="q-pr-md q-mr-md q-mt-sm"
            style="min-width: 180px; align-self: flex-start"
          ></div>
          <q-space />
          <q-item class="full-width">
            <ProcessesEmailComponent
              :general="isGeneralChecked"
              :adicional="{
                enabled: isAdicionalChecked,
                agencyBCC: storeEmails.agencyBCC,
                aditionalInfoBody: storeEmails.aditionalInfoBody,
              }"
              :confirmHotel="isConfirmHotelChecked"
              @update:general="handleGeneralUpdate"
              @update:adicional="handleAdicionalUpdate"
              @update:confirmHotel="handleConfirmHotelUpdate"
            />
          </q-item>
        </q-toolbar>
        <q-separator />
      </template>
    </q-expansion-item>
  </q-list>
  <div v-else><q-spinner></q-spinner> Loading</div>

  <q-stepper-navigation>
    <q-btn
      @click="nextStep"
      color="primary"
      label="Siguiente"
      :loading="storeEmails.isLoading"
      :disable="storeEmails.isLoading"
    />
    <span>
      <StopSalesEscBtnComponent
        @click="previousStep"
        @esc-pressed="previousStep"
      />
    </span>
  </q-stepper-navigation>
</template>