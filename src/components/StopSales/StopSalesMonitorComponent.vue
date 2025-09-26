<script setup>
import { ref, onMounted, watch, computed } from 'vue';
import { useQuasar, Dialog } from 'quasar';
import { useMonitorStore } from 'src/stores/monitor-store';
import useGlobalStore from 'src/stores/global-store';
import DOMPurify from 'dompurify';

const storeGlobal = useGlobalStore();
const $q = useQuasar();
const monitorStore = useMonitorStore();
const tableData = ref([]);
const selectedUser = ref('Toda la oficina');
const userOptions = ref(['Toda la oficina']);
const selectedRows = ref([]);
const showSearchBar = ref(false);
const batchIdSearch = ref(''); 
const buildingSearch = ref('');
const buildingOrigin = ref([]);
const originOptions = ['as400', 'backnet', 'Schauinsland', 'Envio de emails'];
const actionNames = ref([]);
const actionOptions = [
  { label: 'Cierre', value: 'Cierre' },
  { label: 'Apertura', value: 'Apertura' },
  { label: 'Cierre Solo alojamiento', value: 'Cierre Solo alojamiento' },
  { label: 'Cierre Alojamiento y desayuno', value: 'Cierre Alojamiento y desayuno' },
  { label: 'Cierre Media pensión', value: 'Cierre Media pensión' },
  { label: 'Cierre Pensión completa', value: 'Cierre Pensión completa' },
  { label: 'Cierre Todo incluido', value: 'Cierre Todo incluido' },
  { label: 'Apertura Solo alojamiento', value: 'Apertura Solo alojamiento' },
  { label: 'Apertura Alojamiento y desayuno', value: 'Apertura Alojamiento y desayuno' },
  { label: 'Apertura Media pensión', value: 'Apertura Media pensión' },
  { label: 'Apertura Pensión completa', value: 'Apertura Pensión completa' },
  { label: 'Apertura Todo incluido', value: 'Apertura Todo incluido' },
  { label: 'Cierre anticipado', value: 'Cierre anticipado' },
  { label: 'Paro interno', value: 'Paro interno' },
  { label: 'Cierre por ocupación', value: 'Cierre por ocupación' },
  { label: 'Apertura por ocupación', value: 'Apertura por ocupación' },
];
const createdAtFrom = ref('');
const createdAtTo = ref('');
const activeFilters = ref({
  batch_id: undefined,
  building_origin: [],
  building_search: undefined,
  action_names: [], // Cambiado a array para soportar selección múltiple
  created_at_from: undefined,
  created_at_to: undefined
});
const pagination = ref({
  sortBy: 'batch_id',
  descending: true,
  page: 1,
  rowsPerPage: 20,
  rowsNumber: 0
});
let resumeTimeout = null;

const officeMap = {
  'PMI': 1,
  'AGP': 2,
  'IBZ': 3
};

const parseDate = (input, isToDate = false) => {
  if (!input || !/^\d{2}\d{2}\d{2}$/.test(input.replace(/-/g, ''))) {
    return null;
  }
  const day = input.slice(0, 2);
  const month = input.slice(2, 4);
  const year = `20${input.slice(4, 6)}`;
  const date = new Date(`${year}-${month}-${day}`);
  if (isNaN(date.getTime())) {
    return null;
  }
  if (isToDate) {
    return `${year}-${month}-${day}T23:59:59Z`;
  }
  return `${year}-${month}-${day}T00:00:00Z`;
};

