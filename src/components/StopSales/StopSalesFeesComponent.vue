<script setup>
import { ref, onMounted, computed, nextTick, watch } from "vue";
import useGlobalStore from "src/stores/global-store";
import usePeriodsStore from "src/stores/periods-store";
import { useAccosStore } from "src/stores/accos-store";
import { useFeesStore } from "src/stores/fees-store";
import useStepperStore from "src/stores/stepper-store";
import { useAgencyStore } from "src/stores/agency-store";
import { useProcessesStore } from "src/stores/processes-store";
import { useQuasar } from "quasar";
import AgencyService from "src/services/AgencyService";
import StopSalesEscBtnComponent from "./StopSalesEscBtnComponent.vue";

const storeGlobal = useGlobalStore();
const storePeriods = usePeriodsStore();
const storeAccos = useAccosStore();
const store = useFeesStore();
const storeStep = useStepperStore();
const agencyStore = useAgencyStore();
const processesStore = useProcessesStore();
const $q = useQuasar();
let isNotifying = false;

const localSelectedFees = ref([]);
const selectedAgencies = ref({});
const modifiedAgencies = ref({});

const previousStep = () => {
  store.resetSelectedFees();
  agencyStore.resetSelectedAgencies();
  localSelectedFees.value = [];
  selectedAgencies.value = {};
  modifiedAgencies.value = {};
  store.expandedGroups = new Set();
  console.log('previousStep: Restableciendo tarifas y agencias');
  storeStep.stepDecrement();
};

const formatDateToSpanish = (dateString) => {
  if (!dateString) return "";
  const [year, month, day] = dateString.split("-");
  return `${day}/${month}/${year}`;
};

const columns = [
  {
    name: "origin",
    label: "Origen",
    align: "right",
    field: "origin",
    format: (val) => val?.toLowerCase() || "",
    sortable: true,
  },
  {
    name: "fee_id",
    label: "ID Tarifa",
    align: "right",
    field: "fee_id",
    sortable: true,
  },
  {
    name: "fee_name",
    label: "Tarifa",
    align: "left",
    field: "fee_name",
    format: (val) => val?.toUpperCase() || "",
    sortable: true,
  },
  {
    name: "id_building",
    label: "ID Edificio",
    align: "right",
    field: "id_building",
    sortable: true,
  },
  {
    name: "agency_name",
    label: "Nº Agencias afectadas",
    align: "left",
    field: "agency_count",
    format: (val) => `${val || 0} agencias afectadas`,
    sortable: true,
  },
  {
    name: "start_fee_data",
    label: "Inicio Tarifa",
    align: "center",
    field: "start_fee_data",
    format: (val) => formatDateToSpanish(val),
    sortable: true,
  },
  {
    name: "finish_fee_data",
    label: "Fin Tarifa",
    align: "center",
    field: "finish_fee_data",
    format: (val) => formatDateToSpanish(val),
    sortable: true,
  },
];

const uniqueFees = computed(() => {
  const groupedFees = store.fees.reduce((acc, fee) => {
    const key = `${fee.fee_id}-${fee.origin}`;
    if (!acc[key]) {
      acc[key] = { ...fee, agency_ids: new Set(), agency_names: new Set() };
    }
    if (fee.agency_id) acc[key].agency_ids.add(fee.agency_id);
    if (fee.agency_name) acc[key].agency_names.add(fee.agency_name);
    return acc;
  }, {});

  return Object.values(groupedFees)
    .map((fee) => ({ ...fee, agency_count: fee.agency_ids.size }))
    .sort((a, b) =>
      a.origin === b.origin
        ? a.fee_id - b.fee_id
        : a.origin === "as400"
        ? -1
        : 1
    );
});

const hasAs400Fees = computed(() => {
  return uniqueFees.value.some((fee) => fee.origin === "as400");
});

const hasBacknetFees = computed(() => {
  return uniqueFees.value.some((fee) => fee.origin === "backnet");
});

const selectRowsByOrigin = (origin) => {
  const feesOfOrigin = uniqueFees.value.filter((fee) => fee.origin === origin);
  const allSelected = feesOfOrigin.every((fee) =>
    localSelectedFees.value.some(
      (selected) => selected.fee_id === fee.fee_id && selected.origin === fee.origin
    )
  );

  if (allSelected) {
    localSelectedFees.value = localSelectedFees.value.filter(
      (fee) => fee.origin !== origin
    );
    store.selectedFees = store.selectedFees.filter(
      (fee) => fee.origin !== origin
    );
    const groupIndicesToRemove = [];
    groupedSelectedFees.value.forEach((group, index) => {
      if (group.origin === origin) {
        groupIndicesToRemove.push(index);
      }
    });
    groupIndicesToRemove.forEach((index) => {
      delete selectedAgencies.value[index];
    });
    selectedAgencies.value = { ...selectedAgencies.value };
  } else {
    const currentSelection = [...localSelectedFees.value];
    const newFees = uniqueFees.value.filter(
      (fee) =>
        fee.origin === origin &&
        !currentSelection.some(
          (selected) => selected.fee_id === fee.fee_id && selected.origin === fee.origin
        )
    );
    localSelectedFees.value = [...currentSelection, ...newFees];

    const currentStoreFees = [...store.selectedFees];
    const newStoreFees = store.fees.filter(
      (fee) =>
        fee.origin === origin &&
        !currentStoreFees.some(
          (selected) => selected.fee_id === fee.fee_id && selected.origin === fee.origin
        )
    );
    store.selectedFees = [...currentStoreFees, ...newStoreFees];
  }

  store.expandedGroups = new Set();
};

