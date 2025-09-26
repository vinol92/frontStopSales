<script setup>
import useStepperStore from 'src/stores/stepper-store';
const storeStep = useStepperStore();

import usePeriodsStore from 'src/stores/periods-store';
const store = usePeriodsStore();

import useGroupsStore from 'src/stores/groups-store'; 
const groupsStore = useGroupsStore();

import { onMounted, onUnmounted, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import StopSalesEscBtnComponent from './StopSalesEscBtnComponent.vue';

const $q = useQuasar();

const previousStep = () => {
  store.$reset();
  shortDates.value = [{ from: '', to: '' }];
  storeStep.stepDecrement();
};

const addDate = () => {
  store.selectedPeriods.push({ 
    dates: { from: '', to: '' }, 
    action: null, 
    delayed: 0, 
    error: true 
  });
  shortDates.value.push({ from: '', to: '' });
};

const restartDate = async () => {
  store.selectedPeriods = [
    { dates: { from: '', to: '' }, action: null, delayed: 0, error: true },
  ];
  shortDates.value = [{ from: '', to: '' }];
  await loadFromZero();
};

const removeDate = (index) => {
  store.selectedPeriods.splice(index, 1);
  shortDates.value.splice(index, 1);
};

const showTooltip = ref(false);
const periodCount = ref('');
const shortDates = ref([{ from: '', to: '' }]);

const setPeriodCount = () => {
  const count = parseInt(periodCount.value, 10);
  if (isNaN(count) || count < 1) {
    $q.notify({
      type: 'negative',
      message: 'Por favor, ingrese un número válido mayor o igual a 1.',
    });
    return;
  }
  store.setPeriodCount(count);
  shortDates.value = Array(count).fill(null).map(() => ({ from: '', to: '' }));
  periodCount.value = '';
};

const updateShortDates = (index) => {
  let fromShort = shortDates.value[index].from;
  let toShort = shortDates.value[index].to;

  if (fromShort && fromShort.length === 6 && !toShort) {
    toShort = fromShort;
    shortDates.value[index].to = toShort;
  }

  store.updatePeriodFromShortDate(index, fromShort, toShort);
};

const loadFromZero = async () => {
  store.actions = [];
  await store.fetchCalendarEvents();
};

onMounted(async () => {
  await loadFromZero();
  store.checkAndNotify();
  setTimeout(() => {
    showTooltip.value = true;
  }, 500);
  setTimeout(() => {
    showTooltip.value = false;
  }, 2500);
});

onUnmounted(() => {
  store.clearNotifications();
});

watch(
  () => store.selectedPeriods,
  (newPeriods) => {
    if (!newPeriods || newPeriods.length !== shortDates.value.length) {
      shortDates.value = Array(newPeriods?.length || 1).fill(null).map(() => ({ from: '', to: '' }));
    }
    newPeriods.forEach(period => {
      if (!period.dates || typeof period.dates !== 'object') {
        period.dates = { from: '', to: '' };
        period.error = true;
      } 
      else if (typeof period.dates === 'object') {
        if (period.dates.from && !period.dates.to) {
          period.dates.to = period.dates.from;
          period.error = false;
        } 
        else if (!period.dates.from && period.dates.to) {
          period.dates.from = period.dates.to;
          period.error = false;
        } 
        else if (period.dates.from && period.dates.to) {
          period.error = false;
        } 
        else {
          period.error = true;
        }
      }
    });
    store.checkAndNotify();
  },
  { deep: true, immediate: true }
);

const convertir = (x) => {
  const formatFecha = (fecha) => {
    if (!fecha || typeof fecha !== 'string') {
      return '?';
    }
    const [year, month, day] = fecha.split('/');
    return `${day}/${month}/${year}`;
  };

  if (typeof x === 'object' && x !== null && !Array.isArray(x)) {
    return `Del ${formatFecha(x.from)} al ${formatFecha(x.to)}`;
  }
  if (typeof x === 'string') {
    return `Del ${formatFecha(x)} al ${formatFecha(x)}`;
  }
  return '';
};

const getDayCount = (period) => {
  if (!period.dates || !period.dates.from || !period.dates.to) return '';
  
  if (period.dates.from === period.dates.to) {
    return '1 día';
  }
  
  const fromDate = new Date(period.dates.from);
  const toDate = new Date(period.dates.to);
  const diffTime = Math.abs(toDate - fromDate);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  return `${diffDays} días`;
};

const handleDateSelection = (period, index) => {
  return {
    'update:modelValue': async (value) => {
      if (!period.dates || typeof period.dates !== 'object') {
        period.dates = { from: '', to: '' };
      }

      if (period.dates.from && period.dates.to && value && typeof value === 'string') {
        const currentFrom = new Date(period.dates.from);
        const currentTo = new Date(period.dates.to);
        const newDate = new Date(value);

        if (newDate >= currentFrom && newDate <= currentTo) {
          period.dates = { from: '', to: '' };
          shortDates.value[index] = { from: '', to: '' };
          store.externalAgencyStates = {};
          return;
        }
      }

      period.dates = value && typeof value === 'string' ? { from: value, to: value } :
                     value && typeof value === 'object' ? value : 
                     { from: '', to: '' };

      if (value) {
        const fromShort = typeof value === 'string' ? value.slice(8, 10) + value.slice(5, 7) + value.slice(2, 4) :
                          value.from ? value.from.slice(8, 10) + value.from.slice(5, 7) + value.from.slice(2, 4) : '';
        const toShort = typeof value === 'string' ? fromShort :
                        value.to ? value.to.slice(8, 10) + value.to.slice(5, 7) + value.to.slice(2, 4) : fromShort;
        shortDates.value[index] = { from: fromShort, to: toShort };

        store.externalAgencyStates = {};

        const selectedDate = typeof value === 'string' ? value : value.from;
        const events = store.calendarEvents.filter(e => e.date === selectedDate);
        const batchIds = [...new Set(events.map(e => e.batch_id))];

        if (batchIds.length > 0) {
          for (const batchId of batchIds) {
            await store.fetchExternalAgencyStates(batchId);
          }
        }
      } else {
        store.externalAgencyStates = {};
      }
    }
  };
};

const handleNextStep = () => {
  if (store.hasOver32Days) {
    $q.dialog({
      title: 'Advertencia',
      message: `Hay ${store.totalDays} días seleccionados (máximo recomendado: 32). ¿Desea continuar?`,
      cancel: {
        label: 'Volver',
        color: 'negative',
        flat: true
      },
      ok: {
        label: 'OK',
        color: 'primary',
        flat: true
      },
      persistent: true
    }).onOk(() => {
      store.clearNotifications();
      storeStep.stepIncrement();
    }).onCancel(() => {
    });
  } else {
    storeStep.stepIncrement();
  }
};

const normalizeDate = (dateStr) => {
  if (!dateStr) return null;
  return dateStr.replace(/-/g, '/');
};

const stripos = (haystack, needle) => {
  return haystack.toLowerCase().indexOf(needle.toLowerCase()) !== -1;
};

const getEventColor = (date) => {
  const normalizedDate = normalizeDate(date);
  const events = store.calendarEvents.filter(e => normalizeDate(e.date) === normalizedDate && Number(e.state_id) === 1);
  if (events.length === 0) return null;

  const normalEvents = events.filter(e => 
    !e.action_name.includes('Solo alojamiento') &&
    !e.action_name.includes('Alojamiento y desayuno') &&
    !e.action_name.includes('Media pensión') &&
    !e.action_name.includes('Pensión completa') &&
    !e.action_name.includes('Todo incluido')
  );
  const regimenEvents = events.filter(e => 
    e.action_name.includes('Solo alojamiento') ||
    e.action_name.includes('Alojamiento y desayuno') ||
    e.action_name.includes('Media pensión') ||
    e.action_name.includes('Pensión completa') ||
    e.action_name.includes('Todo incluido')
  );

  normalEvents.sort((a, b) => b.batch_id - a.batch_id);
  regimenEvents.sort((a, b) => b.batch_id - a.batch_id);

  if (normalEvents.length > 0) {
    const allAccommodations = [...new Set(events.flatMap(e => e.accommodation_codes))];
    if (
      stripos(normalEvents[0].action_name, 'Apertura') !== false &&
      normalEvents[0].accommodation_codes.length >= allAccommodations.length
    ) {
      if (regimenEvents.length > 0) {
        for (const event of regimenEvents) {
          if (stripos(event.action_name, 'Apertura') === false && event.color) {
            return event.color;
          }
        }
      }
      return null;
    }
    for (const event of normalEvents) {
      if (stripos(event.action_name, 'Apertura') === false && event.color) {
        return event.color;
      }
    }
  }

  if (regimenEvents.length > 0) {
    for (const event of regimenEvents) {
      if (stripos(event.action_name, 'Apertura') === false && event.color) {
        return event.color;
      }
    }
  }

  return null;
};

const getSelectedEventsInfo = () => {
  const eventsInfo = [];
  store.selectedPeriods.forEach(period => {
    if (!period.dates.from || !period.dates.to) return;

    const start = new Date(normalizeDate(period.dates.from));
    const end = new Date(normalizeDate(period.dates.to));

    // Filtrar eventos dentro del período seleccionado o relacionados con batch_ids
    const selectedEvents = store.calendarEvents.filter(event => {
      const eventDate = new Date(normalizeDate(event.date));
      return eventDate >= start && eventDate <= end && Number(event.state_id) === 1;
    });

    // Obtener batch_ids únicos de los eventos seleccionados
    const batchIds = [...new Set(selectedEvents.map(e => e.batch_id))];

    // Obtener todos los eventos relacionados con esos batch_ids
    const relatedEvents = store.calendarEvents.filter(event => 
      batchIds.includes(event.batch_id) && Number(event.state_id) === 1
    );

    // Separar eventos en normales y de régimen
    const normalEvents = relatedEvents.filter(e => 
      !e.action_name.includes('Solo alojamiento') &&
      !e.action_name.includes('Alojamiento y desayuno') &&
      !e.action_name.includes('Media pensión') &&
      !e.action_name.includes('Pensión completa') &&
      !e.action_name.includes('Todo incluido')
    );
    const regimenEvents = relatedEvents.filter(e => 
      e.action_name.includes('Solo alojamiento') ||
      e.action_name.includes('Alojamiento y desayuno') ||
      e.action_name.includes('Media pensión') ||
      e.action_name.includes('Pensión completa') ||
      e.action_name.includes('Todo incluido')
    );

    // Agrupar eventos por batch_id y action_name, considerando aperturas
    const groupEvents = (events, aperturaEvents, processedAccommodations) => {
      const rangesByBatch = {};
      events.sort((a, b) => new Date(a.date) - new Date(b.date)); // Ordenar por fecha

      for (const event of events) {
        const key = `${event.batch_id}-${event.action_name}`;
        const eventDate = new Date(normalizeDate(event.date));

        // Buscar aperturas que afecten este evento
        const relevantAperturas = aperturaEvents.filter(apertura => {
          const aperturaStart = new Date(normalizeDate(apertura.date));
          const aperturaEnd = new Date(normalizeDate(apertura.date));
          const correspondingCierre = apertura.action_name.replace('Apertura', 'Cierre');
          return (
            apertura.batch_id > event.batch_id &&
            apertura.action_name === correspondingCierre.replace('Cierre', 'Apertura') &&
            eventDate >= aperturaStart &&
            eventDate <= aperturaEnd &&
            apertura.accommodation_codes.some(code => event.accommodation_codes.includes(code))
          );
        });

        // Determinar acomodaciones no afectadas por aperturas
        let remainingAccommodations = event.accommodation_codes.filter(
          code => !relevantAperturas.some(apertura => apertura.accommodation_codes.includes(code))
        );

        // Excluir acomodaciones ya procesadas
        remainingAccommodations = remainingAccommodations.filter(
          code => !processedAccommodations.includes(code)
        );

        if (remainingAccommodations.length === 0) continue;

        if (!rangesByBatch[key]) {
          rangesByBatch[key] = {
            action_name: event.action_name,
            origins: new Set(event.origins),
            accommodation_codes: new Set(remainingAccommodations),
            startDate: event.date,
            endDate: event.date,
            batch_id: event.batch_id
          };
        } else {
          const range = rangesByBatch[key];
          const endDate = new Date(normalizeDate(range.endDate));
          const nextDay = new Date(endDate);
          nextDay.setDate(endDate.getDate() + 1);

          if (eventDate.getTime() === nextDay.getTime()) {
            range.endDate = event.date;
            range.accommodation_codes = new Set([...range.accommodation_codes, ...remainingAccommodations]);
            range.origins = new Set([...range.origins, ...event.origins]);
          } else {
            eventsInfo.push(formatEventInfo(range));
            rangesByBatch[key] = {
              action_name: event.action_name,
              origins: new Set(event.origins),
              accommodation_codes: new Set(remainingAccommodations),
              startDate: event.date,
              endDate: event.date,
              batch_id: event.batch_id
            };
          }
        }
      }

      // Añadir los rangos restantes
      Object.values(rangesByBatch).forEach(range => {
        eventsInfo.push(formatEventInfo(range));
      });

      // Actualizar processedAccommodations
      return [...new Set([
        ...processedAccommodations,
        ...events.flatMap(e => e.accommodation_codes)
      ])];
    };

    // Procesar eventos normales
    let processedNormalAccommodations = [];
    if (normalEvents.length > 0) {
      normalEvents.sort((a, b) => b.batch_id - a.batch_id);
      const allNormalAccommodations = [...new Set(normalEvents.flatMap(e => e.accommodation_codes))];
      const normalAperturaEvents = normalEvents.filter(e => stripos(e.action_name, 'Apertura') !== false);
      const normalCierreEvents = normalEvents.filter(e => stripos(e.action_name, 'Apertura') === false);

      if (
        normalAperturaEvents.length > 0 &&
        stripos(normalAperturaEvents[0].action_name, 'Apertura') !== false &&
        normalAperturaEvents[0].accommodation_codes.length >= allNormalAccommodations.length
      ) {
        processedNormalAccommodations = allNormalAccommodations;
      } else {
        processedNormalAccommodations = groupEvents(
          normalCierreEvents,
          normalAperturaEvents,
          processedNormalAccommodations
        );
      }
    }

    // Procesar eventos de régimen
    let processedRegimenAccommodations = [];
    if (regimenEvents.length > 0) {
      regimenEvents.sort((a, b) => b.batch_id - a.batch_id);
      const regimenAperturaEvents = regimenEvents.filter(e => stripos(e.action_name, 'Apertura') !== false);
      const regimenCierreEvents = regimenEvents.filter(e => stripos(e.action_name, 'Apertura') === false);

      processedRegimenAccommodations = groupEvents(
        regimenCierreEvents,
        regimenAperturaEvents,
        processedRegimenAccommodations
      );
    }
  });

  // Eliminar duplicados y ordenar por fecha de inicio
  const uniqueEventsInfo = [];
  const seenKeys = new Set();
  eventsInfo.forEach(info => {
    const key = `${info.actionName.text}-${info.accommodations.text}-${info.suffix}`;
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      uniqueEventsInfo.push(info);
    }
  });

  return uniqueEventsInfo.sort((a, b) => {
    const aStart = a.suffix.match(/(\d+)/)[0];
    const bStart = b.suffix.match(/(\d+)/)[0];
    return aStart - bStart;
  });
};

