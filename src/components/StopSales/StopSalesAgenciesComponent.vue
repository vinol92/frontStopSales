<script setup>
import { ref } from "vue";

const formatDateToSpanish = (dateString) => {
  // Dividir la cadena en partes de año, mes y día
  const [year, month, day] = dateString.split("-");
  // Retornar en formato español DD/MM/YYYY
  return `${day}/${month}/${year}`;
};

const columns = [
  {
    name: "origen",
    required: false,
    label: "Origen",
    align: "left",
    field: (row) => row.origen,
    sortable: true,
    format: (v) => v?.toUpperCase(),
  },
  {
    name: "id",
    required: false,
    label: "Id",
    align: "right",
    field: (row) => row.id,
    sortable: true,
  },
  {
    name: "idContrato",
    required: false,
    label: "Id contrato",
    align: "right",
    field: (row) => row.idContrato,
    sortable: true,
  },
  {
    name: "nombre",
    required: false,
    label: "Nombre",
    align: "left",
    field: (row) => row.nombre,
    sortable: true,
  },
  {
    name: "start",
    required: false,
    label: "Start",
    align: "center",
    field: (row) => row.start,
    sortable: true,
    format: (v) => formatDateToSpanish(v),
  },
  {
    name: "end",
    required: false,
    label: "End",
    align: "center",
    field: (row) => row.end,
    sortable: true,
    format: (v) => formatDateToSpanish(v),
  },
];

const rows = [
  {
    origen: "backnet",
    id: "4742694",
    idContrato: "872977",
    nombre: "DE",
    start: "2025-04-04",
    end: "2025-10-28",
  },
  {
    origen: "backnet",
    id: "4742695",
    idContrato: "872977",
    nombre: "PAISES DEL ESTE - PACKAGE",
    start: "2025-04-04",
    end: "2025-10-28",
  },
  {
    origen: "backnet",
    id: "4742696",
    idContrato: "872977",
    nombre: "FR XML B2C",
    start: "2025-04-04",
    end: "2025-10-28",
  },
  {
    origen: "backnet",
    id: "4742697",
    idContrato: "872977",
    nombre: "PAISES DEL ESTE XML",
    start: "2025-04-04",
    end: "2025-10-28",
  },
  {
    origen: "backnet",
    id: "4742698",
    idContrato: "872977",
    nombre: "ESP XML B2B",
    start: "2025-04-04",
    end: "2025-10-28",
  },
  {
    origen: "backnet",
    id: "4742699",
    idContrato: "872977",
    nombre: "LOVEHOLIDAYS UK XML PACKAGE",
    start: "2025-04-04",
    end: "2025-10-28",
  },
  {
    origen: "backnet",
    id: "4742700",
    idContrato: "872977",
    nombre: "UK XML B2B",
    start: "2025-04-04",
    end: "2025-10-28",
  },
  {
    origen: "backnet",
    id: "4742701",
    idContrato: "872977",
    nombre: "LOVEHOLIDAYS DE XML PACKAGE",
    start: "2025-04-04",
    end: "2025-10-28",
  },
  {
    origen: "as400",
    id: "10060",
    idContrato: "0",
    nombre: "SEMBO Verano 25",
    start: "2025-04-04",
    end: "2025-10-28",
  },
  {
    origen: "as400",
    id: "6904",
    idContrato: "1",
    nombre: "CN TRAVEL Verano 25",
    start: "2025-04-04",
    end: "2025-10-28",
  },
  {
    origen: "as400",
    id: "10034",
    idContrato: "2",
    nombre: "TT.OO ALEMANES Verano 25",
    start: "2025-04-04",
    end: "2025-10-28",
  },
  {
    origen: "as400",
    id: "10148",
    idContrato: "2",
    nombre: "CORAL TOURISTIK GMBH (SIDE) Verano 25",
    start: "2025-04-04",
    end: "2025-10-28",
  },
  {
    origen: "as400",
    id: "4247",
    idContrato: "3",
    nombre: "AEROSUN VOYAGES Verano 25",
    start: "2025-04-04",
    end: "2025-10-28",
  },
  {
    origen: "as400",
    id: "10253",
    idContrato: "3",
    nombre: "PROMOSEJOURS Verano 25",
    start: "2025-04-04",
    end: "2025-10-28",
  },
  {
    origen: "as400",
    id: "10030",
    idContrato: "4",
    nombre: "SAND TOUR Verano 25",
    start: "2025-04-04",
    end: "2025-10-28",
  },
  {
    origen: "as400",
    id: "10201",
    idContrato: "5",
    nombre: "BLUE STYLE A.S. Verano 25",
    start: "2025-05-01",
    end: "2025-09-30",
  },
  {
    origen: "as400",
    id: "2202",
    idContrato: "7",
    nombre: "SCHAUINSLAND REISEN GMBH Verano 25",
    start: "2025-04-04",
    end: "2025-10-28",
  },
  {
    origen: "as400",
    id: "10015",
    idContrato: "9",
    nombre: "ON THE BEACH Verano 25",
    start: "2025-04-04",
    end: "2025-10-28",
  },
  {
    origen: "as400",
    id: "1064",
    idContrato: "10",
    nombre: "SIDETOURS/SIDERES Verano 25",
    start: "2025-04-04",
    end: "2025-10-28",
  },
  {
    origen: "as400",
    id: "1013",
    idContrato: "11",
    nombre: "L`TUR Verano 25",
    start: "2025-04-04",
    end: "2025-10-28",
  },
  {
    origen: "as400",
    id: "6787",
    idContrato: "14",
    nombre: "BINOLI-AIRLINE HOLIDAYS Verano 25",
    start: "2025-04-04",
    end: "2025-10-28",
  },
];