const handleSelection = (details) => {
  if (details.added) {
    store.selectedFees = [...store.fees];
    localSelectedFees.value = [...uniqueFees.value];
    selectedAgencies.value = {};
    store.expandedGroups = new Set();
  } else {
    store.selectedFees = [];
    localSelectedFees.value = [];
    selectedAgencies.value = {};
    store.expandedGroups = new Set();
  }
};

const groupedSelectedFees = computed(() => {
  const grouped = {};
  const userOffice = storeGlobal.globalUser?.user_office?.trim() || null;
  store.selectedFees.forEach((fee) => {
    const key = `${fee.fee_id}-${fee.origin}`;
    if (!grouped[key]) {
      grouped[key] = {
        fee_id: fee.fee_id,
        origin: fee.origin,
        fee_name: fee.fee_name,
        agencies: [],
      };
    }
    let agencyData = agencyStore.agencies.find(
      (a) =>
        String(a.agency_id) === String(fee.agency_id) &&
        a.building_origin === fee.origin &&
        a.office_group_id === userOffice
    ) || agencyStore.agencies.find(
      (a) =>
        String(a.agency_id) === String(fee.agency_id) &&
        a.building_origin === fee.origin
    );
    const agencyName = agencyData?.agency_name || fee.agency_name || "";
    const requiresStopSale = [
      "binoli",
      "l'tur",
      "ltur",
      "corendon",
    ].some((keyword) => agencyName.toLowerCase().includes(keyword));
    let agencyEmails = [];
    if (agencyData && agencyData.email && agencyData.email.length > 0) {
      agencyEmails = agencyData.email.filter((e) => e && e.trim() !== "");
    } else if (fee.origin === "backnet") {
      agencyEmails = fee.email1 && fee.email1.trim() !== ""
        ? [fee.email1.trim()]
        : ["No tiene email"];
    } else {
      agencyEmails = Array.isArray(fee.emails)
        ? fee.emails.filter((email) => email && email.trim() !== "")
        : fee.emails
        ? fee.emails.split(",").map((e) => e.trim()).filter((e) => e !== "")
        : ["No tiene email"];
    }

    const isAutoSelectedForIBZ = userOffice === "IBZ" && fee.origin === "as400";
    const isAutoSelectedForPMI = userOffice === "PMI" && requiresStopSale;

    const agencyExists = grouped[key].agencies.some(
      (a) => String(a.agency_id) === String(fee.agency_id)
    );
    if (!agencyExists && fee.agency_id) {
      grouped[key].agencies.push({
        agency_id: fee.agency_id,
        agency_name: agencyName,
        emails: agencyEmails.length > 0 ? agencyEmails : ["No tiene email"],
        external_stop_sale: agencyData?.external_stop_sale !== undefined ? agencyData.external_stop_sale : (isAutoSelectedForIBZ || isAutoSelectedForPMI),
        building_origin: fee.origin,
        isHidden: isAutoSelectedForIBZ || isAutoSelectedForPMI, // Ocultar agencias as400 en IBZ y binoli, etc., en PMI
      });
    }
  });
  return Object.values(grouped);
});

const onRowClick = (evt, row) => {
  const isSelected = localSelectedFees.value.some(
    (f) => f.fee_id === row.fee_id && f.origin === row.origin
  );
  if (isSelected) {
    localSelectedFees.value = localSelectedFees.value.filter(
      (f) => !(f.fee_id === row.fee_id && f.origin === row.origin)
    );
    store.selectedFees = store.selectedFees.filter(
      (f) => !(f.fee_id === row.fee_id && f.origin === row.origin)
    );
    const groupIndex = groupedSelectedFees.value.findIndex(
      (g) => g.fee_id === row.fee_id && g.origin === row.origin
    );
    delete selectedAgencies.value[groupIndex];
    selectedAgencies.value = { ...selectedAgencies.value };
    store.expandedGroups.delete(`${row.fee_id}-${row.origin}`);
    agencyStore.clearAgenciesForTarifa(row.fee_id, row.origin);
  } else {
    localSelectedFees.value.push(row);
    const feesToAdd = store.fees.filter(
      (f) => f.fee_id === row.fee_id && f.origin === row.origin
    );
    store.selectedFees = [...store.selectedFees, ...feesToAdd];
  }
};

const onAgencyRowClick = (evt, row, groupIndex) => {
  const currentSelected = selectedAgencies.value[groupIndex] || [];
  const isSelected = currentSelected.some(
    (agency) => String(agency.agency_id) === String(row.agency_id)
  );

  if (isSelected) {
    selectedAgencies.value[groupIndex] = currentSelected.filter(
      (agency) => String(agency.agency_id) !== String(row.agency_id)
    );
  } else {
    selectedAgencies.value[groupIndex] = [...currentSelected, row];
  }
  selectedAgencies.value = { ...selectedAgencies.value };
};

const initializeAllSelectedAgencies = () => {
  // No inicializamos agencias automáticamente
};