const formatEventInfo = (range) => {
  const startDate = new Date(range.startDate);
  const endDate = new Date(range.endDate);
  const month = startDate.toLocaleString('es', { month: 'long' });
  const accommodations = { text: Array.from(range.accommodation_codes).join(', ') || 'desconocidas', class: 'accommodations' };
  
  const origins = Array.from(range.origins).map(origin => {
    if (origin.toLowerCase() === 'backnet') return { text: 'BACKNET', class: 'origin-backnet' };
    if (origin.toLowerCase() === 'as400') return { text: 'AS400', class: 'origin-as400' };
    return { text: origin, class: '' };
  });

  const actionName = { text: range.action_name, class: 'action-name' };

  const suffix = startDate.getTime() === endDate.getTime()
    ? ` del día ${startDate.getDate()} de ${month}.`
    : ` del día ${startDate.getDate()} al ${endDate.getDate()} de ${month}.`;

  return { prefix: 'Hay un ', actionName, midText: ' en ', origins, accommodationsPrefix: ' en las acomodaciones ', accommodations, suffix };
};
</script>

<template>
  <div v-if="!store.loading">
    <q-toolbar class="q-pa-none">
      <div class="text-h6">Periodos</div>
      <q-space />
      <q-btn label="Restablecer" icon="restart_alt" @click="restartDate" class="add-button" />
      <q-btn
        label="Añadir Periodo"
        :class="{ 'text-primary': showTooltip }"
        icon="add_circle"
        @click="addDate"
        class="add-button"
      >
        <q-tooltip class="text-body2 bg-primary" v-model="showTooltip">
          ¡Pulse aquí para añadir otro calendario!
        </q-tooltip>
      </q-btn>
      <div class="q-ml-md">
        <q-input
          v-model="periodCount"
          type="number"
          filled
          dense
          placeholder="Total periodos"
          style="width: 180px;"
          @keyup.enter="setPeriodCount"
        >
          <template v-slot:append>
            <q-btn flat dense round icon="add" @click="setPeriodCount" />
          </template>
        </q-input>
      </div>
    </q-toolbar>

    <div class="q-mt-md periods-container">
      <div v-for="(period, index) in store.selectedPeriods" :key="index" class="period-item">
        <span :class="['period-number', { 'selected': !period.error }]">{{ index + 1 }}</span>
        <span>Del</span>
        <q-input
          v-model="shortDates[index].from"
          dense
          filled
          style="width: 85px; display: inline-block;"
          placeholder="DDMMYY"
          maxlength="6"
          @update:model-value="updateShortDates(index)"
        />
        <span class="q-mx-sm">al</span>
        <q-input
          v-model="shortDates[index].to"
          dense
          filled
          style="width: 85px; display: inline-block;"
          placeholder="DDMMYY"
          maxlength="6"
          @update:model-value="updateShortDates(index)"
        />
      </div>
    </div>

    <div class="dates-container">
    <div class="dates-scroll-wrapper">
      <div v-for="(period, index) in store.selectedPeriods" :key="index" class="date-item">
        <div class="calendar-wrapper">
          <q-date
            v-model="period.dates"
            v-on="handleDateSelection(period, index)"
            style="min-width: 335px;"
            :subtitle="`${index + 1}) ${convertir(period.dates)}`"
            :title="getDayCount(period)"
            :color="period.error ? 'grey' : 'green'"
            range
            :options="date => new Date(date).getFullYear() >= 2025"
            :events="
              date => {
                const normalizedDate = normalizeDate(date);
                const selected =
                  period.dates &&
                  period.dates.from &&
                  period.dates.to &&
                  new Date(normalizeDate(date)) >= new Date(normalizeDate(period.dates.from)) &&
                  new Date(normalizeDate(date)) <= new Date(normalizeDate(period.dates.to));
                const hasEvent = store.calendarEvents.some(
                  e => normalizeDate(e.date) === normalizedDate && Number(e.state_id) === 1
                );
               // console.log(`Fecha ${normalizedDate} - Seleccionada: ${selected}, Tiene evento con state_id=1: ${hasEvent}`);
                return selected || hasEvent;
              }
            "
            :event-color="
              date => {
                const normalizedDate = normalizeDate(date);
                if (
                  period.dates &&
                  period.dates.from &&
                  period.dates.to &&
                  new Date(normalizeDate(date)) >= new Date(normalizeDate(period.dates.from)) &&
                  new Date(normalizeDate(date)) <= new Date(normalizeDate(period.dates.to))
                ) {
                  return 'green';
                }
                return getEventColor(date) || 'transparent';
              }
            "
          />
          <q-btn flat round dense icon="close" class="delete-btn" @click="removeDate(index)">
            <q-tooltip>Eliminar este período</q-tooltip>
          </q-btn>
        </div>
      </div>
    </div>
  </div>

    <div class="q-mt-md" v-if="getSelectedEventsInfo().length > 0">
      <q-card flat bordered class="bg-grey-1">
        <q-card-section>
          <div class="text-subtitle1 q-mb-sm">Eventos en los días seleccionados:</div>
          <q-list dense separator>
            <q-item v-for="(info, index) in getSelectedEventsInfo()" :key="index">
              <q-item-section>
                <q-item-label>
                  {{ info.prefix }}
                  <span :class="info.actionName.class">{{ info.actionName.text }}</span>
                  {{ info.midText }}
                  <template v-for="(origin, originIndex) in info.origins" :key="originIndex">
                    <span :class="origin.class">{{ origin.text }}</span>
                    <span v-if="originIndex < info.origins.length - 1"> y </span>
                  </template>
                  {{ info.accommodationsPrefix }}
                  <span :class="info.accommodations.class">{{ info.accommodations.text }}</span>
                  {{ info.suffix }}
                </q-item-label>
              </q-item-section>
            </q-item>
          </q-list>
        </q-card-section>
      </q-card>
    </div>

    <q-stepper-navigation class="q-mt-md">
      <q-btn
        @click="handleNextStep"
        color="primary"
        label="Siguiente"
        :loading="store.loading"
        :disabled="store.selectedPeriods.length === 0 || store.selectedPeriods[0].error"
      >
        <q-tooltip v-if="store.selectedPeriods.length === 0">
          Para continuar: debe haber al menos un calendario.
        </q-tooltip>
        <q-tooltip v-else-if="store.selectedPeriods[0].error">
          Para continuar: el primer calendario tiene que estar de color verde.
        </q-tooltip>
      </q-btn>
      <span>
        <StopSalesEscBtnComponent @click="previousStep" @esc-pressed="previousStep" />
      </span>
    </q-stepper-navigation>
  </div>
  <div v-else class="text-center q-py-md">
    <q-spinner color="primary" size="3em" />
    <div>Espere...</div>
  </div>
