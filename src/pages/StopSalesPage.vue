<script setup>
import { onMounted, ref, nextTick} from "vue";

// Componentes
import StopSalesBuildingsComponet from "src/components/StopSales/StopSalesBuildingsComponent.vue";
import StopSalesGroupsComponent from "src/components/StopSales/StopSalesGroupsComponent.vue";
import StopSalesPeriodsComponet from "src/components/StopSales/StopSalesPeriodsComponet.vue";
import StopSalesAccoComponent from "src/components/StopSales/StopSalesAccoComponent.vue";
import StopSalesContractsComponent from "src/components/StopSales/StopSalesContractsComponent.vue";
import StopSalesFeesComponent from "src/components/StopSales/StopSalesFeesComponent.vue";
import StopSalesProcessesComponent from "src/components/StopSales/StopSalesProcessesComponent.vue";
import AttachEmailComponent from "src/components/StopSales/Processes/AttachEmailComponent.vue";
import GlobalSeeStoresComponent from "src/components/Global/GlobalSeeStoresComponent.vue";
import BuildingInfoComponent from "src/components/StopSales/BuildingInfoComponent.vue";
import StopSalesActionsComponent from "src/components/StopSales/StopSalesActionsComponent.vue";
import EmailService from "src/services/EmailService";
import AgencyService from "src/services/AgencyService";

// Store
import useStepperStore from "src/stores/stepper-store.js";
const storeStep = useStepperStore();
import useBuildingsStore from "src/stores/buildings-store";
const storeBuildings = useBuildingsStore();
import useGroupsStore from "src/stores/groups-store";
const storeGroups = useGroupsStore();
import useActionsStore from "src/stores/actions-store";
const storeActions = useActionsStore();
import useGlobalStore from "src/stores/global-store";
const storeGlobal = useGlobalStore();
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
import { useAgencyStore } from "src/stores/agency-store";
const storeAgency = useAgencyStore();
import { useProcessesStore } from "src/stores/processes-store";
const storeProcesses = useProcessesStore();
import { Dialog } from "quasar";

const height = ref(500);

onMounted(() => {
  height.value = window.innerHeight - 60;
  storeStep.step = 1;
  eliminarDatosLocales([
    "buildings",
    "groups",
    "periods",
    "fees",
    "agencias",
    "emails",
  ]);
});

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

const splitterModel = ref(86);
const attachData = ref(false);

const changeSplitter = () => {
  storeEmails.originalInfoExtra = "";
  splitterModel.value = 85;
  if (attachData.value) {
    splitterModel.value = 72;
  }
};

import BatchService from "src/services/BatchService";
import stores from "src/stores";