const initializeSelectedAgenciesForFee = (feeId, origin) => {
  const groupIndex = groupedSelectedFees.value.findIndex(
    (g) => g.fee_id === feeId && g.origin === origin
  );
  if (groupIndex !== -1 && store.expandedGroups.has(`${feeId}-${origin}`)) {
    const group = groupedSelectedFees.value[groupIndex];
    initializeSelectedAgencies(groupIndex, group.agencies);
  }
};

const initializeSelectedAgencies = (groupIndex, agencies) => {
  if (agencies && agencies.length > 0) {
    selectedAgencies.value[groupIndex] = agencies;
  } else {
    selectedAgencies.value[groupIndex] = [];
  }
  selectedAgencies.value = { ...selectedAgencies.value };
};

const getSelectedString = () =>
  localSelectedFees.value.length === 0
    ? "Ninguna Tarifa Seleccionada"
    : `Seleccionadas: ${localSelectedFees.value.length} tarifa${
        localSelectedFees.value.length > 1 ? "s" : ""
      }`;

const loadFromZero = async () => {
  store.fees = [];
  store.selectedFees = [];
  localSelectedFees.value = [];
  selectedAgencies.value = {};
  store.expandedGroups = new Set();
  await agencyStore.loadAgencies(true);
  await store.loadFees(storeAccos.selectedAccos, storePeriods.selectedPeriods);
};

onMounted(async () => {
  if (!agencyStore.agencies.length) {
    await agencyStore.loadAgencies(true);
  }
  if (!store.fees.length) {
    await store.loadFees(
      storeAccos.selectedAccos,
      storePeriods.selectedPeriods
    );
  }
  console.log(`agencyStore.agencies después de loadAgencies: ${JSON.stringify(agencyStore.agencies, null, 2)}`);
  console.log(`userOffice en onMounted: ${storeGlobal.globalUser?.user_office}`);
  console.log(`Buscando agency_id: 2202 en agencyStore.agencies:`, 
    agencyStore.agencies.find(a => String(a.agency_id) === "2202" && a.building_origin === "as400"));
  const userOffice = storeGlobal.globalUser?.user_office?.trim() || null;
  store.fees = store.fees.map((fee) => {
    const agencyData = agencyStore.agencies.find(
      (a) =>
        String(a.agency_id) === String(fee.agency_id) &&
        a.building_origin === fee.origin &&
        a.office_group_id === userOffice
    ) || agencyStore.agencies.find(
      (a) =>
        String(a.agency_id) === String(fee.agency_id) &&
        a.building_origin === fee.origin
    );
    const agencyName = agencyData?.agency_name || fee.agency_name || "";
    const requiresStopSale = [
      "binoli",
      "l'tur",
      "ltur",
      "corendon",
    ].some((keyword) => agencyName.toLowerCase().includes(keyword));
    if (agencyData && agencyData.email) {
      const emails = agencyData.email.filter((e) => e && e.trim() !== "");
      console.log(`Sincronizando emails para agency_id: ${fee.agency_id}, emails: ${JSON.stringify(emails)}`);
      return {
        ...fee,
        emails,
        external_stop_sale: agencyData?.external_stop_sale !== undefined ? agencyData.external_stop_sale : requiresStopSale,
      };
    }
    const feeEmails = Array.isArray(fee.emails) ? fee.emails : fee.emails ? fee.emails.split(",").map((e) => e.trim()) : [];
    return {
      ...fee,
      emails: feeEmails.length > 0 ? feeEmails : ["No tiene email"],
      external_stop_sale: agencyData?.external_stop_sale !== undefined ? agencyData.external_stop_sale : requiresStopSale,
    };
  });
  store.selectedFees = store.selectedFees.map((fee) => {
    const agencyData = agencyStore.agencies.find(
      (a) =>
        String(a.agency_id) === String(fee.agency_id) &&
        a.building_origin === fee.origin &&
        a.office_group_id === userOffice
    ) || agencyStore.agencies.find(
      (a) =>
        String(a.agency_id) === String(fee.agency_id) &&
        a.building_origin === fee.origin
    );
    const agencyName = agencyData?.agency_name || fee.agency_name || "";
    const requiresStopSale = [
      "binoli",
      "l'tur",
      "ltur",
      "corendon",
    ].some((keyword) => agencyName.toLowerCase().includes(keyword));
    if (agencyData && agencyData.email) {
      const emails = agencyData.email.filter((e) => e && e.trim() !== "");
      console.log(`Sincronizando emails para selectedFees, agency_id: ${fee.agency_id}, emails: ${JSON.stringify(emails)}`);
      return {
        ...fee,
        emails,
        external_stop_sale: agencyData?.external_stop_sale !== undefined ? agencyData.external_stop_sale : requiresStopSale,
      };
    }
    const feeEmails = Array.isArray(fee.emails) ? fee.emails : fee.emails ? fee.emails.split(",").map((e) => e.trim()) : [];
    return {
      ...fee,
      emails: feeEmails.length > 0 ? feeEmails : ["No tiene email"],
      external_stop_sale: agencyData?.external_stop_sale !== undefined ? agencyData.external_stop_sale : requiresStopSale,
    };
  });
});

const retryLoadAgencies = async () => {
  await agencyStore.loadAgencies();
};

const editingEmail = ref(null);
const editedEmailValue = ref("");