</template>

<style scoped>
.dates-container {
  width: 100%;
  overflow-x: auto;
  margin-top: 20px;
}

.dates-scroll-wrapper {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding-bottom: 10px;
}

.date-item {
  flex-shrink: 0;
  position: relative;
}

.calendar-wrapper {
  position: relative;
}

.delete-btn {
  position: absolute;
  top: 5px;
  right: 5px;
  z-index: 1;
  color: grey;
}

.delete-btn:hover {
  color: red;
}

.dates-container::-webkit-scrollbar {
  height: 8px;
}

.dates-container::-webkit-scrollbar-track {
  background: transparent;
}

.dates-container::-webkit-scrollbar-thumb {
  background: #888;
  border-radius: 4px;
}

.dates-container::-webkit-scrollbar-thumb:hover {
  background: #777;
  border-radius: 4px;
  cursor: grab;
}

.dates-container::-webkit-scrollbar-thumb:active {
  cursor: grabbing;
}

.periods-container {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  align-items: center;
}

.period-item {
  display: flex;
  align-items: center;
  gap: 5px;
}

.period-number {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background-color: #B0B0B0;
  color: white;
  font-size: 15px;
  margin-right: 3px;
}

.period-number.selected {
  background-color: #4CAF50; 
}

.origin-backnet {
  color: rgb(90, 213, 235);
  font-weight: bold; 
}

.origin-as400 {
  color: orange;
  font-weight: bold; 
}

.action-name {
  font-weight: bold;
}

.accommodations {
  font-weight: bold;
}
</style>