const loading = ref(false);
const progress = ref(0);
// Método para enviar la información al servicio
const submitBatch = async () => {
  console.log("Selected action:", storeActions.selectedActions.value);
  console.log("Available actions:", storeActions.actions);
  let action_id = storeActions.selectedActions?.value || 0;
  console.log("Action ID asignado:", action_id);

  let office_group_id;
  switch (storeGlobal.globalUser.user_office) {
    case "PMI":
      office_group_id = 1;
      break;
    case "AGP":
      office_group_id = 2;
      break;
    case "IBZ":
      office_group_id = 3;
      break;
    default:
      office_group_id = null;
      console.error("Oficina desconocida:", storeGlobal.globalUser.user_office);
  }
  let username = storeGlobal.globalUser.name;

  const batchData = {
    name: storeActions.selectedActions.label,
    username,
    office_group_id,
    action_id,
    additional_info: null,
    state_id: 3,
  };

  const batchDataAccommodations = storeAccos.selectedAccos.map((obj) => ({
    ...obj,
  }));
  const batchDataContract = storeContracts.selectedContracts.map((obj) => ({
    ...obj,
  }));
  const batchDataFee = storeFees.selectedFees.map((obj) => ({ ...obj }));

  let batch_id_created = null;
  const errors = [];
  let hasError = false;
  let emailProcessId = null; // Inicializar emailProcessId
  const hasEmailProcess = storeProcesses.selectedProcesses.some(
    (process) => process.id === "4"
  );

  try {
    loading.value = true;
    progress.value = 0;

    // CREAMOS EL BATCH
    try {
      const batchRequest = await BatchService.saveBatch(batchData);
      if (!batchRequest.success) {
        throw new Error("No se ha podido crear batch");
      }
      batch_id_created = batchRequest.data.id;
    } catch (error) {
      console.error("Error al crear batch:", error.message);
      Dialog.create({
        title: "Error crítico",
        message: "No se pudo crear el batch. Por favor, intenta de nuevo.",
        ok: { label: "OK", color: "negative" },
        persistent: true,
      }).onOk(() => {
        storeStep.step = 1;
        eliminarDatosLocales([
          "buildings",
          "groups",
          "periods",
          "fees",
          "agencias",
          "emails",
        ]);
        attachData.value = false;
        splitterModel.value = 85;
      });
      return;
    }
    progress.value += 0.10;
    // AÑADIMOS LOS PERIODOS A BATCH_DATES
    const batchDataDates = storePeriods.selectedPeriods.map((period) => ({
      batch_id: batch_id_created,
      start_date: period.dates.from.replace(/\//g, "-"),
      end_date: period.dates.to.replace(/\//g, "-"),
    }));
    const dateIdsMap = new Map();

    try {
      for (const batchDate of batchDataDates) {
        const batchDateRequest = await BatchService.saveBatchDate(batchDate);
        if (!batchDateRequest.success) {
          throw new Error(
            `No se ha podido crear el batch date para ${batchDate.start_date} - ${batchDate.end_date}`
          );
        }
        const dateKey = `${batchDate.start_date}-${batchDate.end_date}`;
        dateIdsMap.set(dateKey, batchDateRequest.data.id);
        console.log(
          `Batch Date guardado: ${batchDate.start_date} - ${batchDate.end_date}, ID: ${batchDateRequest.data.id}`
        );
      }
    } catch (error) {
      hasError = true;
      errors.push({
        step: "batch_dates",
        comment: "Fracasado en el paso de guardado de fechas",
        process_message: `Fracasado durante el guardado de batch dates: ${error.message}`,
        error,
      });
      console.error(`Error al guardar batch dates:`, error.message);
    }
    progress.value += 0.10;

// Preparar y guardar batchDataAccommodations
batchDataAccommodations.forEach((obj) => {
      obj.batch_id = batch_id_created;
      obj.building_id = obj.id_building;
      delete obj.id_building;
      obj.accommodation_code = obj.code;
      delete obj.code;
      obj.building_origin = obj.origin || "unknown";
    obj.accommodation_name = obj.name;
      delete obj.name;
      delete obj.description;
      delete obj.origin;
      if (obj.building_origin === "as400") {
        obj.accommodation_id = obj.accommodation_code;
      } else {
        obj.accommodation_id = obj.id_accommodation || obj.accommodation_code;
        delete obj.id_accommodation;
      }
      const dateKey = `${obj.start_contract_data}-${obj.finish_contract_data}`;
      obj.dates_id = dateIdsMap.get(dateKey);
      if (!obj.dates_id) {
        console.warn(`No se encontró dates_id para las fechas ${dateKey}`);
      }
    });

    try {
      for (const batchAccommodation of batchDataAccommodations) {
        const batchAccommodationRequest = await BatchService.saveBatchAccommodation(batchAccommodation);
        if (!batchAccommodationRequest.success || !batchAccommodationRequest.data?.id) {
          const errorMessage =
            batchAccommodationRequest.error ||
            `No se ha podido crear el batch accommodation para ${batchAccommodation.accommodation_name}`;
          hasError = true;
          errors.push({
            step: "batch_accommodations",
            comment: "Fracasado en el paso de acomodaciones",
            process_message: "Fracasado en el paso de acomodaciones",
            error: new Error(errorMessage),
            backend_error: batchAccommodationRequest.error || errorMessage,
          });
          console.error(`Error al guardar batch accommodation: ${errorMessage}`);
          continue; // Continuar con el siguiente para no interrumpir el bucle
        }
        // Asignar el ID generado
        batchAccommodation.batch_accommodation_id = batchAccommodationRequest.data.id;
        console.log(
          `Batch Accommodation guardado: ${batchAccommodation.accommodation_name}, dates_id: ${batchAccommodation.dates_id}, batch_accommodation_id: ${batchAccommodation.batch_accommodation_id}`
        );
      }
    } catch (error) {
      console.error(`Error general al guardar batch accommodations:`, error.message);
      hasError = true;
      errors.push({
        step: "batch_accommodations",
        comment: "Fracasado en el paso de acomodaciones",
        process_message: `Error general al guardar batch accommodations: ${error.message}`,
        error,
      });
    }
progress.value += 0.10;
    // Guardar batch_allocations solo si action_id es 15 o 16
   if ([15, 16, 17, 18].includes(action_id) && storeAccos.batchAllocations.length > 0) {
      console.log('batchAllocations antes de guardar:', JSON.stringify(storeAccos.batchAllocations, null, 2));
      const { hasError: allocHasError, errors: allocErrors } = await saveBatchAllocations(batch_id_created, action_id, batchDataAccommodations);
      if (allocHasError) {
        hasError = true;
        errors.push(...allocErrors);
      }
      progress.value += 0.10;
    } else {
      console.log(`No se guardan batch_allocations: action_id=${action_id}, batchAllocations.length=${storeAccos.batchAllocations.length}`);
      progress.value += 0.10;
    }

    async function saveBatchAllocations(batch_id_created, action_id, batchAccommodations) {
      const errors = [];
      let hasError = false;

      // Validar si debemos procesar allocations
      if (![15, 16, 17, 18].includes(action_id)) {
  console.log(`Omitiendo guardado de batch_allocations: action_id ${action_id} no es 15, 16, 17 ni 18`);
  return { hasError, errors };
}

      if (!storeAccos.batchAllocations.length) {
        console.log('No hay batchAllocations para guardar');
        return { hasError, errors };
      }

      // Mapear batch_accommodations por accommodation_code, building_origin y dates_id
      const accommodationMap = new Map();
      batchAccommodations.forEach((acc) => {
        if (acc.batch_accommodation_id) {
          const key = `${acc.accommodation_code}-${acc.building_origin}-${acc.dates_id}`;
          accommodationMap.set(key, acc.batch_accommodation_id);
          console.log(`Mapeado accommodation: ${key} -> ${acc.batch_accommodation_id}`);
        } else {
          console.warn(`No batch_accommodation_id para ${acc.accommodation_code}-${acc.building_origin}, dates_id: ${acc.dates_id}`);
          hasError = true;
          errors.push({
            step: 'batch_allocations',
            comment: 'Fracasado en el paso de allocations',
            process_message: `No batch_accommodation_id para ${acc.accommodation_code}-${acc.building_origin}`,
            error: new Error(`No batch_accommodation_id para ${acc.accommodation_code}-${acc.building_origin}`)
          });
        }
      });

      // Si no hay mapeos válidos, detener el proceso
      if (accommodationMap.size === 0) {
        console.error('No hay accommodation_ids válidos para guardar batch_allocations');
        hasError = true;
        errors.push({
          step: 'batch_allocations',
          comment: 'Fracasado en el paso de allocations',
          process_message: 'No se encontraron accommodation_ids válidos',
          error: new Error('No hay accommodation_ids válidos')
        });
        return { hasError, errors };
      }

      // Mapear allocation_value para as400
      const as400AllocationMap = {
        'Tercer ocupante': '1',
        'Tercer adulto': '2',
        'Tercer chd': '3',
      };

      for (const allocation of storeAccos.batchAllocations) {
        try {
          // Obtener acomodación correspondiente
          const acco = storeAccos.selectedAccos.find(
            (a) => (a.id || a.code) === allocation.accommodationId && a.origin === allocation.origin
          );
          if (!acco) {
            throw new Error(`No se encontró acomodación para ${allocation.accommodationId}-${allocation.origin}`);
          }

          // Obtener dates_id
          const dateKey = `${acco.start_contract_data}-${acco.finish_contract_data}`;
          const dates_id = dateIdsMap.get(dateKey);
          if (!dates_id) {
            throw new Error(`No se encontró dates_id para ${dateKey}`);
          }

          // Obtener accommodation_id
          const accKey = `${allocation.code}-${allocation.origin}-${dates_id}`;
          const accommodation_id = accommodationMap.get(accKey);
          if (!accommodation_id) {
            console.log('Claves disponibles en accommodationMap:', Array.from(accommodationMap.keys()));
            throw new Error(`No se encontró accommodation_id para ${accKey}`);
          }

          // Formatear allocation_value según origen
          let formattedAllocationValue;
         if (allocation.origin === 'backnet') {
  if (!allocation.allocationValue || isNaN(allocation.allocationValue)) {
    throw new Error(`Valor de allocation inválido para backnet: ${allocation.allocationValue}`);
  }
  // Solo añadir _0 para action_id 15 y 16
  formattedAllocationValue = [15, 16].includes(action_id) 
    ? `${allocation.allocationValue}_0` 
    : allocation.allocationValue;
          } else if (allocation.origin === 'as400') {
            formattedAllocationValue = as400AllocationMap[allocation.allocationValue];
            if (!formattedAllocationValue) {
              throw new Error(`Valor de allocation inválido para as400: ${allocation.allocationValue}`);
            }
          } else {
            throw new Error(`Origen desconocido: ${allocation.origin}`);
          }

          const allocationData = {
            batch_id: batch_id_created,
            action_id,
            accommodation_id,
            allocation_value: formattedAllocationValue,
          };

          console.log('Enviando allocationData:', JSON.stringify(allocationData, null, 2));

          const allocationRequest = await BatchService.saveBatchAllocation(allocationData);
          if (!allocationRequest.success) {
            throw new Error(allocationRequest.message || `Error al guardar allocation para ${allocation.code}`);
          }
          console.log(`Batch Allocation guardado: ${allocation.code}-${allocation.origin}, value: ${formattedAllocationValue}, accommodation_id: ${accommodation_id}`);
        } catch (error) {
          hasError = true;
          errors.push({
            step: 'batch_allocations',
            comment: 'Fracasado en el paso de allocations',
            process_message: `Fracasado durante el guardado de batch allocation para ${allocation.code}: ${error.message}`,
            error,
          });
          console.error(`Error al guardar allocation para ${allocation.code}:`, error.message);
        }
      }
progress.value += 0.10;
      return { hasError, errors };
    }
    // Preparar y guardar batchDataBuildings
    const selectedOrigins = new Set(
      storeAccos.selectedAccos.map((acco) => acco.origin)
    );
    const batchDataBuildings = storeGroups.selectedGroups
      .filter((group) => selectedOrigins.has(group.origin))
      .map((group) => {
        const building = storeBuildings.buildings.find(
          (b) =>
            Number(b.id_building) === Number(group.id_building) &&
            b.origin.toLowerCase() === group.origin.toLowerCase()
        );
        return {
          batch_id: batch_id_created,
          building_id: String(group.id_building),
          building_origin: group.origin,
          building_name: building
            ? building.name
            : storeBuildings.selectedBuilding?.name || "Unknown Hotel",
        };
      });

    try {
      for (const batchBuilding of batchDataBuildings) {
        const batchBuildingRequest = await BatchService.saveBatchBuilding(
          batchBuilding
        );
        if (!batchBuildingRequest.success) {
          throw new Error(
            `No se ha podido crear el batch building para ${batchBuilding.building_id}(${batchBuilding.building_origin})`
          );
        }
        console.log(
          `Batch Building guardado: ${batchBuilding.building_id}(${batchBuilding.building_origin}) - ${batchBuilding.building_name}`
        );
      }
    } catch (error) {
      hasError = true;
      errors.push({
        step: "batch_buildings",
        comment: "Fracasado en el paso de edificios",
        process_message: `Fracasado durante el guardado de batch buildings: ${error.message}`,
        error,
      });
      console.error(`Error al guardar batch buildings:`, error.message);
    }
progress.value += 0.10;
    // Preparar y guardar batchDataContracts
    batchDataContract.forEach((obj) => {
  obj.batch_id = batch_id_created;
  obj.building_id = obj.id_building;
  obj.building_origin = obj.origin;
  delete obj.id_building;
  obj.contract_name = obj.contract_name;
  obj.contract_id = obj.id_contract;
  delete obj.id_contract;
  delete obj.origin;
});

const contractIdMap = new Map();
try {
  for (const batchContract of batchDataContract) {
    const batchContractRequest = await BatchService.saveBatchContracts(batchContract);
    if (!batchContractRequest.success) {
      throw new Error(`No se ha podido crear el batch contract para ${batchContract.contract_id}`);
    }
    const key = `${batchContract.contract_id}-${batchContract.building_origin}`;
    contractIdMap.set(key, batchContractRequest.data.id);
    console.log(`Batch Contract guardado: contract_id=${batchContract.contract_id}, batch_contract_id=${batchContractRequest.data.id}`);
  }

  // Guardar batch regimes si es cierre de régimen
  if (storeActions.selectedActions.hint) {
  for (const contract of batchDataContract) {
    const key = `${contract.contract_id}-${contract.building_origin}`;
    const batchContractId = contractIdMap.get(key);
    if (batchContractId && contract.selected_regime_codes?.length > 0) {
      for (const codeRegime of contract.selected_regime_codes) {
        // Buscar el regime_code_stps correspondiente en regime_details
        const regimeDetail = contract.regime_details?.find(
          (detail) => detail.regime_code === codeRegime
        );
        const batchRegimeData = {
          batch_id: batch_id_created,
          contract_id: batchContractId,
          action_id: action_id,
          code_regime: codeRegime,
          code_regime_stps: contract.building_origin === 'as400' ? null : (regimeDetail?.regime_code_stps ?? null)
        };
        try {
          const batchRegimeRequest = await BatchService.saveBatchRegimes(batchRegimeData);
          if (!batchRegimeRequest.success) {
            throw new Error(`No se ha podido crear el batch regime para ${codeRegime}`);
          }
          console.log(`Batch Regime guardado: contract_id=${batchContractId}, code_regime=${codeRegime}, code_regime_stps=${batchRegimeData.code_regime_stps}`);
        } catch (error) {
          hasError = true;
          errors.push({
            step: "batch_regimes",
            comment: "Fracasado en el paso de regímenes",
            process_message: `Fracasado durante el guardado de batch regime ${codeRegime}: ${error.message}`,
            error,
          });
          console.error(`Error al guardar batch regime para contract_id=${batchContractId}, code_regime=${codeRegime}:`, error.message);
        }
      }
    }
  }
}
} catch (error) {
  hasError = true;
  errors.push({
    step: "batch_contracts",
    comment: "Fracasado en el paso de contratos",
    process_message: `Fracasado durante el guardado de batch contracts: ${error.message}`,
    error,
  });
  console.error(`Error al guardar batch contracts:`, error.message);
}
progress.value += 0.10;
    // Preparar y guardar batch_fees
    const groupedFees = (storeFees.selectedFees || []).reduce((acc, fee) => {
      const key = `${fee.fee_id}-${fee.origin}`;
      const isExpanded = storeFees.expandedGroups.has(key);

      let includeAgency = false;
      if (!isExpanded) {
        includeAgency = true;
      } else {
        const selectedAgenciesForFee = (
          storeAgency.selectedAgencies || []
        ).filter(
          (agency) =>
            agency.fee_id === fee.fee_id &&
            agency.building_origin === fee.origin
        );
        includeAgency = selectedAgenciesForFee.some(
          (agency) => agency.agency_id === fee.agency_id
        );
      }

      if (!acc[key]) {
        acc[key] = {
          batch_id: batch_id_created,
          building_id: fee.id_building,
          building_origin: fee.origin,
          fee_id: fee.fee_id,
          fee_name: fee.fee_name,
          agency_ids: new Set(),
          agency_names: new Set(),
        };
      }

      if (includeAgency && fee.agency_id) {
        acc[key].agency_ids.add(fee.agency_id);
        if (fee.agency_name) acc[key].agency_names.add(fee.agency_name);
      }

      return acc;
    }, {});

    const batchDataFee = Object.values(groupedFees)
      .filter((fee) => fee.agency_ids.size > 0)
      .map((fee) => ({
        batch_id: fee.batch_id,
        building_id: fee.building_id,
        building_origin: fee.building_origin,
        fee_id: fee.fee_id,
        fee_name: fee.fee_name,
        agency_id: Array.from(fee.agency_ids).join(","),
        agency_name: Array.from(fee.agency_names).join(","),
      }));

    const batchFeeIds = new Map();
    const migratedKeys = new Set();
progress.value += 0.10;
    try {
      if (batchDataFee.length === 0 && storeFees.selectedFees.length > 0) {
        throw new Error(
          "No hay agencias válidas para los fees seleccionados. Por favor, selecciona al menos una agencia para las tarifas desplegadas o verifica las tarifas no desplegadas."
        );
      }
      for (const batchFee of batchDataFee) {
        const batchFeeRequest = await BatchService.saveBatchFees(batchFee);
        if (!batchFeeRequest.success) {
          throw new Error(
            `No se ha podido crear el batch fee para ${batchFee.fee_id}: ${
              batchFeeRequest.message || "Error desconocido"
            }`
          );
        }
        const key = `${batchFee.fee_id}-${batchFee.building_origin}`;
        batchFeeIds.set(key, batchFeeRequest.data.id);
        storeFees.selectedFees = storeFees.selectedFees.map((fee) => {
          if (
            fee.fee_id === batchFee.fee_id &&
            fee.origin === batchFee.building_origin
          ) {
            return { ...fee, batch_fee_id: batchFeeRequest.data.id };
          }
          return fee;
        });
        const feeEntries = storeFees.selectedFees.filter(
          (fee) =>
            fee.fee_id === batchFee.fee_id &&
            fee.origin === batchFee.building_origin &&
            fee.agency_id
        );
        for (const fee of feeEntries) {
          const oldKey = `${fee.agency_id}-${fee.fee_id}`;
          const newKey = `${fee.agency_id}-${fee.batch_fee_id}`;
          if (
            !migratedKeys.has(oldKey) &&
            storeAgency.externalAgencyStates[oldKey] !== undefined
          ) {
            storeAgency.setExternalAgencyState(
              fee.agency_id,
              fee.batch_fee_id,
              storeAgency.externalAgencyStates[oldKey]
            );
            delete storeAgency.externalAgencyStates[oldKey];
            migratedKeys.add(oldKey);
            console.log(
              `Estado migrado de ${oldKey} a ${newKey}:`,
              storeAgency.externalAgencyStates[newKey]
            );
          }
        }
        console.log(`Batch Fee guardado:`, {
          fee_id: batchFee.fee_id,
          building_origin: batchFee.building_origin,
          agency_id: batchFee.agency_id,
          agency_name: batchFee.agency_name,
          id: batchFeeRequest.data.id,
        });
      }
    } catch (error) {
      hasError = true;
      errors.push({
        step: "batch_fees",
        comment: "Fracasado en el paso de tarifas",
        process_message: `Fracasado durante el guardado de batch fees: ${error.message}`,
        error,
      });
      console.error(`Error al guardar batch fees:`, error.message);
      Dialog.create({
        title: "Error en tarifas",
        message: error.message,
        ok: { label: "OK", color: "negative" },
        persistent: true,
      }).onOk(() => {
        storeStep.step = 1;
        eliminarDatosLocales([
          "buildings",
          "groups",
          "periods",
          "fees",
          "agencias",
          "emails",
        ]);
        attachData.value = false;
        splitterModel.value = 85;
      });
      return;
    }
progress.value += 0.10;
    try {
      for (const batchFee of batchDataFee) {
        const feeKey = `${batchFee.fee_id}-${batchFee.building_origin}`;
        const batchFeeId = batchFeeIds.get(feeKey);
        if (!batchFeeId) {
          console.warn(`No se encontró batch_fee_id para ${feeKey}`);
          continue;
        }
        const agencyIds = batchFee.agency_id.split(",");
        const agencyNames = batchFee.agency_name.split(",");

        for (let i = 0; i < agencyIds.length; i++) {
          const agencyId = agencyIds[i].trim();
          const agencyName = agencyNames[i] ? agencyNames[i].trim() : "Unknown Agency";

          if (batchFee.building_origin !== "as400") {
            continue;
          }
          console.log(`Consultando agencia ${agencyId} con building_origin: ${batchFee.building_origin}`);

          try {
            const agencyData = await AgencyService.getAgency(agencyId, batchFee.building_origin);
            console.log(`Respuesta de AgencyService.getAgency para ${agencyId}:`, agencyData);

            const isExternalStopSale =
              agencyData &&
              (agencyData.external_stop_sale === 1 ||
               agencyData.external_stop_sale === "1" ||
               agencyData.external_stop_sale === true);

            if (!isExternalStopSale) {
              console.log(
                `Omitiendo agencia ${agencyId} (${agencyName}): external_stop_sale no es 1 (valor: ${agencyData?.external_stop_sale})`
              );
              continue;
            }

            const stateKey = `${agencyId}-${batchFeeId}`;
            const state = storeAgency.externalAgencyStates[stateKey] || false;

            const externalAgencyStateData = {
              batch_id: batch_id_created,
              batch_fee_id: batchFeeId,
              agency_id: agencyId,
              agency_name: agencyName,
              state: state,
            };

            console.log("Guardando external_agency_state:", externalAgencyStateData);

            const externalAgencyStateRequest = await AgencyService.createOrUpdateExternalAgencyState(
              externalAgencyStateData
            );
            console.log(
              `Estado de agencia ${agencyId} guardado con éxito para batch_fee_id ${batchFeeId}`,
              externalAgencyStateRequest
            );
          } catch (error) {
            console.error(`Error al procesar agencia ${agencyId}:`, error.message);
            hasError = true;
            errors.push({
              step: "external_agency_states",
              comment: `Error al procesar agencia ${agencyId}`,
              process_message: `Error al verificar o guardar estado de agencia ${agencyId}: ${error.message}`,
              error,
            });
          }
        }
      }
      console.log("Todos los estados de agencias externas guardados con éxito");
    } catch (error) {
      hasError = true;
      errors.push({
        step: "external_agency_states",
        comment: "Fracasado en el paso de estados de agencias externas",
        process_message: `Fracasado durante el guardado de external_agency_states: ${error.message}`,
        error,
      });
      console.error("Error al guardar external_agency_states:", error.message);
    }
progress.value += 0.09;
    // Guardar order buildings
    let orderBuildingId = null;
    if (storeEmails.isAttachOrderChecked && storeEmails.originalInfoExtra) {
      const batchDataOrderBuildings = storeGroups.selectedGroups.map(
        (group) => ({
          batch_id: batch_id_created,
          building_id: String(group.id_building || group.id_edificio),
          building_origin: group.origin,
          order_building: storeEmails.originalInfoExtra || null,
        })
      );

      try {
        const batchOrderBuilding = batchDataOrderBuildings[0];
        const batchOrderBuildingRequest = await BatchService.saveOrderBuilding(
          batchOrderBuilding
        );
        if (!batchOrderBuildingRequest.success) {
          throw new Error(
            `No se ha podido crear el order building: ${
              batchOrderBuildingRequest.message || "Error desconocido"
            }`
          );
        }
        orderBuildingId = batchOrderBuildingRequest.data.id;
        console.log(
          "Order Building guardado con éxito:",
          batchOrderBuildingRequest.data
        );

        for (let i = 1; i < batchDataOrderBuildings.length; i++) {
          const additionalRequest = await BatchService.saveOrderBuilding(
            batchDataOrderBuildings[i]
          );
          if (!additionalRequest.success) {
            console.warn(
              `No se pudo guardar order building adicional: ${additionalRequest.message}`
            );
          }
        }
      } catch (error) {
        hasError = true;
        errors.push({
          step: "order_buildings",
          comment: "Fracasado en el paso de órdenes de edificios",
          process_message: `Fracasado durante el guardado de order buildings: ${error.message}`,
          error,
        });
        console.error(`Error al guardar order buildings:`, error.message);
      }
    }
progress.value += 0.09;
    // Crear batch_state
    try {
      const batchStateData = {
        batch_id: batch_id_created,
        state_id: hasError ? 7 : 3,
        comment: hasError ? errors[0].comment : "Batch creado",
        show_in_monitor: true,
        critical: false,
      };
      const batchStateRequest = await BatchService.saveBatchState(
        batchStateData
      );
      if (!batchStateRequest.success) {
        throw new Error("No se ha podido crear el batch state");
      }
      console.log("Batch State creado con éxito:", batchStateRequest.data);

      // Crear batch_processes y asignar emailProcessId para process_id: 4
      const batchDataProcesses = storeProcesses.selectedProcesses
        .filter((process) => {
          if (process.id === "4") {
            const isAnyCheckboxChecked =
              storeEmails.isGeneralChecked ||
              storeEmails.isAdicionalChecked ||
              storeEmails.isConfirmHotelChecked ||
              storeEmails.isAttachOrderChecked;
               const hasValidEmails = storeEmails.emails.length > 0;
             if (!isAnyCheckboxChecked || !hasValidEmails) {
        console.log(
          "Omitiendo process_id 4: ningún checkbox seleccionado o no hay emails preparados"
        );
              return false;
            }
          }
          return true;
        })
        .map((process) => ({
          batch_id: batch_id_created,
          process_id: process.id,
          action_id: storeActions.selectedActions?.value || 0,
          state_id: hasError ? 7 : 3,
          process_message: hasError ? errors[0].comment : "PENDIENTE PARA ENVIOS",
          error: hasError,
        }));

      for (const batchProcess of batchDataProcesses) {
        try {
          const batchProcessRequest = await BatchService.saveBatchProcess(
            batchProcess
          );
          if (!batchProcessRequest.success) {
            throw new Error(
              `No se ha podido crear el batch process ${batchProcess.process_id}: ${batchProcessRequest.message}`
            );
          }
          console.log(
            `Batch Process ${batchProcess.process_id} creado correctamente, ID: ${batchProcessRequest.data.id}`
          );
          // Asignar emailProcessId para process_id: 4
          if (batchProcess.process_id === "4") {
            emailProcessId = batchProcessRequest.data.id;
          }
        } catch (error) {
          console.error(
            `Error al crear batch process ${batchProcess.process_id}:`,
            error.message
          );
          hasError = true;
          errors.push({
            step: "batch_processes",
            comment: `Error al crear batch process ${batchProcess.process_id}`,
            process_message: `Error: ${error.message}`,
            error,
          });
          // Si falla el batch_process con process_id: 4, marcar emailProcessId como null
          if (batchProcess.process_id === "4") {
            emailProcessId = null;
          }
        }
      }
    } catch (error) {
      hasError = true;
      console.error("Error al crear batch state o processes:", error.message);
      errors.push({
        step: "batch_state_processes",
        comment: "Fracasado en el paso de creación de estado o procesos",
        process_message: `Error: ${error.message}`,
        error,
      });
    }
progress.value += 0.09;
    // Guardar emails
    console.log(
      "Estado antes de guardar emails:",
      {
        hasEmailProcess,
        emailCount: storeEmails.emails.length,
        emailProcessId,
        checkboxes: {
          isGeneralChecked: storeEmails.isGeneralChecked,
          isAdicionalChecked: storeEmails.isAdicionalChecked,
          isConfirmHotelChecked: storeEmails.isConfirmHotelChecked,
          isAttachOrderChecked: storeEmails.isAttachOrderChecked,
        },
      }
    );

    if (hasEmailProcess && storeEmails.emails.length > 0) {
      if (!emailProcessId) {
        hasError = true;
        errors.push({
          step: "emails",
          comment: "No se creó el batch process para enviar emails",
          process_message: "Fallo: No se asignó ID para process_id 4",
          error: new Error("No se creó el batch process para process_id: 4"),
        });
        console.error("No se puede guardar emails: emailProcessId es null");
        Dialog.create({
          title: "Error en el proceso de emails",
          message: "No se pudo crear el proceso para enviar emails. Por favor, intenta de nuevo.",
          ok: { label: "OK", color: "negative" },
          persistent: true,
        }).onOk(() => {
          storeStep.step = 1;
          eliminarDatosLocales([
            "buildings",
            "groups",
            "periods",
            "fees",
            "agencias",
            "emails",
          ]);
          attachData.value = false;
          splitterModel.value = 85;
        });
        return;
      }

      const agencyBuildingMap = new Map();
      const validEmailAgencies = new Set();

      storeFees.selectedFees.forEach((fee) => {
        const key = `${fee.fee_id}-${fee.origin}`;
        if (storeFees.expandedGroups.has(key) && fee.agency_id) {
          const selectedAgenciesForFee = (
            storeAgency.selectedAgencies || []
          ).filter(
            (agency) =>
              agency.fee_id === fee.fee_id &&
              agency.building_origin === fee.origin
          );
          const isSelected = selectedAgenciesForFee.some(
            (agency) => agency.agency_id === fee.agency_id
          );
          if (isSelected) {
            const emails = Array.isArray(fee.emails)
              ? fee.emails
              : fee.emails
              ? fee.emails.split(",").map((e) => e.trim())
              : [];
            const validAgencyEmails = emails.filter(
              (email) => email && email !== "No hay email"
            );
            if (validAgencyEmails.length > 0) {
              agencyBuildingMap.set(
                fee.agency_id,
                `${fee.id_building}(${fee.origin})`
              );
              validEmailAgencies.add(fee.agency_id);
            }
          }
        }
      });

      console.log("Mapa de agency_id a building_id:", [
        ...agencyBuildingMap.entries(),
      ]);

      const allBuildingIds = storeGroups.groups
        .map((group) => {
          const id = String(group.id_building || group.id_edificio);
          const origin = group.origin || "unknown";
          return id && origin ? `${id}(${origin})` : null;
        })
        .filter((item) => item)
        .join(",");

      try {
        for (const email of storeEmails.emails) {
          if (
            email.agency_id !== "0000" &&
            !validEmailAgencies.has(email.agency_id) &&
            email.agency_name !== "Remitente Adicional" &&
            email.agency_name !== "Confirmacion al hotel"
          ) {
            console.log(
              `Omitiendo email para agency_id ${email.agency_id}: no es una agencia válida`
            );
            continue;
          }

          let buildingId = email.building_id || "";
          let hotelNamesWithOrigin = "Unknown Hotel";

          if (email.agency_name === "Confirmacion al hotel") {
            if (buildingId) {
              const match = buildingId.match(/^(\d+)\(([^)]+)\)$/);
              if (match) {
                const id = match[1];
                const origin = match[2];
                const building = storeBuildings.buildings.find(
                  (b) =>
                    Number(b.id_building) === Number(id) &&
                    b.origin.toLowerCase() === origin.toLowerCase()
                );
                hotelNamesWithOrigin = building ? building.name : "Unknown Hotel";
              }
            }
          } else if (email.agency_id === "0000") {
      buildingId = email.building_id || allBuildingIds || "";
      hotelNamesWithOrigin =
        storeGroups.selectedGroups
          .map((group) => {
            const building = storeBuildings.buildings.find(
              (b) =>
                Number(b.id_building) === Number(group.id_building) &&
                b.origin.toLowerCase() === group.origin.toLowerCase()
            );
            return building ? building.name : null;
          })
          .filter((name) => name)
          .join(", ") || "Unknown Hotel";
    } else {
      buildingId =
        email.building_id || agencyBuildingMap.get(email.agency_id) || "";
      const match = buildingId.match(/^(\d+)\(([^)]+)\)$/);
      if (match) {
        const id = match[1];
        const origin = match[2];
        const building = storeBuildings.buildings.find(
          (b) =>
            Number(b.id_building) === Number(id) &&
            b.origin.toLowerCase() === origin.toLowerCase()
        );
        hotelNamesWithOrigin = building ? building.name : "Unknown Hotel";
      }
    }

          const finalSubject = storeEmails.getSubjectByAction(
  action_id,
  hotelNamesWithOrigin.replace(/\([^)]+\)$/, '').trim(), // Limpiar origen
  batch_id_created // Pasar batch_id_created
);
          const emailData = {
            ...email,
            batch_id: batch_id_created,
            action: action_id,
            id_process: emailProcessId,
            building_id: buildingId,
            subject: finalSubject,
            username: storeGlobal.globalUser.name || "unknown",
            cco:
              email.agency_name === "Remitente Adicional" &&
              storeEmails.agencyBCC
                ? storeEmails.agencyBCC
                    .replace(/\s+/g, "")
                    .split(/[,;]+/)
                    .map((e) => e.trim())
                    .filter((e) => e.includes("@") && e.length > 0)
                    .join(";")
                : email.cco
                ? String(email.cco).trim()
                : null,
            cc: email.cc ? String(email.cc).trim() : null,
            to_extra: email.to_extra ? String(email.to_extra).trim() : null,
            order_building_id: orderBuildingId,
          };

          console.log(
            "Enviando email a EmailService:",
            JSON.stringify(emailData, null, 2)
          );

          const emailRequest = await EmailService.saveEmail(emailData);
          if (!emailRequest.success) {
            throw new Error(
              `No se ha podido guardar el email para agency ${
                email.agency_id
              }: ${emailRequest.message || "Error desconocido"}`
            );
          }
          console.log(
            `Email para agency ${emailData.agency_id} guardado:`,
            emailRequest.data
          );
        }
      } catch (error) {
        hasError = true;
        errors.push({
          step: "emails",
          comment: "Fracasado en el paso de emails",
          process_message: `Fracasado durante el guardado de emails: ${error.message}`,
          error,
        });
        console.error(`Error al guardar emails:`, error.message);
        if (emailProcessId) {
          try {
            await BatchService.updateBatchProcess(emailProcessId, {
              state_id: 7,
              process_message: `Error al guardar emails: ${error.message}`,
              error: true,
            });
            console.log(`Batch process ${emailProcessId} actualizado a state_id: 7`);
          } catch (updateError) {
            console.error(`Error al actualizar batch process ${emailProcessId}:`, updateError.message);
          }
        }
        Dialog.create({
          title: "Error en el proceso de emails",
          message: `No se pudieron guardar los emails: ${error.message}`,
          ok: { label: "OK", color: "negative" },
          persistent: true,
        }).onOk(() => {
          storeStep.step = 1;
          eliminarDatosLocales([
            "buildings",
            "groups",
            "periods",
            "fees",
            "agencias",
            "emails",
          ]);
          attachData.value = false;
          splitterModel.value = 85;
        });
        return;
      }
      progress.value += 0.08;
    } else {
      progress.value += 0.08;
      console.log(
        "No se guardaron emails. Razón:",
        !hasEmailProcess
          ? "ProcessSendEMailTO no está seleccionado"
          : !storeEmails.emails.length
          ? "No hay emails preparados"
          : "No se creó el batch process para process_id: 4"
      );
    }

    // Si hay errores, actualizar batch con state_id = 7 y additional_info
    if (hasError) {
      try {
        await BatchService.updateBatch(batch_id_created, {
          state_id: 7,
          additional_info:
            `Error en ${errors[0].step}: ${errors[0].backend_error || errors[0].process_message}`.substring(
              0,
              255
            ),
        });
      } catch (updateError) {
        console.error("Error al actualizar batch:", updateError.message);
      }
    }
progress.value += 0.08;
    // Mostrar diálogo
    Dialog.create({
      title: hasError
        ? "Fallo en el proceso"
        : "El proceso se ha completado correctamente",
      message: hasError
        ? `Hubo un error en el proceso: ${errors[0].comment}`
        : "El proceso se ha completado con éxito.",
      ok: {
        label: "OK",
        color: hasError ? "negative" : "primary",
      },
      persistent: true,
    }).onOk(() => {
      storeStep.step = 1;
      eliminarDatosLocales([
        "buildings",
        "groups",
        "periods",
        "fees",
        "agencias",
        "emails",
      ]);
      attachData.value = false;
      splitterModel.value = 85;
    });
  } finally {
    loading.value = false;
    progress.value =1;
  }
};
</script>