const startEditing = (groupIndex, agencyIndex, emailIndex, currentValue) => {
  editingEmail.value = { groupIndex, agencyIndex, emailIndex };
  editedEmailValue.value = currentValue === "No tiene email" || currentValue === "NO ENVIAR" ? "" : currentValue;
};

const cancelEditing = () => {
  editingEmail.value = null;
  editedEmailValue.value = "";
};

const saveEmail = async (group) => {
  if (editingEmail.value) {
    const { groupIndex, agencyIndex, emailIndex } = editingEmail.value;
    const feeToUpdate = store.selectedFees.find(
      (f) =>
        f.fee_id === group.fee_id &&
        f.origin === group.origin &&
        String(f.agency_id) === String(group.agencies[agencyIndex].agency_id)
    );
    if (feeToUpdate) {
      let emailsArray = Array.isArray(feeToUpdate.emails)
        ? [...feeToUpdate.emails]
        : feeToUpdate.emails
        ? feeToUpdate.emails.split(",").map((e) => e.trim())
        : [];
      const newEmail = editedEmailValue.value.trim();
      if (newEmail === "") {
        emailsArray.splice(emailIndex, 1);
        if (emailsArray.length === 0) {
          emailsArray = ["No tiene email"];
        }
      } else {
        if (emailsArray.includes("No tiene email")) {
          emailsArray = emailsArray.filter((e) => e !== "No tiene email");
        }
        emailsArray[emailIndex] = newEmail;
      }
      feeToUpdate.emails = emailsArray;

      const userOffice = storeGlobal.globalUser?.user_office?.trim() || null;
      const agencyToUpdate = agencyStore.agencies.find(
        (a) =>
          String(a.agency_id) === String(feeToUpdate.agency_id) &&
          a.building_origin === feeToUpdate.origin &&
          a.office_group_id === userOffice
      ) || agencyStore.agencies.find(
        (a) =>
          String(a.agency_id) === String(feeToUpdate.agency_id) &&
          a.building_origin === feeToUpdate.origin
      );
      if (agencyToUpdate) {
        agencyToUpdate.email = emailsArray;
      } else {
        agencyStore.agencies.push({
          agency_id: String(feeToUpdate.agency_id),
          building_origin: feeToUpdate.origin,
          email: emailsArray,
          agency_name: feeToUpdate.agency_name || "",
          office_group_id: userOffice,
        });
      }

      const agencyKey = `${feeToUpdate.agency_id}-${feeToUpdate.origin}`;
      if (emailsArray.length > 0) {
        modifiedAgencies.value[agencyKey] = {
          agency_id: feeToUpdate.agency_id,
          building_origin: feeToUpdate.origin,
          emails: [...emailsArray],
        };
        await agencyStore.updateAgencyEmail(
          feeToUpdate.agency_id,
          feeToUpdate.origin,
          emailsArray
        );
      }

      // Actualizar selectedAgencies para reflejar los emails editados
      const groupIndex = groupedSelectedFees.value.findIndex(
        (g) => g.fee_id === group.fee_id && g.origin === group.origin
      );
      if (groupIndex !== -1 && selectedAgencies.value[groupIndex]) {
        const agencyIndex = selectedAgencies.value[groupIndex].findIndex(
          (a) => String(a.agency_id) === String(feeToUpdate.agency_id)
        );
        if (agencyIndex !== -1) {
          selectedAgencies.value[groupIndex][agencyIndex].emails = emailsArray;
          selectedAgencies.value = { ...selectedAgencies.value };
        }
      }

      // Actualizar storeFees.selectedFees
      store.selectedFees = store.selectedFees.map((f) => {
        if (
          f.fee_id === group.fee_id &&
          f.origin === group.origin &&
          String(f.agency_id) === String(feeToUpdate.agency_id)
        ) {
          return { ...f, emails: emailsArray };
        }
        return f;
      });

      // Asegurar que el grupo esté en expandedGroups
      const groupKey = `${group.fee_id}-${group.origin}`;
      if (!store.expandedGroups.has(groupKey)) {
        store.expandedGroups.add(groupKey);
        console.log(`Añadiendo ${groupKey} a expandedGroups después de guardar email`);
      }

      store.selectedFees = [...store.selectedFees];
      agencyStore.agencies = [...agencyStore.agencies];
    }
    editingEmail.value = null;
    editedEmailValue.value = "";
  }
};

const addEmail = async (group, agencyIndex) => {
  const feeToUpdate = store.selectedFees.find(
    (f) =>
      f.fee_id === group.fee_id &&
      f.origin === group.origin &&
      String(f.agency_id) === String(group.agencies[agencyIndex].agency_id)
  );
  if (feeToUpdate) {
    let emailsArray = Array.isArray(feeToUpdate.emails)
      ? [...feeToUpdate.emails]
      : feeToUpdate.emails
      ? feeToUpdate.emails.split(",").map((e) => e.trim())
      : [];
    const filteredEmails = emailsArray.filter(email => email !== "No tiene email" && email !== "NO ENVIAR");
    filteredEmails.push("");
    feeToUpdate.emails = filteredEmails;
    store.selectedFees = [...store.selectedFees];

    const groupIndex = groupedSelectedFees.value.findIndex(
      (g) => g.fee_id === group.fee_id && g.origin === group.origin
    );

    if (groupIndex !== -1) {
      await nextTick();
      startEditing(groupIndex, agencyIndex, filteredEmails.length - 1, "");
    } else {
      console.error("No se encontró groupIndex para group:", group);
    }
  } else {
    console.error(
      "No se encontró feeToUpdate para group:",
      group,
      "agencyIndex:",
      agencyIndex
    );
  }
};