const truncateDate = (date) => {
  if (!date) return null;
  const d = new Date(date);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

const formatDate = (isoDate) => {
  if (!isoDate) return '-';
  const date = new Date(isoDate);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
};

const formatDateTime = (isoDate) => {
  if (!isoDate) return '-';
  const date = new Date(isoDate);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day}-${month}-${year} ${hours}:${minutes}`;
};

const mapProcessIdToOrigin = (processId) => {
  const originMap = {
    1: 'backnet',
    2: 'as400',
    3: 'Schauinsland',
    4: 'Envio de emails'
  };
  return originMap[processId] || '-';
};

const getBatchProcessState = (row) => {
  let processId = null;
  if (row.building_origin === 'backnet') {
    processId = 1;
  } else if (row.building_origin === 'as400') {
    processId = 2;
  } else if (row.building_origin === 'Schauinsland') {
    processId = 3;
  } else if (row.building_origin === 'Envio de emails') {
    processId = 4;
  }
  const process = row.batch_processes?.find(proc => proc.process_id === processId);
  return {
    name: process?.state?.name || 'Desconocido',
    color: process?.state?.color_code || '#FFFF00'
  };
};

const columns = [
  { name: 'batch_id', label: 'Batch ID', field: 'id', align: 'left', sortable: true },
  { name: 'building_id', label: 'Building ID', field: 'building_id', align: 'left', sortable: true },
  { name: 'origin', label: 'Origin', field: 'building_origin', align: 'left', sortable: true },
  { name: 'building_name', label: 'Building Name', field: 'building_name', align: 'left', sortable: true },
  { 
    name: 'accommodation_code', 
    label: 'Accommodations', 
    field: row => {
      if (row.building_origin === 'Envio de emails') {
        const mailCount = row.mails?.length || 0;
        return mailCount > 0 ? `${mailCount} agencias` : '-';
      }
      return row.filtered_accommodations?.map(acc => acc.accommodation_code).join(', ') || '-';
    }, 
    align: 'left', 
    sortable: true 
  },
  { name: 'action_name', label: 'Action Name', field: row => row.action?.name || '-', align: 'left', sortable: true },
  { name: 'state_name', label: 'State Name', field: row => getBatchProcessState(row).name, align: 'left', sortable: true },
  { name: 'color_code', label: '', field: row => getBatchProcessState(row).color, align: 'center' },
  { name: 'start_date', label: 'Start Date', field: row => formatDate(row.start_date), align: 'left', sortable: true },
  { name: 'end_date', label: 'End Date', field: row => formatDate(row.end_date), align: 'left', sortable: true },
  { 
    name: 'updated_at', 
    label: 'Create or Update', 
    field: row => {
      let processId = null;
      if (row.building_origin === 'backnet') {
        processId = 1;
      } else if (row.building_origin === 'as400') {
        processId = 2;
      } else if (row.building_origin === 'Schauinsland') {
        processId = 3;
      } else if (row.building_origin === 'Envio de emails') {
        processId = 4;
      }
      const process = row.batch_processes?.find(proc => proc.process_id === processId);
      return formatDateTime(process?.updated_at);
    }, 
    align: 'left', 
    sortable: true 
  },
  { name: 'more_info', label: 'More Info', field: 'more_info', align: 'center', sortable: false }
];

const hasPausedProcesses = computed(() => {
  const userOffice = storeGlobal.globalUser.user_office;
  const officeGroupId = officeMap[userOffice];
  return tableData.value.some(batch => 
    batch.username === storeGlobal.globalUser.name && 
    batch.office_group_id === officeGroupId && 
    batch.batch_processes?.some(proc => proc.state_id === 5)
  );
});

const filterSelectableRows = (rows) => {
  const userOffice = storeGlobal.globalUser.user_office;
  const officeGroupId = officeMap[userOffice];
  return rows.filter(row => 
    row.username === storeGlobal.globalUser.name && 
    row.office_group_id === officeGroupId && 
    row.batch_processes?.some(proc => proc.state_id === 5)
  );
};

const handleResumeClick = async () => {
  if (resumeTimeout) {
    clearTimeout(resumeTimeout);
    resumeTimeout = null;
  }
  Dialog.create({
    title: 'Confirmar acción',
    message: '¿Quieres continuar todos los envíos pausados de la oficina?',
    cancel: { label: 'Cancelar', color: 'negative', flat: true },
    ok: { label: 'OK', color: 'positive' },
    persistent: true
  }).onOk(async () => {
    const userOffice = storeGlobal.globalUser.user_office;
    const officeGroupId = officeMap[userOffice];
    await monitorStore.resumeAllPausedProcesses($q, storeGlobal.globalUser.name, officeGroupId);
    await monitorStore.fetchMonitorData($q, { page: pagination.value.page, perPage: pagination.value.rowsPerPage });
    selectedRows.value = [];
  });
};

const handleCancelClick = async () => {
  if (selectedRows.value.length === 0) {
    $q.notify({
      type: 'warning',
      message: 'Por favor, selecciona al menos un proceso pausado para cancelar.',
    });
    return;
  }

  const userOffice = storeGlobal.globalUser.user_office;
  const officeGroupId = officeMap[userOffice];
  const processIds = selectedRows.value.flatMap(row => {
    if (row.office_group_id !== officeGroupId) return [];
    return row.batch_processes
      .filter(proc => proc.state_id === 5 && row.username === storeGlobal.globalUser.name)
      .map(proc => proc.id);
  });

  if (processIds.length === 0 || processIds.every(id => id === undefined)) {
    $q.notify({
      type: 'warning',
      message: 'No se puede pausar procesos de las filas seleccionadas.',
    });
    return;
  }

  Dialog.create({
    title: 'Confirmar acción',
    message: '¿Quieres cancelar los envíos seleccionados?',
    cancel: { label: 'Cancelar', color: 'negative', flat: true },
    ok: { label: 'OK', color: 'negative' },
    persistent: true
  }).onOk(async () => {
    await monitorStore.cancelSelectedProcesses($q, processIds);
    await monitorStore.fetchMonitorData($q, { page: pagination.value.page, perPage: pagination.value.rowsPerPage });
    selectedRows.value = [];
    if (resumeTimeout) {
      clearTimeout(resumeTimeout);
      resumeTimeout = null;
    }
  });
};

const scheduleAutoResume = () => {
  if (resumeTimeout) {
    clearTimeout(resumeTimeout);
  }
  resumeTimeout = setTimeout(async () => {
    const userOffice = storeGlobal.globalUser.user_office;
    const officeGroupId = officeMap[userOffice];
    await monitorStore.resumeAllPausedProcesses($q, storeGlobal.globalUser.name, officeGroupId);
    await monitorStore.fetchMonitorData($q, { page: pagination.value.page, perPage: pagination.value.rowsPerPage });
    selectedRows.value = [];
    $q.notify({
      type: 'positive',
      message: 'Los envíos pausados de la oficina se han reanudado automáticamente tras 10 minutos.',
    });
  }, 600000);
};

const processMessageDialog = ref(false);
const dialogTitle = ref('');
const dialogMessage = ref('');

const showProcessMessageDialog = (row) => {
  console.log('showProcessMessageDialog called for row:', {
    id: row.id,
    building_origin: row.building_origin,
    uniqueKey: row.uniqueKey,
    batch_processes: row.batch_processes,
    mails: row.mails,
    batch_contracts: row.batch_contracts,
    batch_agencies: row.batch_agencies
  });

  const mails = Array.isArray(row.mails) ? [...row.mails] : [];

  if (row.building_origin === 'Schauinsland') {
    const schauinslandProcess = row.batch_processes?.find(proc => proc.process_id === 3);
    const processMessage = schauinslandProcess?.process_message || 'No message available';
    dialogTitle.value = 'Detalle de Schauinsland';
    dialogMessage.value = DOMPurify.sanitize(processMessage);
  } else if (row.building_origin === 'Envio de emails') {
    if (mails.length === 0) {
      dialogTitle.value = 'Detalles de Envío de Emails';
      dialogMessage.value = 'No hay emails disponibles para este lote.';
    } else {
      let emailContent = '';
      mails.forEach((mail, index) => {
        console.log(`Processing mail ${index + 1}:`, mail);
        emailContent += `
          <div style="margin-bottom: 20px;">
            <strong>${DOMPurify.sanitize(mail.agency_id || '-')} - ${DOMPurify.sanitize(mail.agency_name || '-')}</strong><br>
            <strong>CCO:</strong> ${DOMPurify.sanitize(mail.cco || '-')} <br>
            <strong>Asunto:</strong> ${DOMPurify.sanitize(mail.subject || '-')} <br>
            <strong>Cuerpo:</strong><br>
            <div style="margin-top: 5px;">${DOMPurify.sanitize(mail.body)}</div>
            ${index < mails.length - 1 ? '<hr style="margin: 15px 0;">' : ''}
          </div>
        `;
      });
      dialogTitle.value = 'Detalles de Envío de Emails';
      dialogMessage.value = DOMPurify.sanitize(emailContent);
    }
  } else if (row.building_origin === 'as400' || row.building_origin === 'backnet') {
    const contracts = Array.isArray(row.batch_contracts) 
      ? row.batch_contracts.filter(contract => contract.building_origin === row.building_origin) 
      : [];
    const agencies = Array.isArray(row.batch_agencies) 
      ? row.batch_agencies.filter(agency => agency.building_origin === row.building_origin) 
      : [];
    let content = '';

    if (contracts.length === 0) {
      content += '<p>No hay contratos disponibles para este origen.</p>';
    } else {
      content += '<h5>Contracts</h5><ul>';
      contracts.forEach(contract => {
        console.log(`Processing contract:`, contract);
        content += `<li>${DOMPurify.sanitize(contract.contract_id || '-')} - ${DOMPurify.sanitize(contract.contract_name || '-')}</li>`;
      });
      content += '</ul>';
    }

    if (agencies.length === 0) {
      content += '<p>No hay fees disponibles para este origen.</p>';
    } else {
      content += '<h5>Fees</h5>';
      agencies.forEach((agency, index) => {
        console.log(`Processing agency ${index + 1}:`, agency);
        const agencyIds = agency.agency_id ? agency.agency_id.split(',') : [];
        const agencyNames = agency.agency_name ? agency.agency_name.split(',') : [];
        content += `
          <div style="margin-bottom: 20px;">
            <strong>${DOMPurify.sanitize(agency.fee_id || '-')} - ${DOMPurify.sanitize(agency.fee_name || '-')}</strong><br>
            <ul style="margin-top: 5px;">
        `;
        if (agencyIds.length === 0) {
          content += '<li>No hay agencias asociadas.</li>';
        } else {
          agencyIds.forEach((id, i) => {
            content += `<li>${DOMPurify.sanitize(id || '-')} - ${DOMPurify.sanitize(agencyNames[i] || '-')}</li>`;
          });
        }
        content += `</ul>${index < agencies.length - 1 ? '<hr style="margin: 15px 0;">' : ''}</div>`;
      });
    }
    dialogTitle.value = `Detalles del lote (${row.building_origin})`;
    dialogMessage.value = DOMPurify.sanitize(content);
  } else {
    dialogTitle.value = 'Detalles';
    dialogMessage.value = 'No hay información disponible.';
  }

  processMessageDialog.value = true;
};

const updateTableData = (monitorData) => {
  const userOffice = storeGlobal.globalUser.user_office;
  const officeGroupId = officeMap[userOffice];
  let filteredData = monitorData.data.filter(batch => batch.office_group_id === officeGroupId);

  if (selectedUser.value !== 'Toda la oficina') {
    filteredData = filteredData.filter(batch => batch.username === selectedUser.value);
  }

  if (activeFilters.value.action_names?.length > 0) {
    filteredData = filteredData.filter(batch => 
      activeFilters.value.action_names.includes(batch.action?.name)
    );
  }

  tableData.value = filteredData.flatMap(batch => {
    let batchBuildings = batch.batch_buildings || [];
    const batchDates = batch.batch_dates || [];
    const batchAccommodations = batch.batch_accommodations || [];
    const batchProcesses = batch.batch_processes || [];
    const mails = batch.mails || [];

    console.log(`Batch ID: ${batch.id}, Mails:`, mails);

    let rows = [];

    if (batchBuildings.length === 0 && (activeFilters.value.building_search || activeFilters.value.building_origin?.length)) {
      rows = [];
    } else if (batchDates.length === 0) {
      if (batchBuildings.length === 0) {
        if (!activeFilters.value.building_origin?.length || activeFilters.value.building_origin.includes('Todos')) {
          rows.push({
            ...batch,
            building_id: '-',
            building_name: '-',
            building_origin: '-',
            filtered_accommodations: [],
            batch_processes: batchProcesses,
            mails: mails,
            start_date: null,
            end_date: null,
            uniqueKey: `${batch.id}-no-dates-no-buildings`
          });
        }
      } else {
        rows = batchBuildings
          .filter(building => !activeFilters.value.building_origin?.length || activeFilters.value.building_origin.includes('Todos') || activeFilters.value.building_origin.includes(building.building_origin))
          .map(building => {
            const filteredAccommodations = batchAccommodations.filter(acc => acc.building_id === building.building_id) || [];
            return {
              ...batch,
              building_id: building.building_id.replace(/\(.*?\)/g, '').trim() || '-',
              building_name: building.building_name || '-',
              building_origin: building.building_origin || '-',
              filtered_accommodations: filteredAccommodations,
              batch_processes: batchProcesses,
              mails: mails,
              start_date: null,
              end_date: null,
              uniqueKey: `${batch.id}-${building.building_id}-no-dates`
            };
          });
      }
    } else {
      rows = batchDates.flatMap(date => {
        if (batchBuildings.length === 0) {
          if (!activeFilters.value.building_origin?.length || activeFilters.value.building_origin.includes('Todos')) {
            return [{
              ...batch,
              building_id: '-',
              building_name: '-',
              building_origin: '-',
              filtered_accommodations: [],
              batch_processes: batchProcesses,
              mails: mails,
              start_date: date.start_date,
              end_date: date.end_date,
              uniqueKey: `${batch.id}-${date.id}-no-buildings`
            }];
          }
          return [];
        }
        return batchBuildings
          .filter(building => !activeFilters.value.building_origin?.length || activeFilters.value.building_origin.includes('Todos') || activeFilters.value.building_origin.includes(building.building_origin))
          .map(building => {
            const filteredAccommodations = batchAccommodations.filter(acc => acc.dates_id === date.id && acc.building_id === building.building_id) || [];
            return {
              ...batch,
              building_id: building.building_id.replace(/\(.*?\)/g, '').trim() || '-',
              building_name: building.building_name || '-',
              building_origin: building.building_origin || '-',
              filtered_accommodations: filteredAccommodations,
              batch_processes: batchProcesses,
              mails: mails,
              start_date: date.start_date,
              end_date: date.end_date,
              uniqueKey: `${batch.id}-${date.id}-${building.building_id}`
            };
          });
      });
    }

    const firstBuilding = batchBuildings.length > 0 ? batchBuildings[0] : {
      building_id: '-',
      building_name: '-',
      filtered_accommodations: []
    };

    const as400Building = batchBuildings.find(building => building.building_origin === 'as400') || {
      building_id: '-',
      building_name: '-',
      filtered_accommodations: []
    };

    const additionalRows = [];

    const schauinslandProcess = batchProcesses.find(proc => proc.process_id === 3);
    if (schauinslandProcess && (!activeFilters.value.building_origin?.length || activeFilters.value.building_origin.includes('Todos') || activeFilters.value.building_origin.includes('Schauinsland'))) {
      additionalRows.push(
        ...batchDates.map(date => {
          const schauinslandAccommodations = batchAccommodations.filter(acc => acc.dates_id === date.id && acc.building_id === as400Building.building_id) || [];
          return {
            ...batch,
            building_id: firstBuilding.building_id.replace(/\(.*?\)/g, '').trim() || '-',
            building_name: firstBuilding.building_name || '-',
            building_origin: 'Schauinsland',
            filtered_accommodations: schauinslandAccommodations,
            batch_processes: batchProcesses,
            mails: mails,
            start_date: date.start_date,
            end_date: date.end_date,
            uniqueKey: `${batch.id}-${date.id}-3-virtual`
          };
        })
      );
    }

    const emailProcess = batchProcesses.find(proc => proc.process_id === 4);
    if (emailProcess && (!activeFilters.value.building_origin?.length || activeFilters.value.building_origin.includes('Todos') || activeFilters.value.building_origin.includes('Envio de emails'))) {
      const emailBuildingIds = [...new Set(batchBuildings.map(building => building.building_id.replace(/\(.*?\)/g, '').trim()))].filter(id => id).join(' - ') || '-';
      additionalRows.push({
        ...batch,
        building_id: emailBuildingIds,
        building_name: firstBuilding.building_name || '-',
        building_origin: 'Envio de emails',
        filtered_accommodations: firstBuilding.filtered_accommodations || [],
        batch_processes: batchProcesses,
        mails: mails,
        start_date: batchDates[0]?.start_date || null,
        end_date: batchDates[0]?.end_date || null,
        uniqueKey: `${batch.id}-4-virtual`
      });
    }

    return [...rows, ...additionalRows];
  });
};

const handleRequest = async (props) => {
  const { page, rowsPerPage, sortBy, descending } = props.pagination;
  pagination.value = { page, rowsPerPage, sortBy, descending, rowsNumber: monitorStore.monitorData.total };

  try {
    if (activeFilters.value.building_search || activeFilters.value.building_origin?.length || activeFilters.value.action_names?.length || activeFilters.value.created_at_from || activeFilters.value.created_at_to) {
      const filters = {
        building_search: activeFilters.value.building_search,
        building_origin: activeFilters.value.building_origin?.length ? activeFilters.value.building_origin : undefined,
        action_names: activeFilters.value.action_names?.length ? activeFilters.value.action_names : undefined,
        created_at_from: activeFilters.value.created_at_from?.split('T')[0],
        created_at_to: activeFilters.value.created_at_to?.split('T')[0]
      };
      await monitorStore.fetchMonitorDataFiltered($q, { filters, page, perPage: rowsPerPage });
    } else {
      await monitorStore.fetchMonitorData($q, { page, perPage: rowsPerPage });
    }
    pagination.value.rowsNumber = monitorStore.monitorData.total;
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: 'Error al cargar los datos de la tabla.',
    });
  }
};

const handleSearch = async () => {
  if (!batchIdSearch.value.trim() && !buildingSearch.value.trim() && !buildingOrigin.value.length && !actionNames.value.length && !createdAtFrom.value && !createdAtTo.value) {
    return;
  }

  let fromDate = parseDate(createdAtFrom.value.replace(/-/g, ''));
  let toDate = parseDate(createdAtTo.value.replace(/-/g, ''), true);

  if (fromDate && !toDate) {
    toDate = parseDate(createdAtFrom.value.replace(/-/g, ''), true);
  }

  if (fromDate && toDate && new Date(toDate) < new Date(fromDate)) {
    $q.notify({
      type: 'negative',
      message: 'La fecha "hasta" no puede ser anterior a la fecha "desde".'
    });
    return;
  }

  try {
    const filters = {
      batch_id: batchIdSearch.value.trim() || undefined,
      building_search: buildingSearch.value.trim() || undefined,
      building_origin: buildingOrigin.value.length ? buildingOrigin.value : undefined,
      action_names: actionNames.value.length ? actionNames.value.map(opt => opt.value) : undefined,
      created_at_from: fromDate ? fromDate.split('T')[0] : undefined,
      created_at_to: toDate ? toDate.split('T')[0] : undefined
    };
    activeFilters.value = {
      batch_id: batchIdSearch.value.trim() || undefined,
      building_search: buildingSearch.value.trim() || undefined,
      building_origin: buildingOrigin.value.length ? buildingOrigin.value : undefined,
      action_names: actionNames.value.length ? actionNames.value.map(opt => opt.value) : [],
      created_at_from: fromDate,
      created_at_to: toDate
    };
    pagination.value.page = 1;
    await monitorStore.fetchMonitorDataFiltered($q, { 
      filters, 
      page: pagination.value.page, 
      perPage: pagination.value.rowsPerPage 
    });
    pagination.value.rowsNumber = monitorStore.monitorData.total;
    $q.notify({
      type: 'positive',
      message: 'Búsqueda realizada con éxito.',
    });
  } catch (error) {
    // Error manejado por el store
  }
};

const handleClearSearch = async () => {
  batchIdSearch.value = '';
  buildingSearch.value = '';
  buildingOrigin.value = [];
  actionNames.value = [];
  createdAtFrom.value = '';
  createdAtTo.value = '';
  activeFilters.value = {};
  showSearchBar.value = false;
  pagination.value.page = 1;
  try {
    await monitorStore.fetchMonitorData($q, { 
      page: pagination.value.page, 
      perPage: pagination.value.rowsPerPage 
    });
    pagination.value.rowsNumber = monitorStore.monitorData.total;
    $q.notify({
      type: 'positive',
      message: 'Búsqueda limpia, datos originales cargados.',
    });
  } catch (error) {
    // Error manejado por el store
  }
};

const toggleSearchBar = () => {
  showSearchBar.value = !showSearchBar.value;
};

onMounted(async () => {
  try {
    await monitorStore.fetchMonitorData($q, { 
      page: pagination.value.page, 
      perPage: pagination.value.rowsPerPage 
    });
    const userOffice = storeGlobal.globalUser.user_office;
    const officeGroupId = officeMap[userOffice];
    const officeBatches = monitorStore.monitorData.data.filter(batch => batch.office_group_id === officeGroupId);
    const users = [...new Set(officeBatches.map(batch => batch.username))];
    userOptions.value = ['Toda la oficina', ...users];
    updateTableData(monitorStore.monitorData);
    pagination.value.rowsNumber = monitorStore.monitorData.total;
  } catch (error) {
    Dialog.create({
      title: 'Error',
      message: 'No se pudieron cargar los datos del monitor: ' + error.message,
      ok: { label: 'OK', color: 'negative' },
      persistent: true,
    });
  }
});

watch(hasPausedProcesses, (newValue, oldValue) => {
  if (newValue && !oldValue) {
    scheduleAutoResume();
  } else if (!newValue && resumeTimeout) {
    clearTimeout(resumeTimeout);
    resumeTimeout = null;
  }
});

watch(() => monitorStore.monitorData, (newData) => {
  updateTableData(newData);
  pagination.value.rowsNumber = newData.total;
}, { deep: true });

watch(selectedUser, () => {
  updateTableData(monitorStore.monitorData);
});
</script>

<template>
  <div>
    <div class="q-pa-md q-mb-md bg-grey-2 header-container">
      <div class="user-info">
        <div>
          Usuario: <span class="red-text">{{ storeGlobal.globalUser.name }}</span>
        </div>
        <div>
          Oficina:
          <span class="red-text">{{ storeGlobal.globalUser.user_office }}</span>
        </div>
      </div>
      <div class="title-center">
        <div class="select-container">
          <span>Paros de:</span>
          <q-select
            v-model="selectedUser"
            :options="userOptions"
            dense
            outlined
            class="q-ml-sm"
            style="width: 200px;"
          />
          <q-btn
            icon="search"
            flat
            dense
            class="q-ml-sm"
            @click="toggleSearchBar"
          >
            <q-tooltip>Mostrar/Ocultar búsqueda</q-tooltip>
          </q-btn>
        </div>
      </div>
      <div class="spacer">
        <q-btn
          v-if="hasPausedProcesses"
          icon="outbox"
          label="Continuar Envíos"
          color="positive"
          no-caps
          dense
          @click="handleResumeClick"
          class="q-mr-sm"
        >
          <q-tooltip>Reanudar todos los envíos pausados</q-tooltip>
        </q-btn>
        <q-btn
          v-if="hasPausedProcesses"
          icon="block"
          label="Cancelar Envío"
          color="negative"
          no-caps
          dense
          @click="handleCancelClick"
          class="q-ml-sm"
        >
          <q-tooltip>Cancelar los envíos seleccionados</q-tooltip>
        </q-btn>
      </div>
    </div>

    <div class="search-wrapper" :class="{ 'show': showSearchBar }">
      <div class="q-pa-md q-mb-md bg-grey-2 search-container">
        <div class="search-input">
       <q-input
            v-model="batchIdSearch"
            label="Batch ID"
            dense
            outlined
            class="q-mr-sm date-input"
            style="width: 80px;"
            :rules="[(val) => !val || /^\d+$/.test(val) || 'Solo números']"
>
              <q-tooltip>Buscar por ID del lote</q-tooltip>
            </q-input>
          <q-input
            v-model="buildingSearch"
            label="Building (Nombre o ID)"
            dense
            outlined
            class="q-mr-sm"
            style="width: 300px;"
          />
          <q-select
            v-model="buildingOrigin"
            :options="originOptions"
            label="Origin"
            dense
            outlined
            multiple
            chips
            clearable
            class="q-mr-sm"
            style="width: 150px;"
            @update:modelValue="handleSearch"
          />
          <q-select
            v-model="actionNames"
            :options="actionOptions"
            label="Action"
            dense
            outlined
            multiple
            chips
            clearable
            class="q-mr-sm"
            style="width: 250px;"
          >
            <q-tooltip>Seleccionar tipos de acción</q-tooltip>
          </q-select>
          <q-input
            v-model="createdAtFrom"
            label="Fecha desde (dd-mm-yy)"
            dense
            outlined
            class="q-mr-sm date-input"
            style="width: 150px;"
            mask="##-##-##"
            :rules="[
              (val) =>
                !val || /^\d{2}-\d{2}-\d{2}$/.test(val) || 'Formato: dd-mm-yy',
            ]"
          >
            <q-tooltip>Fecha de creación desde (dd-mm-yy)</q-tooltip>
          </q-input>
          <q-input
            v-model="createdAtTo"
            label="Fecha hasta (dd-mm-yy)"
            dense
            outlined
            class="q-mr-sm date-input"
            style="width: 150px;"
            mask="##-##-##"
            :rules="[
              (val) =>
                !val || /^\d{2}-\d{2}-\d{2}$/.test(val) || 'Formato: dd-mm-yy',
            ]"
          >
            <q-tooltip>Fecha de creación hasta (dd-mm-yy)</q-tooltip>
          </q-input>
          <q-btn
            icon="search"
            label="Buscar"
            color="info"
            dense
            no-caps
            @click="handleSearch"
            class="q-mr-sm"
          >
            <q-tooltip>Buscar por batch ID, nombre, ID del edificio, acción o fecha</q-tooltip>
          </q-btn>
          <q-btn
            icon="search_off"
            label="Limpiar"
            color="negative"
            dense
            no-caps
            @click="handleClearSearch"
          >
            <q-tooltip>Limpiar búsqueda y recargar datos</q-tooltip>
          </q-btn>
        </div>
      </div>
    </div>

    <q-table
      title="Monitor de Batches"
      :rows="tableData"
      :columns="columns"
      row-key="uniqueKey"
      :loading="monitorStore.loading"
      flat
      bordered
      dense
      selection="multiple"
      :selected="selectedRows"
      :selectable="filterSelectableRows"
      v-model:pagination="pagination"
      :rows-per-page-options="[20, 50]"
      @request="handleRequest"
      @update:selected="(value) => (selectedRows = value)"
    >
      <template v-slot:body-cell-color_code="props">
        <q-td :props="props" class="text-center">
          <div
            v-if="props.value && props.value !== '-'"
            :style="{
              width: '20px',
              height: '20px',
              backgroundColor: props.value,
              borderRadius: '50%',
              display: 'inline-block',
              marginRight: '30px',
              marginLeft: '-25px',
            }"
          ></div>
          <span v-else>-</span>
        </q-td>
      </template>
      <template v-slot:body-cell-more_info="props">
        <q-td :props="props" class="text-center">
          <q-btn
            flat
            dense
            round
            icon="visibility"
            :disable="false"
            @click="showProcessMessageDialog(props.row)"
          />
        </q-td>
      </template>
      <template v-slot:loading>
        <q-inner-loading showing>
          <q-spinner size="50px" color="primary" />
        </q-inner-loading>
      </template>
    </q-table>

    <q-dialog v-model="processMessageDialog" class="process-message-dialog">
      <q-card style="max-width: 1000px; width: 90%; min-width: 500px;" class="q-pa-md">
        <q-card-section>
          <div class="text-h5">{{ dialogTitle }}</div>
        </q-card-section>
        <q-card-section>
          <div class="v-html-content" v-html="dialogMessage"></div>
        </q-card-section>
        <q-card-actions align="right">
        </q-card-actions>
      </q-card>
    </q-dialog>
  </div>
</template>

<style scoped>
.header-container {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 60px;
  width: 100%;
  position: relative;
  padding: 0 10px;
}

.user-info {
  text-align: left;
  padding-left: 10px;
  font-size: 1rem;
  color: #333;
  flex-shrink: 0;
}

.red-text {
  color: red;
}

.title-center {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  text-align: center;
}

.select-container {
  display: flex;
  align-items: center;
}

.select-container span {
  font-size: 1.2rem;
  color: #333;
  margin-right: 8px;
}

.spacer {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-right: 10px;
  gap: 8px;
}

.search-wrapper {
  max-height: 0;
  overflow: hidden;
  transition: max-height 0.3s ease-in-out, opacity 0.3s ease-in-out;
  opacity: 0;
}

.search-wrapper.show {
  max-height: 160px;
  opacity: 1;
}

.search-container {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
}

.search-input {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.date-input {
  margin-top: 18px;
}

.q-table th[aria-label="More Info"],
.q-table td:nth-child(12) {
  width: 100px;
  text-align: center;
}

.q-dialog.process-message-dialog :deep(.q-card) {
  max-width: 1000px;
  width: 90%;
  min-width: 500px;
  padding: 0;
  margin: 0;
}

.q-dialog.process-message-dialog :deep(.q-card-section) {
  padding: 0 16px;
}

.q-dialog.process-message-dialog :deep(.q-card-section:first-child) {
  padding: 0 16px;
  margin-bottom: 0;
}

.q-dialog.process-message-dialog :deep(.text-h5) {
  margin: 0;
  line-height: 1.2;
  padding-top: 4px;
}

.q-dialog.process-message-dialog :deep(.v-html-content) {
  font-size: 14px;
  line-height: 1.3;
  padding: 0 16px;
  max-height: 60vh;
  overflow-y: auto;
  margin: 0;
}

.q-dialog.process-message-dialog :deep(.v-html-content h5) {
  font-size: 14px;
  font-weight: bold;
  margin: 0;
  line-height: 1.2;
}

.q-dialog.process-message-dialog :deep(.v-html-content ul) {
  margin: 0 0 4px 16px;
  padding: 0;
}

.q-dialog.process-message-dialog :deep(.v-html-content li) {
  margin-bottom: 1px;
}

.q-dialog.process-message-dialog :deep(.v-html-content strong) {
  font-weight: bold;
  margin-bottom: 1px;
  display: inline-block;
}

.q-dialog.process-message-dialog :deep(.v-html-content div) {
  margin-bottom: 4px;
}

.q-dialog.process-message-dialog :deep(.v-html-content hr) {
  margin: 4px 0;
}

.q-dialog.process-message-dialog :deep(.v-html-content p) {
  margin: 0;
}

.q-dialog.process-message-dialog :deep(.v-html-content span[style*="color:red"]) {
  color: red;
}

.q-dialog.process-message-dialog :deep(.v-html-content table) {
  font-size: 14px;
  margin: 0;
}

.q-dialog.process-message-dialog :deep(.v-html-content td, th) {
  text-align: left;
  padding: 2px;
}
</style>