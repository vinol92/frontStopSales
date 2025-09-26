<script setup>
import { ref, watch, computed } from "vue";
import useGroupsStore from "src/stores/groups-store";
import { useFeesStore } from "src/stores/fees-store";
import { useAgencyStore } from "src/stores/agency-store";
import usePeriodsStore from "src/stores/periods-store";
import DOMPurify from "dompurify";

defineProps({
  isExpanded: {
    type: Boolean,
    default: false,
  },
});

const groupsStore = useGroupsStore();
const feesStore = useFeesStore();
const agencyStore = useAgencyStore();
const periodsStore = usePeriodsStore();

const localComments = ref([]);
const localGuarantees = ref([]);

// Computed para construir la lista de comentarios importantes
const importantComments = computed(() => {
  const comments = [];
  for (const group of groupsStore.selectedGroups) {
    const key = `${group.id_building}-${group.origin}`;
    const isImportant = groupsStore.importantByGroup[key];
    const comment = groupsStore.commentsByGroup[key];
    if (isImportant && comment) {
      // Sanitizar el comentario con DOMPurify para mantener el formato HTML
      const sanitizedComment = DOMPurify.sanitize(comment);
      comments.push({
        buildingId: group.id_building,
        origin: group.origin,
        comment: sanitizedComment,
      });
    }
  }
  console.log("importantComments:", comments);
  return comments;
});

// Computed para construir la lista de hoteles con garantías
const hotelsWithGuarantees = computed(() => {
  const guarantees = [];
  for (const group of groupsStore.selectedGroups) {
    const key = `${group.id_building}-${group.origin}`;
    const hasGuarantees = groupsStore.hasGuaranteesByGroup[key];
    console.log(`Verificando garantías para ${key}:`, {
      hasGuarantees,
      selected: group,
    });
    if (hasGuarantees) {
      guarantees.push({
        buildingId: group.id_building,
        origin: group.origin,
      });
    }
  }
  console.log(
    "hotelsWithGuarantees:",
    guarantees,
    "selectedGroups:",
    groupsStore.selectedGroups
  );
  return guarantees;
});

// Computed para agencias con external_stop_sale
const agenciesWithExternalStopSale = computed(() => {
  const agencies = [];
  const seen = new Set(); // Para evitar duplicados

  for (const fee of feesStore.selectedFees) {
    // Dividir los agency_id si están separados por comas
    const agencyIds = fee.agency_id.split(",").map((id) => id.trim());

    for (const agencyId of agencyIds) {
      // Buscar la agencia correspondiente en agencyStore
      const agency = agencyStore.agencies.find(
        (a) => a.agency_id === agencyId && a.building_origin === fee.origin
      );

      if (agency?.external_stop_sale === true) {
        const uniqueKey = `${agency.agency_id}-${agency.building_origin}`;
        if (!seen.has(uniqueKey)) {
          seen.add(uniqueKey);
          const stateKey = `${agency.agency_id}-${fee.fee_id}`;
          if (agencyStore.externalAgencyStates[stateKey] === undefined) {
            agencyStore.setExternalAgencyState(
              agency.agency_id,
              fee.fee_id,
              false
            );
            console.log("Inicializando externalAgencyStates:", {
              stateKey,
              state: false,
            });
          }
          agencies.push({
            agency_id: agency.agency_id,
            agency_name: agency.agency_name, // Usar el nombre de la tabla agencies
            building_origin: agency.building_origin,
            fee_id: fee.fee_id,
          });
        }
      }
    }
  }
  console.log("agenciesWithExternalStopSale:", agencies);
  return agencies;
});

// Computed para agencias con external_agency_states
const agenciesWithExternalAgencyStates = computed(() => {
  console.log("externalAgencyStates:", periodsStore.externalAgencyStates);
  const agencies = [];
  const seen = new Set();
  for (const batchId in periodsStore.externalAgencyStates) {
    const states = periodsStore.externalAgencyStates[batchId];
    for (const state of states) {
      const key = `${batchId}-${state.agency_id}`;
      if (!seen.has(key)) {
        seen.add(key);
        agencies.push({
          batch_id: state.batch_id,
          agency_id: state.agency_id,
          agency_name: state.agency_name, 
          batch_fee_id: state.batch_fee_id,
        });
      }
    }
  }
  console.log("agenciesWithExternalAgencyStates:", agencies);
  return agencies;
});

// Actualizar localComments y localGuarantees cuando cambien los datos
watch(
  () => [importantComments.value, hotelsWithGuarantees.value],
  ([newComments, newGuarantees]) => {
    localComments.value = [...newComments];
    localGuarantees.value = [...newGuarantees];
    console.log("localGuarantees actualizado:", localGuarantees.value);
  },
  { immediate: true, deep: true }
);