const getSelectedAgenciesString = (groupIndex) => {
  const selectedCount = selectedAgencies.value[groupIndex]?.length || 0;
  const totalCount =
    groupedSelectedFees.value[groupIndex]?.agencies.length || 0;
  return selectedCount === 0
    ? "Ninguna seleccionada"
    : `${selectedCount} de ${totalCount} seleccionada${
        selectedCount > 1 ? "s" : ""
      }`;
};

const handleShowExpansion = (group) => {
  try {
    showNotifications(group);
    const groupIndex = groupedSelectedFees.value.findIndex(
      (g) => g.fee_id === group.fee_id && g.origin === group.origin
    );
    if (groupIndex !== -1) {
      initializeSelectedAgencies(groupIndex, group.agencies);
      store.expandedGroups.add(`${group.fee_id}-${group.origin}`);
    }
  } catch (error) {
    console.error("Error en handleShowExpansion:", error);
  }
};

const handleHideExpansion = (group) => {
  try {
    const groupIndex = groupedSelectedFees.value.findIndex(
      (g) => g.fee_id === group.fee_id && g.origin === group.origin
    );
    if (groupIndex !== -1) {
      selectedAgencies.value[groupIndex] = [];
      selectedAgencies.value = { ...selectedAgencies.value };
      agencyStore.clearAgenciesForTarifa(group.fee_id, group.origin);
      store.expandedGroups.delete(`${group.fee_id}-${group.origin}`);
    }
  } catch (error) {
    console.error("Error en handleHideExpansion:", error);
  }
};

watch(
  selectedAgencies,
  (newValue) => {
    console.log("selectedAgencies cambió:", JSON.stringify(newValue, null, 2));
    const filteredSelectedAgencies = {};
    const userOffice = storeGlobal.globalUser?.user_office?.trim() || null;
    Object.keys(newValue).forEach((groupIndex) => {
      if (newValue[groupIndex]?.length > 0) {
        filteredSelectedAgencies[groupIndex] = newValue[groupIndex];
      }
    });
    Object.keys(newValue).forEach((groupIndex) => {
      const group = groupedSelectedFees.value[groupIndex];
      if (group) {
        agencyStore.clearAgenciesForTarifa(group.fee_id, group.origin);
      }
    });
    Object.keys(filteredSelectedAgencies).forEach((groupIndex) => {
      const group = groupedSelectedFees.value[groupIndex];
      if (group) {
        filteredSelectedAgencies[groupIndex].forEach((agency) => {
          const agencyData = agencyStore.agencies.find(
            (a) =>
              String(a.agency_id) === String(agency.agency_id) &&
              a.building_origin === group.origin &&
              a.office_group_id === userOffice
          ) || agencyStore.agencies.find(
            (a) =>
              String(a.agency_id) === String(agency.agency_id) &&
              a.building_origin === group.origin
          );
          const agencyName = agencyData?.agency_name || agency.agency_name || "";
          const requiresStopSale = [
            "binoli",
            "l'tur",
            "ltur",
            "corendon",
          ].some((keyword) => agencyName.toLowerCase().includes(keyword));
          const emails = agencyData
            ? (agencyData.email || [])
            : (Array.isArray(agency.emails) ? agency.emails : agency.emails ? agency.emails.split(",").map((e) => e.trim()) : []);
          console.log(`selectedAgencies watcher para agency_id: ${agency.agency_id}, emails: ${JSON.stringify(emails)}`);
          agencyStore.selectedAgencies.push({
            agency_id: String(agency.agency_id),
            building_origin: group.origin,
            fee_id: group.fee_id,
            email: emails.length > 0 ? emails : ["No tiene email"],
            agency_name: agencyName,
            building_list: store.selectedFees
              .filter((f) => f.fee_id === group.fee_id && f.origin === group.origin)
              .map((f) => `${f.id_building}(${f.origin})`)
              .join(","),
            external_stop_sale: agencyData?.external_stop_sale !== undefined ? agencyData.external_stop_sale : requiresStopSale,
          });
        });
      }
    });
  },
  { deep: true }
);

