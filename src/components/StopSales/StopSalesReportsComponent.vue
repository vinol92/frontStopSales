<script setup>
import { ref, computed, watch } from 'vue';
import { useQuasar } from 'quasar';
import useGlobalStore from 'src/stores/global-store';
import { useReportsStore } from 'src/stores/reports-store';

// Estado para controlar la carga de scripts
const scriptsLoaded = ref({
  xlsx: false,
  jspdf: false,
  autotable: false
});

// Cargar bibliotecas para exportación de forma secuencial
const loadExternalScripts = () => {
  const loadScript = (src, key) => {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.onload = () => {
        scriptsLoaded.value[key] = true;
        console.log(`${key} script loaded successfully`);
        resolve();
      };
      script.onerror = () => {
        console.error(`Failed to load ${key} script from ${src}`);
        $q.notify({
          type: 'negative',
          message: `Error al cargar la biblioteca ${key}. Intente de nuevo más tarde.`
        });
        reject(new Error(`Failed to load ${key}`));
      };
      document.head.appendChild(script);
    });
  };

  // Cargar scripts de forma secuencial
  loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', 'xlsx')
    .then(() => loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', 'jspdf'))
    .then(() => loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js', 'autotable'))
    .catch(error => {
      console.error('Error loading scripts:', error);
    });
};
loadExternalScripts();

const storeGlobal = useGlobalStore();
const reportsStore = useReportsStore();
const $q = useQuasar();

const showSearchBar = ref(false);
const showTableContainer = ref(false);
const batchSearch = ref('');
const buildingSearch = ref('');
const buildingOrigin = ref([]);
const actionNames = ref([]);
const accoCodeSearch = ref('');
const accommodationNameSearch = ref('');
const contractSearch = ref('');
const feeSearch = ref('');
const agencySearch = ref('');
const regimeSearch = ref('');
const allocationSearch = ref('');
const dateFrom = ref('');
const dateTo = ref('');
const createdAtFrom = ref('');
const createdAtTo = ref('');
const showDownloadDialog = ref(false);

// Checkboxes para visibilidad de columnas, por defecto todos marcados
const showBatch = ref(true);
const showBuilding = ref(true);
const showOrigin = ref(true);
const showAction = ref(true);
const showAccoCode = ref(true);
const showAccommodationName = ref(true);
const showContract = ref(true);
const showFee = ref(true);
const showAgency = ref(true);
const showRegime = ref(true);
const showAllocation = ref(true);
const showDates = ref(true);
const showCreatedAt = ref(true);

const buildingOriginOptions = [
  { label: 'as400', value: 'as400' },
  { label: 'backnet', value: 'backnet' },
];

const actionOptions = [
  { label: 'Cierre', value: 'Cierre' },
  { label: 'Apertura', value: 'Apertura' },
  {label: 'Release', value: 'Release' },
  {label: 'Estancia minima', value: 'Estancia minima' },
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

// Función para formatear fechas a dd/mm/aaaa
const formatDate = (dateStr) => {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
};

// Transformar reportsStore.reportsData en tableData
const tableData = ref([]);
const updateTableData = (data) => {
  console.log('Updating tableData with data:', JSON.stringify(data, null, 2));
  // Filtrar batches localmente por batchSearch.value
  let filteredData = batchSearch.value
    ? data.filter(batch => batch.id === parseInt(batchSearch.value))
    : data;

  console.log(`Filtered data by batchSearch.value=${batchSearch.value}:`, JSON.stringify(filteredData, null, 2));

  tableData.value = filteredData.flatMap(batch => {
    const batchBuildings = batch.batch_buildings || [];
    let batchDates = batch.batch_dates || [];
    let batchAccommodations = batch.batch_accommodations || [];
    let batchContracts = batch.batch_contracts || [];
    let batchAgencies = batch.batch_agencies || [];
    const batchRegimes = batch.batch_regimes || [];
    const batchAllocations = batch.batch_allocations || [];

    // Filtrar acomodaciones por fechas válidas
    if (batchDates.length > 0) {
      const validDateIds = batchDates.map(date => date.id);
      batchAccommodations = batchAccommodations.filter(acc => validDateIds.includes(acc.dates_id));
    }

    // Filtrar acomodaciones por accommodation_code y accommodation_name_search
    if (accoCodeSearch.value) {
      const codes = accoCodeSearch.value.split(',').map(code => code.trim().toLowerCase());
      batchAccommodations = batchAccommodations.filter(acc => 
        codes.some(code => acc.accommodation_code?.toLowerCase() === code)
      );
    }
    if (accommodationNameSearch.value) {
      const names = accommodationNameSearch.value.split(',').map(name => name.trim().toLowerCase());
      batchAccommodations = batchAccommodations.filter(acc => 
        names.some(name => acc.accommodation_name?.toLowerCase().includes(name))
      );
    }

    // Filtrar contratos por contract_search
    if (contractSearch.value) {
      const contractTerms = contractSearch.value.split(',').map(term => term.trim().toLowerCase());
      batchContracts = batchContracts.filter(contract => 
        contractTerms.some(term => 
          contract.contract_name?.toLowerCase().includes(term) || 
          contract.contract_id?.toLowerCase().includes(term)
        )
      );
    }

    // Filtrar agencias por fee_search y agency_search
    if (feeSearch.value || agencySearch.value) {
      const feeTerms = feeSearch.value ? feeSearch.value.split(',').map(term => term.trim().toLowerCase()) : [];
      const agencyTerms = agencySearch.value ? agencySearch.value.split(',').map(term => term.trim().toLowerCase()) : [];
      console.log(`Batch ${batch.id}: agencySearch.value`, agencySearch.value);
      console.log(`Batch ${batch.id}: agencyTerms`, agencyTerms);
      console.log(`Batch ${batch.id}: feeTerms`, feeTerms);
      console.log(`Batch ${batch.id}: batchAgencies before filter`, JSON.stringify(batchAgencies, null, 2));

      const agencyGroups = {};
      batchAgencies.forEach(agency => {
        const agencyNames = agency.agency_name ? agency.agency_name.split(',') : [];
        const agencyIds = agency.agency_id ? agency.agency_id.split(',') : [];
        console.log(`Batch ${batch.id}: Processing agency`, agency.agency_name);
        console.log(`Batch ${batch.id}: agencyNames`, agencyNames);
        console.log(`Batch ${batch.id}: agencyIds`, agencyIds);

        agencyNames.forEach((name, index) => {
          const id = agencyIds[index] || '';
          const matchesFee = feeTerms.length === 0 || feeTerms.some(term => 
            agency.fee_name?.toLowerCase().includes(term) || 
            agency.fee_id?.toLowerCase().includes(term)
          );
          const matchesAgency = agencyTerms.length === 0 || agencyTerms.some(term => 
            name.toLowerCase().includes(term) || 
            id.toLowerCase().includes(term)
          );
          console.log(`Batch ${batch.id}: Agency ${name} (ID: ${id}) - matchesFee: ${matchesFee}, matchesAgency: ${matchesAgency}`);
          if (matchesFee && matchesAgency) {
            const key = `${agency.fee_id}-${agency.fee_name}`;
            if (!agencyGroups[key]) {
              agencyGroups[key] = {
                ...agency,
                agency_name: [],
                agency_id: []
              };
            }
            agencyGroups[key].agency_name.push(name.trim());
            agencyGroups[key].agency_id.push(id.trim());
          }
        });
      });

      const filteredAgencies = Object.values(agencyGroups).map(group => ({
        ...group,
        agency_name: group.agency_name.join(','),
        agency_id: group.agency_id.join(',')
      }));
      batchAgencies = filteredAgencies;
      console.log(`Batch ${batch.id}: batchAgencies after filter`, JSON.stringify(batchAgencies, null, 2));
    }

    // Depuración: Mostrar contractIds, regimes, accommodationIds y allocations
    console.log(`Batch ${batch.id}: batch_contracts`, JSON.stringify(batchContracts, null, 2));
    console.log(`Batch ${batch.id}: batch_agencies`, JSON.stringify(batchAgencies, null, 2));
    console.log(`Batch ${batch.id}: batch_regimes`, JSON.stringify(batchRegimes, null, 2));
    console.log(`Batch ${batch.id}: batch_accommodations`, JSON.stringify(batchAccommodations, null, 2));
    console.log(`Batch ${batch.id}: batch_allocations`, JSON.stringify(batchAllocations, null, 2));

    // Caso: sin fechas ni edificios
    if (batchDates.length === 0 && batchBuildings.length === 0) {
      console.log(`Batch ${batch.id}: No dates, no buildings`);
      if (
        (actionNames.value.length && !actionNames.value.some(opt => opt.value === batch.action?.name)) ||
        (accoCodeSearch.value && batchAccommodations.length === 0) ||
        (accommodationNameSearch.value && batchAccommodations.length === 0) ||
        (contractSearch.value && batchContracts.length === 0) ||
        ((feeSearch.value || agencySearch.value) && batchAgencies.length === 0)
      ) {
        return [];
      }
      return [{
        ...batch,
        building_id: '-',
        building_name: '-',
        building_origin: '-',
        filtered_accommodations: batchAccommodations,
        filtered_contracts: batchContracts,
        filtered_agencies: batchAgencies,
        filtered_regimes: batchRegimes,
        filtered_allocations: batchAllocations,
        start_date: null,
        end_date: null,
        uniqueKey: `${batch.id}-no-dates-no-buildings`
      }];
    }

    // Caso: sin fechas, pero con edificios
    if (batchDates.length === 0) {
      console.log(`Batch ${batch.id}: No dates, ${batchBuildings.length} buildings`);
      return batchBuildings
        .filter(building => !buildingOrigin.value.length || buildingOrigin.value.some(opt => opt.value === building.building_origin))
        .filter(() => !actionNames.value.length || actionNames.value.some(opt => opt.value === batch.action?.name))
        .map(building => {
          const filteredContracts = batchContracts.filter(contract => contract.building_id === building.building_id) || [];
          const filteredAccommodations = batchAccommodations.filter(acc => acc.building_id === building.building_id) || [];
          const filteredAgencies = batchAgencies.filter(agency => agency.building_id === building.building_id) || [];
          const contractIds = filteredContracts.map(contract => contract.id);
          console.log(`Batch ${batch.id}, building ${building.building_id}: contractIds`, contractIds);
          const filteredRegimes = batchRegimes.filter(regime => contractIds.includes(regime.contract_id)) || [];
          console.log(`Batch ${batch.id}, building ${building.building_id}: filteredRegimes`, JSON.stringify(filteredRegimes, null, 2));
          const accommodationIds = filteredAccommodations.map(acc => acc.id);
          console.log(`Batch ${batch.id}, building ${building.building_id}: accommodationIds`, accommodationIds);
          const filteredAllocations = batchAllocations.filter(allocation => accommodationIds.includes(allocation.accommodation_id)) || [];
          console.log(`Batch ${batch.id}, building ${building.building_id}: filteredAllocations`, JSON.stringify(filteredAllocations, null, 2));
          console.log(`Batch ${batch.id}, building ${building.building_id}: filteredAgencies`, JSON.stringify(filteredAgencies, null, 2));
          console.log(`Batch ${batch.id}, building ${building.building_id}: ${filteredAccommodations.length} accommodations, ${filteredContracts.length} contracts, ${filteredAgencies.length} agencies, ${filteredRegimes.length} regimes, ${filteredAllocations.length} allocations`);

          // Descartar la fila si no hay contratos, agencias, acomodaciones
          if (
            (accoCodeSearch.value && filteredAccommodations.length === 0) ||
            (accommodationNameSearch.value && filteredAccommodations.length === 0) ||
            (contractSearch.value && filteredContracts.length === 0) ||
            ((feeSearch.value || agencySearch.value) && filteredAgencies.length === 0)
          ) {
            return [];
          }
          return [{
            ...batch,
            building_id: building.building_id?.replace(/\(.*?\)/g, '').trim() || '-',
            building_name: building.building_name || '-',
            building_origin: building.building_origin || '-',
            filtered_accommodations: filteredAccommodations,
            filtered_contracts: filteredContracts,
            filtered_agencies: filteredAgencies,
            filtered_regimes: filteredRegimes,
            filtered_allocations: filteredAllocations,
            start_date: null,
            end_date: null,
            uniqueKey: `${batch.id}-${building.building_id}-no-dates`
          }];
        })
        .flat();
    }

    // Caso: con fechas
    console.log(`Batch ${batch.id}: ${batchDates.length} dates, ${batchBuildings.length} buildings`);
    return batchDates.flatMap(date => {
      if (batchBuildings.length === 0) {
        console.log(`Batch ${batch.id}, date ${date.id}: No buildings`);
        if (
          (actionNames.value.length && !actionNames.value.some(opt => opt.value === batch.action?.name)) ||
          (accoCodeSearch.value && batchAccommodations.length === 0) ||
          (accommodationNameSearch.value && batchAccommodations.length === 0) ||
          (contractSearch.value && batchContracts.length === 0) ||
          ((feeSearch.value || agencySearch.value) && batchAgencies.length === 0)
        ) {
          return [];
        }
        const filteredAccommodations = batchAccommodations.filter(acc => acc.dates_id === date.id) || [];
        const filteredContracts = batchContracts;
        const filteredAgencies = batchAgencies.filter(agency => agency.building_id === null || agency.building_id === '-') || [];
        const filteredRegimes = batchRegimes;
        const filteredAllocations = batchAllocations;

        // Descartar la fila si no hay contratos, agencias o acomodaciones válidas
        if (
          (accoCodeSearch.value && filteredAccommodations.length === 0) ||
          (accommodationNameSearch.value && filteredAccommodations.length === 0) ||
          (contractSearch.value && filteredContracts.length === 0) ||
          ((feeSearch.value || agencySearch.value) && filteredAgencies.length === 0)
        ) {
          return [];
        }

        return [{
          ...batch,
          building_id: '-',
          building_name: '-',
          building_origin: '-',
          filtered_accommodations: filteredAccommodations,
          filtered_contracts: batchContracts,
          filtered_agencies: batchAgencies,
          filtered_regimes: filteredRegimes,
          filtered_allocations: batchAllocations,
          start_date: date.start_date,
          end_date: date.end_date,
          uniqueKey: `${batch.id}-${date.id}-no-buildings`
        }];
      }
      return batchBuildings
        .filter(building => !buildingOrigin.value.length || buildingOrigin.value.some(opt => opt.value === building.building_origin))
        .filter(() => !actionNames.value.length || actionNames.value.some(opt => opt.value === batch.action?.name))
        .map(building => {
          const filteredContracts = batchContracts.filter(contract => contract.building_id === building.building_id) || [];
          const filteredAccommodations = batchAccommodations.filter(acc => acc.dates_id === date.id && acc.building_id === building.building_id) || [];
          const filteredAgencies = batchAgencies.filter(agency => agency.building_id === building.building_id) || [];
          const contractIds = filteredContracts.map(contract => contract.id);
          console.log(`Batch ${batch.id}, date ${date.id}, building ${building.building_id}: contractIds`, contractIds);
          const filteredRegimes = batchRegimes.filter(regime => contractIds.includes(regime.contract_id)) || [];
          console.log(`Batch ${batch.id}, date ${date.id}, building ${building.building_id}: filteredRegimes`, JSON.stringify(filteredRegimes, null, 2));
          const accommodationIds = filteredAccommodations.map(acc => acc.id);
          console.log(`Batch ${batch.id}, date ${date.id}, building ${building.building_id}: accommodationIds`, accommodationIds);
          const filteredAllocations = batchAllocations.filter(allocation => accommodationIds.includes(allocation.accommodation_id)) || [];
          console.log(`Batch ${batch.id}, date ${date.id}, building ${building.building_id}: filteredAllocations`, JSON.stringify(filteredAllocations, null, 2));
          console.log(`Batch ${batch.id}, date ${date.id}, building ${building.building_id}: filteredAgencies`, JSON.stringify(filteredAgencies, null, 2));
          console.log(`Batch ${batch.id}, date ${date.id}, building ${building.building_id}: ${filteredAccommodations.length} accommodations, ${filteredContracts.length} contracts, ${filteredAgencies.length} agencies, ${filteredRegimes.length} regimes, ${filteredAllocations.length} allocations`);

          // Descartar la fila si no hay contratos, agencias o acomodaciones válidas
          if (
            (accoCodeSearch.value && filteredAccommodations.length === 0) ||
            (accommodationNameSearch.value && filteredAccommodations.length === 0) ||
            (contractSearch.value && filteredContracts.length === 0) ||
            ((feeSearch.value || agencySearch.value) && filteredAgencies.length === 0)
          ) {
            return [];
          }

          return [{
            ...batch,
            building_id: building.building_id?.replace(/\(.*?\)/g, '').trim() || '-',
            building_name: building.building_name || '-',
            building_origin: building.building_origin || '-',
            filtered_accommodations: filteredAccommodations,
            filtered_contracts: filteredContracts,
            filtered_agencies: filteredAgencies,
            filtered_regimes: filteredRegimes,
            filtered_allocations: filteredAllocations,
            start_date: date.start_date,
            end_date: date.end_date,
            uniqueKey: `${batch.id}-${date.id}-${building.building_id || 'no-building'}`
          }];
        })
        .flat();
    });
  });
};

// Actualizar tableData cuando cambie reportsStore.reportsData
watch(() => reportsStore.reportsData, (newData) => {
  console.log('reportsStore.reportsData:', JSON.stringify(newData, null, 2));
  updateTableData(newData);
}, { deep: true });

const toggleSearchBar = () => {
  showSearchBar.value = !showSearchBar.value;
};

const handleClearSearch = () => {
  batchSearch.value = '';
  buildingSearch.value = '';
  buildingOrigin.value = [];
  actionNames.value = [];
  accoCodeSearch.value = '';
  accommodationNameSearch.value = '';
  contractSearch.value = '';
  feeSearch.value = '';
  agencySearch.value = '';
  regimeSearch.value = '';
  allocationSearch.value = '';
  dateFrom.value = '';
  dateTo.value = '';
  createdAtFrom.value = '';
  createdAtTo.value = '';
  showTableContainer.value = false;
  $q.notify({
    type: 'positive',
    message: 'Filtros limpiados.',
  });
};

const handleGenerateTable = async () => {
  const filters = {
    batch_id: batchSearch.value ? parseInt(batchSearch.value) : undefined,
    building_search: buildingSearch.value ? buildingSearch.value : undefined,
    building_origin: buildingOrigin.value.length ? buildingOrigin.value.map(opt => opt.value) : undefined,
    action_names: actionNames.value.length ? actionNames.value.map(opt => opt.value) : undefined,
    accommodation_code: accoCodeSearch.value ? accoCodeSearch.value.split(',').map(code => code.trim()) : undefined,
    accommodation_name_search: accommodationNameSearch.value ? accommodationNameSearch.value.split(',').map(name => name.trim()) : undefined,
    contract_search: contractSearch.value ? contractSearch.value.split(',').map(term => term.trim()) : undefined,
    fee_search: feeSearch.value ? feeSearch.value.split(',').map(term => term.trim()) : undefined,
    agency_search: agencySearch.value ? agencySearch.value.split(',').map(term => term.trim()) : undefined,
    code_regime: regimeSearch.value ? regimeSearch.value : undefined,
    allocation_value: allocationSearch.value ? allocationSearch.value : undefined,
    start_date_from: dateFrom.value ? dateFrom.value : undefined,
    start_date_to: dateTo.value ? dateTo.value : undefined,
    end_date_from: dateFrom.value ? dateFrom.value : undefined,
    end_date_to: dateTo.value ? dateTo.value : undefined,
    created_at_from: createdAtFrom.value ? createdAtFrom.value : undefined,
    created_at_to: createdAtTo.value ? createdAtTo.value : undefined,
  };
  console.log('Filters sent to backend:', JSON.stringify(filters, null, 2));
  try {
    await reportsStore.fetchReportsDataFiltered($q, filters);
    showTableContainer.value = true;
  } catch (error) {
    console.error('Error fetching reports:', error);
    // El error ya se maneja en el store con $q.notify
  }
};

// Funciones para descargar PDF y Excel
const downloadPDF = () => {
  console.log('scriptsLoaded:', scriptsLoaded.value);
  console.log('window.jspdf:', window.jspdf);
  if (!window.jspdf || !scriptsLoaded.value.jspdf || !scriptsLoaded.value.autotable) {
    $q.notify({
      type: 'warning',
      message: 'Espere un momento, las bibliotecas de PDF aún están cargando.',
    });
    return;
  }
  
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  
  // Verificar si autoTable está disponible
  console.log('doc.autoTable:', typeof doc.autoTable);
  if (typeof doc.autoTable !== 'function') {
    console.error('jspdf-autotable plugin is not loaded correctly');
    $q.notify({
      type: 'negative',
      message: 'Error: No se pudo cargar el plugin de tabla para PDF. Intente de nuevo.',
    });
    return;
  }

  const cols = columns.value;
  console.log('Columns for PDF:', JSON.stringify(cols, null, 2));
  const rows = tableData.value.map(row => {
    const rowData = {};
    cols.forEach(col => {
      if (typeof col.field === 'function') {
        rowData[col.name] = col.field(row) || '-';
      } else {
        console.warn(`Column ${col.name} has invalid field:`, col.field);
        rowData[col.name] = '-';
      }
    });
    return rowData;
  });
  console.log('Rows for PDF:', JSON.stringify(rows, null, 2));

  // Preparar datos para la sección inicial
const buildingNames = [...new Set(tableData.value.map(row => row.building_name).filter(name => name && name !== '-'))].join(', ') || 'No especificado';
  const buildingText = buildingNames;
  const contractNames = [...new Set(tableData.value.flatMap(row => row.filtered_contracts?.map(c => c.contract_name) || []).filter(name => name))].join(', ') || 'No especificado';
  const contractText = contractSearch.value || contractNames;
  const startDateText = formatDate(dateFrom.value) !== '-' ? formatDate(dateFrom.value) : 'No especificada';
  const endDateText = formatDate(dateTo.value) !== '-' ? formatDate(dateTo.value) : 'No especificada';
  const createdAtText = (formatDate(createdAtFrom.value) !== '-' || formatDate(createdAtTo.value) !== '-') 
    ? `Creado desde: ${formatDate(createdAtFrom.value)} - Creado hasta: ${formatDate(createdAtTo.value)}` 
    : 'No especificada';

  const accMap = new Map();
  tableData.value.flatMap(row => row.filtered_accommodations || []).forEach(acc => {
    const code = acc.accommodation_code || '-';
    const name = acc.accommodation_name || '-';
    if (code !== '-' && name !== '-') {
      const key = `${code}:${name}`;
      if (!accMap.has(key)) {
        accMap.set(key, { code, name });
      }
    }
  });
  const accommodations = Array.from(accMap.values());
  
  // Configurar fuente inicial
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  let yPosition = 10;

  // Añadir la imagen (logo)
try {
    doc.addImage('/icons/Logo_Original.png', 'PNG', 14, yPosition, 50, 28);
    yPosition += 35;
  } catch (error) {
    console.error('Error al cargar la imagen en el PDF:', error);
    $q.notify({
      type: 'warning',
      message: 'No se pudo cargar el logo en el PDF. Continuando sin imagen.',
    });
  }

  // Función auxiliar para escribir texto con estilo
  const writeText = (text, isBold = false) => {
    if (isBold) {
      doc.setFont('helvetica', 'bold');
    } else {
      doc.setFont('helvetica', 'normal');
    }
    doc.text(text, 14, yPosition);
    yPosition += 7;
  };

  // Escribir sección inicial con etiquetas en negrita
  writeText('Edificio:', true);
  writeText(buildingText);
  writeText('Contrato:', true);
  writeText(contractText);
  writeText('Fecha Inicial seleccionada:', true);
  writeText(startDateText);
  writeText('Fecha Final selecionada:', true);
  writeText(endDateText);

  writeText('Acomodaciones:', true);

  // Acomodaciones con código en negrita
  accommodations.forEach(acc => {
    doc.setFont('helvetica', 'bold');
    doc.text(`${acc.code}:`, 14, yPosition);
    const codeWidth = doc.getTextWidth(`${acc.code}: `);
    doc.setFont('helvetica', 'normal');
    doc.text(acc.name, 14 + codeWidth, yPosition);
    yPosition += 5;
  });
  yPosition += 5;

  // Título y tabla
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('Reporte de Datos', 14, yPosition);
  yPosition += 10;
  doc.setFont('helvetica', 'normal');
  doc.autoTable({
    startY: yPosition,
    head: [cols.map(col => col.label)],
    body: rows.map(row => cols.map(col => row[col.name] || '')),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [220,0,46], textColor: [255, 255, 255] },
    alternateRowStyles: { fillColor: [240, 240, 240] },
  });
  doc.save(`reporte_${new Date().toISOString().split('T')[0]}.pdf`);
  $q.notify({
    type: 'positive',
    message: 'Archivo PDF descargado exitosamente.',
  });
};

const downloadExcel = () => {
  if (!window.XLSX || !scriptsLoaded.value.xlsx) {
    $q.notify({
      type: 'warning',
      message: 'Espere un momento, las bibliotecas de Excel aún están cargando.',
    });
    return;
  }
  const cols = columns.value;
  const rows = tableData.value.map(row => {
    const rowData = {};
    cols.forEach(col => {
      rowData[col.label] = col.field(row);
    });
    return rowData;
  });
  const ws = XLSX.utils.json_to_sheet(rows, { header: cols.map(col => col.label) });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Reporte');
  XLSX.writeFile(wb, `reporte_${new Date().toISOString().split('T')[0]}.xlsx`);
  $q.notify({
    type: 'positive',
    message: 'Archivo Excel descargado exitosamente.',
  });
};

const downloadPDFAccommodations = () => {
  if (!window.jspdf || !scriptsLoaded.value.jspdf || !scriptsLoaded.value.autotable) {
    $q.notify({
      type: 'warning',
      message: 'Espere un momento, las bibliotecas de PDF aún están cargando.',
    });
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  if (typeof doc.autoTable !== 'function') {
    console.error('jspdf-autotable plugin is not loaded correctly');
    $q.notify({
      type: 'negative',
      message: 'Error: No se pudo cargar el plugin de tabla para PDF. Intente de nuevo.',
    });
    return;
  }

  // Preparar datos para el encabezado
  const agencyNames = [...new Set(tableData.value.flatMap(row => row.filtered_agencies?.map(a => a.agency_name) || []).filter(name => name))].join(', ') || 'No especificado';
  
  // Seleccionar el nombre del hotel con origen 'backnet', o el primero disponible si no hay backnet
  const buildingNames = tableData.value
    .filter(row => row.building_origin === 'backnet' && row.building_name && row.building_name !== '-')
    .map(row => row.building_name);
  const buildingName = buildingNames.length > 0 
    ? buildingNames[0] 
    : tableData.value.find(row => row.building_name && row.building_name !== '-')?.building_name || 'No especificado';
  
  const startDateText = formatDate(dateFrom.value) !== '-' ? formatDate(dateFrom.value) : 'No especificada';
  const endDateText = formatDate(dateTo.value) !== '-' ? formatDate(dateTo.value) : 'No especificada';
  
  // Obtener el action.name (usamos el primero disponible, ya que debería ser consistente con los filtros)
  const actionName = tableData.value.find(row => row.action?.name)?.action.name || 'No especificado';

  // Preparar datos para la tabla de acomodaciones
  const accRows = tableData.value.flatMap(row => {
    const dates = row.start_date && row.end_date ? [{
      start_date: row.start_date,
      end_date: row.end_date
    }] : [];
    return (row.filtered_accommodations || []).map(acc => ({
      code: acc.accommodation_code || '-',
      name: acc.accommodation_name || '-',
      action_name: row.action?.name || 'No especificado', // Añadir action.name por fila
      start_date: dates.length > 0 ? formatDate(dates[0].start_date) : '-',
      end_date: dates.length > 0 ? formatDate(dates[0].end_date) : '-'
    }));
  });

  // Ordenar accRows por el campo 'code' alfabéticamente
  accRows.sort((a, b) => {
    const codeA = a.code.toLowerCase();
    const codeB = b.code.toLowerCase();
    return codeA < codeB ? -1 : codeA > codeB ? 1 : 0;
  });

  // Configurar fuente y posición inicial
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  let yPosition = 10;

  // Añadir logo (si existe)
  try {
    doc.addImage('/icons/Logo_Original.png', 'PNG', 14, yPosition, 50, 28);
    yPosition += 35;
  } catch (error) {
    console.error('Error al cargar la imagen en el PDF:', error);
    $q.notify({
      type: 'warning',
      message: 'No se pudo cargar el logo en el PDF. Continuando sin imagen.',
    });
  }

  // Escribir encabezado
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('Resumen de StopSales', 14, yPosition);
  yPosition += 10;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Agencia/s: ${agencyNames}`, 14, yPosition);
  yPosition += 7;
  doc.text(`Fecha Inicial seleccionada: ${startDateText}`, 14, yPosition);
  yPosition += 7;
  doc.text(`Fecha Final seleccionada: ${endDateText}`, 14, yPosition);
  yPosition += 7;
  doc.text(`Hotel: ${buildingName}`, 14, yPosition);
  yPosition += 7;
  doc.text(`Tipo: ${actionName}`, 14, yPosition);
  yPosition += 10;

  // Configurar tabla
  const tableColumns = [
    { header: 'Acomodación code', dataKey: 'code' },
    { header: 'Acomodación nombre', dataKey: 'name' },
    { header: 'Tipo', dataKey: 'action_name' }, // Nueva columna para action.name
    { header: 'Fecha inicio', dataKey: 'start_date' },
    { header: 'Fecha fin', dataKey: 'end_date' }
  ];

  doc.autoTable({
    startY: yPosition,
    head: [tableColumns.map(col => col.header)],
    body: accRows.map(row => [row.code, row.name, row.action_name, row.start_date, row.end_date]),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [220, 0, 46], textColor: [255, 255, 255] },
    alternateRowStyles: { fillColor: [240, 240, 240] },
    columnStyles: {
      0: { cellWidth: 30 }, // Acomodación code
      1: { cellWidth: 60 }, // Acomodación nombre (reducido para dar espacio a Tipo)
      2: { cellWidth: 40 }, // Tipo (nueva columna)
      3: { cellWidth: 30 }, // Fecha inicio
      4: { cellWidth: 30 }  // Fecha fin
    }
  });

  doc.save(`stopsales_accommodations_${new Date().toISOString().split('T')[0]}.pdf`);
  $q.notify({
    type: 'positive',
    message: 'PDF de Acomodaciones descargado exitosamente.',
  });
};

const handleDownload = () => {
  if (!tableData.value.length) {
    $q.notify({
      type: 'warning',
      message: 'No hay datos para descargar.',
    });
    return;
  }
  console.log('Opening download dialog');
  showDownloadDialog.value = true;
};

const handleSendEmail = () => {
  $q.notify({
    type: 'info',
    message: 'Funcionalidad de enviar email en desarrollo...',
  });
};

// Columnas dinámicas basadas en checkboxes
const columns = computed(() => {
  const cols = [];
  if (showBatch.value) {
    cols.push({ name: 'batch_id', label: 'Batch ID', field: row => row.id || '-', align: 'left', sortable: true });
  }
  if (showBuilding.value) {
    cols.push({ name: 'building_name', label: 'Building Name', field: row => row.building_name || '-', align: 'left', sortable: true });
  }
  if (showOrigin.value) {
    cols.push({ name: 'building_origin', label: 'Origin', field: row => row.building_origin || '-', align: 'left', sortable: true });
  }
  if (showAction.value) {
    cols.push({ name: 'action_name', label: 'Action Name', field: row => row.action?.name || '-', align: 'left', sortable: true });
  }
  if (showAccoCode.value) {
    cols.push({
      name: 'acco_code',
      label: 'AccoCode',
      field: row => row.filtered_accommodations?.map(acc => acc.accommodation_code).join(', ') || '-',
      align: 'left',
      sortable: true
    });
  }
  if (showAccommodationName.value) {
    cols.push({
      name: 'accommodation_name',
      label: 'Accommodation Name',
      field: row => row.filtered_accommodations?.map(acc => acc.accommodation_name || '-').join(', ') || '-',
      align: 'left',
      sortable: true
    });
  }
  if (showContract.value) {
    cols.push({
      name: 'contract_name',
      label: 'Contract',
      field: row => row.filtered_contracts?.map(contract => contract.contract_name).join(', ') || '-',
      align: 'left',
      sortable: true
    });
  }
  if (showFee.value) {
    cols.push({
      name: 'fee_name',
      label: 'Fee',
      field: row => row.filtered_agencies?.map(agency => agency.fee_name).join(', ') || '-',
      align: 'left',
      sortable: true
    });
  }
  if (showAgency.value) {
    cols.push({
      name: 'agency_name',
      label: 'Agency',
      field: row => row.filtered_agencies?.map(agency => agency.agency_name).join(', ') || '-',
      align: 'left',
      sortable: true
    });
  }
  if (showRegime.value) {
    cols.push({
      name: 'code_regime',
      label: 'Regime',
      field: row => row.filtered_regimes?.map(regime => regime.code_regime).join(', ') || '-',
      align: 'left',
      sortable: true
    });
  }
  if (showAllocation.value) {
    cols.push({
      name: 'allocation_value',
      label: 'Ocupacion',
      field: row => {
        if (!row.filtered_allocations || row.filtered_allocations.length === 0) return '-';
        return row.filtered_allocations
          .map(allocation => {
            const value = allocation.allocation_value;
            if (/^[1-9]_0$/.test(value)) return value.split('_')[0];
            if (value === '1') return 'Tercer ocupante';
            if (value === '2') return 'Tercer adulto';
            if (value === '3') return 'Tercer chd';
            return value;
          })
          .join(', ') || '-';
      },
      align: 'left',
      sortable: true
    });
  }
  if (showDates.value) {
    cols.push({ name: 'start_date', label: 'Start Date', field: row => formatDate(row.start_date), align: 'left', sortable: true });
    cols.push({ name: 'end_date', label: 'End Date', field: row => formatDate(row.end_date), align: 'left', sortable: true });
  }
  if (showCreatedAt.value) {
    cols.push({
      name: 'created_at',
      label: 'Created At',
      field: row => formatDate(row.created_at) || '-',
      align: 'left',
      sortable: true
    });
  }
  return cols;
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
          Oficina: <span class="red-text">{{ storeGlobal.globalUser.user_office }}</span>
        </div>
      </div>
      <div class="title-center">
        <q-btn
          icon="search"
          label="Crea tu tabla"
          flat
          dense
          @click="toggleSearchBar"
          class="q-mr-sm"
        >
          <q-tooltip>Mostrar/Ocultar filtros</q-tooltip>
        </q-btn>
        <q-btn
          icon="download"
          label="Descargar"
          color="primary"
          no-caps
          dense
          @click="handleDownload"
          class="q-mr-sm"
        >
          <q-tooltip>Descargar informe</q-tooltip>
        </q-btn>
        <q-btn
          icon="email"
          label="Enviar email"
          color="secondary"
          no-caps
          dense
          @click="handleSendEmail"
        >
          <q-tooltip>Enviar informe por email</q-tooltip>
        </q-btn>
      </div>
    </div>

<q-dialog v-model="showDownloadDialog">
  <q-card>
    <q-card-section>
      <div class="text-h6">Seleccionar formato de descarga</div>
    </q-card-section>
    <q-card-section>
      ¿En qué formato desea descargar el informe?
    </q-card-section>
    <q-card-actions align="right">
      <q-btn
        label="PDF"
        color="primary"
        @click="downloadPDF(); showDownloadDialog = false"
      />
      <q-btn
        label="PDF Acomod"
        color="orange"
        @click="downloadPDFAccommodations(); showDownloadDialog = false"
      />
      <q-btn
        label="Excel"
        color="positive"
        @click="downloadExcel(); showDownloadDialog = false"
      />
      <q-btn
        label="Cancelar"
        color="negative"
        v-close-popup
      />
    </q-card-actions>
  </q-card>
</q-dialog>

    <div class="search-wrapper" :class="{ 'show': showSearchBar }">
      <div class="q-pa-md q-mb-md bg-grey-2 search-container">
        <div class="search-input">
          <div class="filter-item">
            <q-checkbox v-model="showBatch" dense />
            <q-input
              v-model="batchSearch"
              label="Batch ID"
              dense
              outlined
              class="q-mr-sm"
              style="width: 100px;"
              type="number"
            >
              <q-tooltip>Buscar por ID de batch</q-tooltip>
            </q-input>
          </div>
          <div class="filter-item">
            <q-checkbox v-model="showBuilding" dense />
            <q-input
              v-model="buildingSearch"
              label="Nombre o ID edificio"
              dense
              outlined
              class="q-mr-sm"
              style="width: 200px;"
            >
              <q-tooltip>Buscar por nombre o ID del edificio</q-tooltip>
            </q-input>
          </div>
          <div class="filter-item">
            <q-checkbox v-model="showOrigin" dense />
            <q-select
              v-model="buildingOrigin"
              :options="buildingOriginOptions"
              label="Origen"
              dense
              outlined
              multiple
              chips
              clearable
              class="q-mr-sm"
              style="width: 150px;"
            >
              <q-tooltip>Seleccionar orígenes (as400, backnet)</q-tooltip>
            </q-select>
          </div>
          <div class="filter-item">
            <q-checkbox v-model="showAction" dense />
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
          </div>
          <div class="filter-item">
            <q-checkbox v-model="showAccoCode" dense />
            <q-input
              v-model="accoCodeSearch"
              label="AccoCode"
              dense
              outlined
              class="q-mr-sm"
              style="width: 100px;"
            >
              <q-tooltip>Buscar por códigos de accommodation (ej. DE, DL o DE,DL)</q-tooltip>
            </q-input>
          </div>
          <div class="filter-item">
            <q-checkbox v-model="showAccommodationName" dense />
            <q-input
              v-model="accommodationNameSearch"
              label="Nombre Acomodación"
              dense
              outlined
              class="q-mr-sm"
              style="width: 150px;"
            >
              <q-tooltip>Buscar por nombres de accommodation (ej. double, single o double,single)</q-tooltip>
            </q-input>
          </div>
          <div class="filter-item">
            <q-checkbox v-model="showContract" dense />
            <q-input
              v-model="contractSearch"
              label="Contrato Coste"
              dense
              outlined
              class="q-mr-sm"
              style="width: 150px;"
            >
              <q-tooltip>Buscar por nombres o IDs de contract (ej. contrato1, contrato2 o contrato1,contrato2)</q-tooltip>
            </q-input>
          </div>
          <div class="filter-item">
            <q-checkbox v-model="showFee" dense />
            <q-input
              v-model="feeSearch"
              label="Contrato Venta"
              dense
              outlined
              class="q-mr-sm"
              style="width: 150px;"
            >
              <q-tooltip>Buscar por nombres o IDs de fee (ej. contrato1, contrato2 o contrato1,contrato2)</q-tooltip>
            </q-input>
          </div>
          <div class="filter-item">
            <q-checkbox v-model="showAgency" dense />
            <q-input
              v-model="agencySearch"
              label="Nombre Agencia"
              dense
              outlined
              class="q-mr-sm"
              style="width: 150px;"
            >
              <q-tooltip>Buscar por nombres o IDs de agency, mostrando solo las agencias coincidentes (ej. binoli, ltour o binoli,ltour)</q-tooltip>
            </q-input>
          </div>
          <div class="filter-item">
            <q-checkbox v-model="showRegime" dense />
            <q-input
              v-model="regimeSearch"
              label="RegimenCode"
              dense
              outlined
              class="q-mr-sm"
              style="width: 100px;"
            >
              <q-tooltip>Buscar por código de regime</q-tooltip>
            </q-input>
          </div>
          <div class="filter-item">
            <q-checkbox v-model="showAllocation" dense />
            <q-input
              v-model="allocationSearch"
              label="Ocupacion"
              dense
              outlined
              class="q-mr-sm"
              style="width: 100px;"
            >
              <q-tooltip>Buscar por valor de allocation</q-tooltip>
            </q-input>
          </div>
          <div class="filter-item">
            <q-checkbox v-model="showDates" dense />
            <q-input
              v-model="dateFrom"
              label="Fecha desde Cierre"
              dense
              outlined
              class="q-mr-sm date-input"
              style="width: 150px;"
              type="date"
            >
              <q-tooltip>Fecha del Cierre</q-tooltip>
            </q-input>
          </div>
          <div class="filter-item">
            <q-checkbox v-model="showDates" dense />
            <q-input
              v-model="dateTo"
              label="Fecha hasta Cierre"
              dense
              outlined
              class="q-mr-sm date-input"
              style="width: 150px;"
              type="date"
            >
              <q-tooltip>Fecha del Cierre</q-tooltip>
            </q-input>
          </div>
          <div class="filter-item">
            <q-checkbox v-model="showCreatedAt" dense />
            <q-input
              v-model="createdAtFrom"
              label="Creado desde"
              dense
              outlined
              class="q-mr-sm date-input"
              style="width: 150px;"
              type="date"
            >
              <q-tooltip>Fecha de creación desde</q-tooltip>
            </q-input>
          </div>
          <div class="filter-item">
            <q-checkbox v-model="showCreatedAt" dense />
            <q-input
              v-model="createdAtTo"
              label="Creado hasta"
              dense
              outlined
              class="q-mr-sm date-input"
              style="width: 150px;"
              type="date"
            >
              <q-tooltip>Fecha de creación hasta</q-tooltip>
            </q-input>
          </div>
          <q-btn
            icon="search"
            label="Generar tabla"
            color="info"
            dense
            no-caps
            @click="handleGenerateTable"
            class="q-mr-sm"
          >
            <q-tooltip>Generar tabla con los filtros seleccionados</q-tooltip>
          </q-btn>
          <q-btn
            icon="search_off"
            label="Limpiar"
            color="negative"
            dense
            no-caps
            @click="handleClearSearch"
          >
            <q-tooltip>Limpiar filtros</q-tooltip>
          </q-btn>
        </div>
      </div>
    </div>

    <div class="table-container" v-if="showTableContainer">
      <q-card flat bordered>
        <q-card-section>
          <q-table
            :rows="tableData"
            :columns="columns"
            row-key="uniqueKey"
            :loading="reportsStore.loading"
            flat
            bordered
            dense
            :pagination="{ rowsPerPage: 20, sortBy: 'batch_id', descending: true }"
          >
            <template v-slot:loading>
              <q-inner-loading showing>
                <q-spinner size="50px" color="primary" />
              </q-inner-loading>
            </template>
          </q-table>
        </q-card-section>
      </q-card>
    </div>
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
  display: flex;
  align-items: center;
  gap: 8px;
}

.search-wrapper {
  max-height: 0;
  overflow: hidden;
  transition: max-height 0.3s ease-in-out, opacity 0.3s ease-in-out;
  opacity: 0;
}

.search-wrapper.show {
  max-height: 300px;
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

.filter-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.table-container {
  padding: 16px;
}
</style>