<template>
  <q-page>
    <q-splitter v-model="splitterModel" :style="{ height: `${height}px` }">
      <template v-slot:before>
        <div class="q-px-md q-ml-md">
          <q-stepper
            v-model="storeStep.step"
            class="bg-transparent shadow-0"
            color="primary"
            horizontal
            animated
          >
            <q-step :name="1" title="Hotel" :done="storeStep.step > 1">
              <StopSalesBuildingsComponet></StopSalesBuildingsComponet>
            </q-step>

            <q-step
              :name="2"
              title="Seleccionar Grupo"
              icon="apartment"
              :done="storeStep.step > 2"
            >
              <StopSalesGroupsComponent></StopSalesGroupsComponent>
            </q-step>

            <q-step
              :name="3"
              title="Seleccionar Fechas"
              icon="event"
              :done="storeStep.step > 3"
            >
              <StopSalesPeriodsComponet></StopSalesPeriodsComponet>
            </q-step>

            <q-step
              :name="4"
              title="Acomodaciones"
              icon="bed"
              :done="storeStep.step > 4"
            >
              <StopSalesAccoComponent></StopSalesAccoComponent>
            </q-step>

            <q-step
              :name="5"
              title="Contratos"
              caption="Coste"
              icon="description"
              :done="storeStep.step > 5"
            >
              <StopSalesContractsComponent></StopSalesContractsComponent>
            </q-step>

            <q-step
              :name="6"
              title="Tarifas/Agecias"
              caption="Venta"
              icon="business"
              :done="storeStep.step > 6"
            >
              <StopSalesFeesComponent> </StopSalesFeesComponent>
            </q-step>

            <q-step
              :name="7"
              title="Procesos"
              icon="rocket"
              :done="storeStep.step > 7"
            >
              <StopSalesProcessesComponent></StopSalesProcessesComponent>
            </q-step>

            <q-step
              :name="8"
              title="Finalizar"
              icon="sports_score"
              :done="storeStep.step > 8"
            >
              <div class="row">
                <div class="col-12">
                  <GlobalSeeStoresComponent
                    v-if="storeStep.step == 8"
                  ></GlobalSeeStoresComponent>
                </div>
              </div>

             <div class="col-12 text-center">
  <q-stepper-navigation>
    <q-btn
      class="bg-green fit"
      size="xl"
      :loading="loading"
      @click="submitBatch"
    >Finalizar</q-btn>

    <q-linear-progress
      v-if="loading"
      :value="progress"
      rounded
      color="primary"
      class="q-mt-md full-width"
      size="10px"
     
    />

                  <div style="height: 200px"></div>
                </q-stepper-navigation>
              </div>
            </q-step>
          </q-stepper>
        </div>
      </template>

      <template v-slot:separator>
        <q-avatar
          color="primary"
          text-color="white"
          size="40px"
          icon="drag_indicator"
        />
      </template>

      <template v-slot:after>
        <div class="q-pa-md">
          <q-checkbox
            v-model="attachData"
            @click="changeSplitter"
            checked-icon="info"
            label="Desplegar Información"
            color="primary"
          />
          <BuildingInfoComponent :is-expanded="attachData" />
        </div>
      </template>
    </q-splitter>
  </q-page>
</template>