watch(
  localSelectedFees,
  (newValue) => {
    console.log("localSelectedFees cambió:", JSON.stringify(newValue, null, 2));
    const filteredSelectedAgencies = {};
    const userOffice = storeGlobal.globalUser?.user_office?.trim() || null;
    groupedSelectedFees.value.forEach((group, index) => {
      if (!store.expandedGroups.has(`${group.fee_id}-${group.origin}`)) {
        filteredSelectedAgencies[index] = group.agencies;
      } else if (selectedAgencies.value[index]?.length > 0) {
        filteredSelectedAgencies[index] = selectedAgencies.value[index];
      }
    });
    Object.keys(filteredSelectedAgencies).forEach((groupIndex) => {
      const group = groupedSelectedFees.value[groupIndex];
      if (group) {
        filteredSelectedAgencies[groupIndex].forEach((agency) => {
          const agencyData = agencyStore.agencies.find(
            (a) =>
              String(a.agency_id) === String(agency.agency_id) &&
              a.building_origin === group.origin &&
              a.office_group_id === userOffice
          ) || agencyStore.agencies.find(
            (a) =>
              String(a.agency_id) === String(agency.agency_id) &&
              a.building_origin === group.origin
          );
          const agencyName = agencyData?.agency_name || agency.agency_name || "";
          const requiresStopSale = [
            "binoli",
            "l'tur",
            "ltur",
            "corendon",
          ].some((keyword) => agencyName.toLowerCase().includes(keyword));
          const emails = agencyData
            ? (agencyData.email || [])
            : (Array.isArray(agency.emails) ? agency.emails : agency.emails ? agency.emails.split(",").map((e) => e.trim()) : []);
          console.log(`localSelectedFees watcher para agency_id: ${agency.agency_id}, emails: ${JSON.stringify(emails)}`);
          const existingAgency = agencyStore.selectedAgencies.find(
            (a) =>
              a.agency_id === String(agency.agency_id) &&
              a.building_origin === group.origin &&
              a.fee_id === group.fee_id
          );
          if (!existingAgency) {
            agencyStore.selectedAgencies.push({
              agency_id: String(agency.agency_id),
              building_origin: group.origin,
              fee_id: group.fee_id,
              email: emails.length > 0 ? emails : ["No tiene email"],
              agency_name: agencyName,
              building_list: store.selectedFees
                .filter((f) => f.fee_id === group.fee_id && f.origin === group.origin)
                .map((f) => `${f.id_building}(${f.origin})`)
                .join(","),
              external_stop_sale: agencyData?.external_stop_sale !== undefined ? agencyData.external_stop_sale : requiresStopSale,
            });
          }
        });
      }
    });
  },
  { deep: true }
);

const handleNextStep = async () => {
  if (store.selectedFees.length === 0) {
    storeStep.stepIncrement();
    return;
  }
  try {
    const userOffice = storeGlobal.globalUser?.user_office?.trim() || null;

    // Añadir tarifas de agencias con requiresStopSale para PMI y as400 para IBZ
    groupedSelectedFees.value.forEach((group, index) => {
      const requiresStopSaleKeywords = ["binoli", "l'tur", "ltur", "corendon"];
      const requiresStopSaleAgencies = group.agencies.filter((agency) =>
        requiresStopSaleKeywords.some((keyword) =>
          agency.agency_name?.toLowerCase().includes(keyword)
        )
      );
      const as400AgenciesForIBZ = userOffice === "IBZ"
        ? group.agencies.filter((agency) => agency.building_origin === "as400")
        : [];

      // Para PMI: inicializar agencias con requiresStopSale y añadir a expandedGroups
      if (userOffice === "PMI" && requiresStopSaleAgencies.length > 0) {
        const groupKey = `${group.fee_id}-${group.origin}`;
        if (!store.expandedGroups.has(groupKey)) {
          store.expandedGroups.add(groupKey);
          console.log(`Excepción PMI: Añadiendo grupo ${groupKey} a expandedGroups`);
        }
        if (!selectedAgencies.value[index] || selectedAgencies.value[index].length === 0) {
          initializeSelectedAgencies(index, requiresStopSaleAgencies);
          console.log(`Excepción PMI: Inicializando agencias para grupo ${groupKey}:`, JSON.stringify(requiresStopSaleAgencies, null, 2));
        }
      }

      // Para IBZ: inicializar todas las agencias as400 y añadir a expandedGroups
      if (userOffice === "IBZ" && as400AgenciesForIBZ.length > 0) {
        const groupKey = `${group.fee_id}-${group.origin}`;
        if (!store.expandedGroups.has(groupKey)) {
          store.expandedGroups.add(groupKey);
          console.log(`Excepción IBZ: Añadiendo grupo ${groupKey} a expandedGroups`);
        }
        if (!selectedAgencies.value[index] || selectedAgencies.value[index].length === 0) {
          initializeSelectedAgencies(index, as400AgenciesForIBZ.map(agency => ({
            ...agency,
            external_stop_sale: true,
          })));
          console.log(`Excepción IBZ: Inicializando agencias as400 para grupo ${groupKey}:`, JSON.stringify(as400AgenciesForIBZ, null, 2));
        }
      }
    });

    // Validar emails antes de guardar
    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
    for (const agency of agencyStore.selectedAgencies) {
      if (
        agency.email &&
        agency.email.length > 0 &&
        !agency.email.every(
          (email) =>
            email === "No tiene email" ||
            email === "NO ENVIAR" ||
            emailRegex.test(email)
        )
      ) {
        const invalidEmails = agency.email.filter(
          (email) =>
            email !== "No tiene email" &&
            email !== "NO ENVIAR" &&
            !emailRegex.test(email)
        );
        $q.notify({
          type: "negative",
          message: `Error al procesar agencias: Hay una agencia en ${agency.fee_id} - ${agency.agency_name} con el email '${invalidEmails.join(", ")}' no válido, borre el email o modifíquelo. Agencia ${agency.agency_id}`,
        });
        return;
      }
    }

    // Guardar agencias seleccionadas
    if (store.expandedGroups.size > 0 || Object.keys(selectedAgencies.value).length > 0) {
      const filteredSelectedAgencies = {};
      groupedSelectedFees.value.forEach((group, index) => {
        if (!store.expandedGroups.has(`${group.fee_id}-${group.origin}`)) {
          filteredSelectedAgencies[index] = group.agencies.filter(
            agency => !(userOffice === "IBZ" && agency.building_origin === "as400") &&
                      !(userOffice === "PMI" && ["binoli", "l'tur", "ltur", "corendon"].some(keyword => agency.agency_name?.toLowerCase().includes(keyword)))
          );
        } else if (selectedAgencies.value[index]?.length > 0) {
          filteredSelectedAgencies[index] = selectedAgencies.value[index];
        }
      });
      if (Object.keys(filteredSelectedAgencies).length > 0) {
        await agencyStore.saveSelectedAgencies(
          store.selectedFees,
          filteredSelectedAgencies,
          modifiedAgencies.value
        );

        // Actualizar storeFees.selectedFees con los emails de selectedAgencies
        store.selectedFees = store.selectedFees.map((fee) => {
          const selectedAgency = agencyStore.selectedAgencies.find(
            (agency) =>
              String(agency.agency_id) === String(fee.agency_id) &&
              agency.building_origin === fee.origin &&
              agency.fee_id === fee.fee_id
          );
          if (selectedAgency) {
            return {
              ...fee,
              emails: selectedAgency.email.filter(
                (email) => email && email !== "No tiene email" && email !== "NO ENVIAR"
              ),
            };
          }
          return fee;
        });
        console.log("storeFees.selectedFees después de actualizar emails:", JSON.stringify(store.selectedFees, null, 2));
      }
    }
    await processesStore.checkSchauinslandAgencies();
    storeStep.stepIncrement();
  } catch (error) {
    console.error("Error en handleNextStep:", error);
    $q.notify({
      type: "negative",
      message: `Error al guardar agencias: ${error.message}`,
    });
  }
};
const showNotifications = (group) => {
  if (!isNotifying) {
    isNotifying = true;
    $q.notify({
      type: "warning",
      message: "Comprueba las agencias y que sus emails sean correctos",
      timeout: 2000,
      position: "bottom",
      onDismiss: () => {
        isNotifying = false;
      },
    });

    const agenciesWithoutEmail = group.agencies.filter((agency) => {
      const emails = Array.isArray(agency.emails)
        ? agency.emails
        : agency.emails
        ? agency.emails.split(",").map((e) => e.trim())
        : [];
      return (
        emails.length === 0 ||
        emails.every((email) => email === "No tiene email" || email === "NO ENVIAR")
      );
    });

    if (agenciesWithoutEmail.length > 0) {
      let message;
      if (agenciesWithoutEmail.length === 1) {
        const agency = agenciesWithoutEmail[0];
        const emailStatus = agency.emails.includes("NO ENVIAR") ? "NO ENVIAR" : "No tiene email";
        message = `La agencia ${agency.agency_id} - ${
          agency.agency_name || "Sin nombre"
        } tiene ${emailStatus}`;
      } else {
        const ids = agenciesWithoutEmail
          .map((agency) => `"${agency.agency_id}"`)
          .join(", ");
        message = `Las agencias ${ids} no tienen emails`;
      }
      $q.notify({
        type: "warning",
        message,
        timeout: 8000,
        position: "bottom",
      });
    }
  }
};
</script>