const selected = ref([]);

const getSelectedString = () => {
  return selected.value.length === 0
    ? ""
    : `${selected.value.length} contrato${
        selected.value.length > 1 ? "s" : ""
      } seleccionado de ${rows.length}`;
};
</script>

<template>
  <div class="q-pa-none">
    <q-table
      dense
      rows-per-page-options="0"
      class="my-sticky-header-column-table q-ma-none"
      flat
      bordered
      :rows="rows"
      :columns="columns"
      row-key="id"
      :selected-rows-label="getSelectedString"
      selection="multiple"
      v-model:selected="selected"
    >
      <template v-slot:top="props">
        <div class="col-2 q-table__title">Contratos</div>

        <q-space />

        <q-btn
          flat
          round
          dense
          :icon="props.inFullscreen ? 'fullscreen_exit' : 'fullscreen'"
          @click="props.toggleFullscreen"
          class="q-ml-md"
        />
      </template>
    </q-table>

    <div class="q-mt-md">Selected: {{ JSON.stringify(selected) }}</div>
  </div>
</template>

<style>
.my-sticky-header-column-table td:first-child {
  /* bg color is important for td; just specify one */
  background-color: grey;
}

.my-sticky-header-column-table tr th {
  position: sticky;
  top: 40px;
  /* higher than z-index for td below */
  z-index: 2;
  /* bg color is important; just specify one */
  background: grey;
}

/* this will be the loading indicator */
.my-sticky-header-column-table thead tr:last-child th {
  /* height of all previous header rows */
  top: 480px;
  /* highest z-index */
  z-index: 3;
}

.my-sticky-header-column-table thead tr:first-child th {
  top: 0 !important;
  z-index: 1;
}

.my-sticky-header-column-table tr:first-child th:first-child {
  /* highest z-index */
  z-index: 3;
}

.my-sticky-header-column-table td:first-child {
  z-index: 1;
}

.my-sticky-header-column-table td:first-child,
.my-sticky-header-column-table th:first-child {
  position: sticky;
  left: 0;
}

/* prevent scrolling behind sticky top row on focus */
.my-sticky-header-column-table tbody {
  /* height of all previous header rows */
  scroll-margin-top: 48px;
}
</style>