// Función para depurar el cambio en el checkbox
const handleCheckboxChange = (newState, batchId, agencyId, batchFeeId) => {
  console.log("Checkbox changed:", { batchId, agencyId, batchFeeId, newState });
  periodsStore.saveExternalAgencyState(batchId, agencyId, newState, batchFeeId);
};
</script>

<template>
  <div class="q-pa-md">
    <!-- Recuadro de comentarios importantes -->
    <transition name="fade">
      <div v-if="localComments.length > 0">
        <q-card flat bordered class="bg-warning q-mt-sm">
          <q-card-section>
            <div class="text-subtitle2">Comentario Importante:</div>
            <ul v-if="isExpanded" class="q-pl-md">
              <li
                v-for="item in localComments"
                :key="`${item.buildingId}-${item.origin}`"
              >
                <span class="text-bold"
                  >Id: {{ item.buildingId }}-"{{ item.origin }}":</span
                >
                <span v-html="item.comment"></span>
              </li>
            </ul>
          </q-card-section>
        </q-card>
      </div>
    </transition>

    <!-- Recuadro de garantías -->
    <transition name="fade">
      <div v-if="localGuarantees.length > 0">
        <q-card flat bordered class="bg-warning q-mt-sm">
          <q-card-section>
            <div class="text-subtitle2">Hay garantías:</div>
            <ul v-if="isExpanded" class="q-pl-md">
              <li
                v-for="item in localGuarantees"
                :key="`${item.buildingId}-${item.origin}`"
              >
                En: {{ item.origin }}
              </li>
            </ul>
          </q-card-section>
        </q-card>
      </div>
    </transition>

    <!-- Recuadro para external_stop_sale (fees) -->
    <transition name="fade">
      <div
        v-if="agenciesWithExternalStopSale.length > 0"
        class="external-stop-sale-card"
      >
        <q-card flat bordered class="external-stop-sale-bg q-mt-sm">
          <q-card-section>
            <div class="text-subtitle2">Conexión con Sistema TO (Tarifas):</div>
            <div class="q-mt-sm">
              Se necesita conectar al sistema del TO para hacer el paro
            </div>
            <ul v-if="isExpanded" class="q-pl-md q-mt-sm">
              <li
                v-for="agency in agenciesWithExternalStopSale"
                :key="`${agency.agency_id}-${agency.building_origin}`"
              >
                <q-checkbox
                  v-model="
                    agencyStore.externalAgencyStates[
                      `${agency.agency_id}-${agency.fee_id}`
                    ]
                  "
                  dense
                  class="q-mr-sm"
                  @update:modelValue="
                    (value) =>
                      agencyStore.setExternalAgencyState(
                        agency.agency_id,
                        agency.fee_id,
                        value
                      )
                  "
                />
                {{ agency.agency_name }} (ID: {{ agency.agency_id }})
              </li>
            </ul>
          </q-card-section>
        </q-card>
      </div>
    </transition>

    <!-- Recuadro para external_agency_states -->
    <transition name="fade">
      <div
        v-if="agenciesWithExternalAgencyStates.length > 0"
        class="external-stop-sale-card"
      >
        <q-card flat bordered class="external-stop-sale-bg q-mt-sm">
          <q-card-section>
            <div class="text-subtitle2">
              Conexión con Sistema TO (Periodos):
            </div>
            <div class="q-mt-sm">
              Se necesita conectar al sistema del TO para hacer el paro
            </div>
            <ul v-if="isExpanded" class="q-pl-md q-mt-sm">
              <div
                v-for="agency in agenciesWithExternalAgencyStates"
                :key="`${agency.batch_id}-${agency.agency_id}`"
              >
                <q-checkbox
                  v-model="
                    periodsStore.externalAgencyStates[agency.batch_id].find(
                      (s) => s.agency_id === agency.agency_id
                    ).state
                  "
                  dense
                  class="q-mr-sm"
                  @update:modelValue="
                    (newState) =>
                      handleCheckboxChange(
                        newState,
                        agency.batch_id,
                        agency.agency_id,
                        agency.batch_fee_id
                      )
                  "
                />
                {{ agency.agency_name }} (ID: {{ agency.agency_id }})
              </div>
            </ul>
          </q-card-section>
        </q-card>
      </div>
    </transition>
  </div>
</template>

<style scoped>
.q-card {
  max-width: 500px;
}
.external-stop-sale-card {
  margin-bottom: var(--external-stop-sale-margin, 20px);
}
.external-stop-sale-bg {
  background-color: #cacac6;
}
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
.fade-enter-to,
.fade-leave-from {
  opacity: 1;
}
</style>