<template>
  <div class="q-ma-none">
    <q-table
      v-if="!store.loading"
      dense
      flat
      bordered
      :rows="uniqueFees"
      :columns="columns"
      row-key="compositeKey"
      :selected-rows-label="getSelectedString"
      selection="multiple"
      v-model:selected="localSelectedFees"
      @row-click="onRowClick"
      @selection="handleSelection"
      :pagination="{ rowsPerPage: 0 }"
    >
      <template v-slot:top="props">
        <div class="col-4 q-table__title">
          Tarifas/Fees ({{ store.loadingPerCent }}% cargado)
        </div>
        <q-space />
        <q-btn
          v-if="hasAs400Fees"
          flat
          color="orange"
          label="AS400"
          class="q-mr-sm"
          @click="selectRowsByOrigin('as400')"
        >
          <q-tooltip>Seleccionar/Deseleccionar todas las tarifas de AS400</q-tooltip>
        </q-btn>
        <q-btn
          v-if="hasBacknetFees"
          flat
          color="cyan"
          label="Backnet"
          class="q-mr-sm"
          @click="selectRowsByOrigin('backnet')"
        >
          <q-tooltip>Seleccionar/Deseleccionar todas las tarifas de Backnet</q-tooltip>
        </q-btn>
        <q-btn @click="loadFromZero" :loading="store.loading"
          >VOLVER A CARGAR</q-btn
        >
        <q-btn
          flat
          round
          :icon="props.inFullscreen ? 'fullscreen_exit' : 'fullscreen'"
          @click="props.toggleFullscreen"
          class="q-ml-md"
        >
          <q-tooltip>Ver en Pantalla Completa</q-tooltip>
        </q-btn>
      </template>
    </q-table>
    <q-toolbar v-else>
      <div v-if="store.loading">
        <q-spinner /> Cargando datos... ({{ store.loadingPerCent }}%)
      </div>
      <div v-else-if="!store.fees.length">(Sin resultados)</div>
      <q-space />
      <q-btn
        v-if="hasAs400Fees"
        flat
        color="orange"
        label="AS400"
        class="q-mr-sm"
        @click="selectRowsByOrigin('as400')"
      >
        <q-tooltip>Seleccionar/Deseleccionar todas las tarifas de AS400</q-tooltip>
      </q-btn>
      <q-btn
        v-if="hasBacknetFees"
        flat
        color="cyan"
        label="Backnet"
        class="q-mr-sm"
        @click="selectRowsByOrigin('backnet')"
      >
        <q-tooltip>Seleccionar/Deseleccionar todas las tarifas de Backnet</q-tooltip>
      </q-btn>
      <q-btn @click="loadFromZero">VOLVER A CARGAR</q-btn>
    </q-toolbar>

    <div class="text-overline q-mt-md" v-if="store.selectedFees.length">
      <span class="q-table__title">Agencias/TTOO</span>:
      <div>
        <q-list>
          <q-expansion-item
            v-for="(group, index) in groupedSelectedFees"
            :key="index"
            :label="`ID: ${group.fee_id} (${group.origin}) ${group.fee_name} (${group.agencies.length} agencias)`"
            dense
            expand-icon="arrow_drop_down"
            @show="handleShowExpansion(group)"
            @hide="handleHideExpansion(group)"
          >
            <q-card>
              <q-card-section>
                <strong>Agencias afectadas:</strong>
                <q-table
                  dense
                  flat
                  bordered
                  :rows="group.agencies"
                  :columns="[
                    { name: 'selection' },
                    {
                      name: 'agency_id',
                      label: 'ID Agencia',
                      field: 'agency_id',
                      align: 'left',
                      sortable: true,
                    },
                    {
                      name: 'agency_name',
                      label: 'Nombre Agencia',
                      field: 'agency_name',
                      align: 'left',
                      sortable: true,
                    },
                    {
                      name: 'emails',
                      label: 'Emails',
                      field: 'emails',
                      align: 'left',
                      sortable: true,
                    },
                  ]"
                  row-key="agency_id"
                  selection="multiple"
                  :selected-rows-label="() => getSelectedAgenciesString(index)"
                  v-model:selected="selectedAgencies[index]"
                  @row-click="(evt, row) => onAgencyRowClick(evt, row, index)"
                >
                  <template v-slot:body-cell-emails="props">
                    <q-td :props="props" class="email-cell">
                      <div class="column full-width">
                        <div
                          v-if="
                            editingEmail?.groupIndex === index &&
                            editingEmail?.agencyIndex === props.rowIndex
                          "
                          class="edit-container"
                        >
                          <q-input
                            v-model="editedEmailValue"
                            dense
                            autofocus
                            placeholder="Nuevo email"
                            class="full-width-input"
                            @keyup.enter="saveEmail(group)"
                            @keyup.esc="cancelEditing"
                          >
                            <template v-slot:append>
                              <q-btn
                                flat
                                dense
                                round
                                icon="check"
                                @click="saveEmail(group)"
                              />
                              <q-btn
                                flat
                                dense
                                round
                                icon="close"
                                @click="cancelEditing"
                              />
                            </template>
                          </q-input>
                        </div>
                        <div v-else class="display-container">
                          <div
                            v-for="(email, emailIndex) in Array.isArray(
                              props.value
                            )
                              ? props.value
                              : props.value.split(',').map((e) => e.trim())"
                            :key="email"
                            class="email-item row items-center"
                          >
                            <span>{{ email }}</span>
                            <q-btn
                              flat
                              dense
                              round
                              icon="edit"
                              size="sm"
                              class="q-ml-sm"
                              @click="
                                startEditing(
                                  index,
                                  props.rowIndex,
                                  emailIndex,
                                  email
                                )
                              "
                            />
                            <q-btn
                              v-if="
                                emailIndex ===
                                (Array.isArray(props.value)
                                  ? props.value
                                  : props.value.split(',').map((e) => e.trim())
                                ).length -
                                  1
                              "
                              flat
                              round
                              icon="add"
                              size="sm"
                              class="q-ml-sm"
                              @click="addEmail(group, props.rowIndex)"
                            />
                          </div>
                        </div>
                      </div>
                    </q-td>
                  </template>
                </q-table>
              </q-card-section>
            </q-card>
          </q-expansion-item>
        </q-list>
      </div>
    </div>

    <q-stepper-navigation>
      <q-btn
        @click="handleNextStep"
        color="primary"
        label="Siguiente"
        :loading="agencyStore?.loading ?? false"
        :disable="agencyStore?.loading ?? false"
      />
      <StopSalesEscBtnComponent
        @click="previousStep"
        @escPressed="previousStep"
      />
    </q-stepper-navigation>
  </div>
</template>

<style scoped>
.email-cell {
  min-width: 200px;
  max-width: none;
  white-space: nowrap;
}

.edit-container {
  width: flex;
  min-width: 300px;
}

.full-width {
  width: 100%;
}

.display-container {
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  align-items: center;
  gap: 8px;
  overflow: visible;
}

.email-item {
  display: flex;
  align-items: center;
  margin-right: 12px;
}

.email-item span {
  white-space: nowrap;
}

.my-sticky-header-column-table td:first-child {
  background-color: grey;
  position: sticky;
  left: 0;
}

.my-sticky-header-column-table th:first-child {
  position: sticky;
  left: top;
  z-index: 0;
}

.my-sticky-header-column-table thead tr th:nth-child {
  position: sticky;
  top: 0;
  z-index: 0;
  background: grey;
}

.my-sticky-header-column-table tbody {
  scroll-margin-top: 48px;
}
</style>