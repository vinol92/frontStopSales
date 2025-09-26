import { defineStore } from "pinia";
import { useAgencyStore } from "src/stores/agency-store";
import useGlobalStore from "src/stores/global-store";
import useBuildingsStore from "src/stores/buildings-store";
import usePeriodsStore from "src/stores/periods-store";
import useActionsStore from "src/stores/actions-store";
import { useAccosStore } from "src/stores/accos-store";
import useGroupsStore from "src/stores/groups-store";
import { Notify } from "quasar";
import BuildingService from "src/services/BuildingService";
import AccoService from "src/services/AccoService";
import EmailService from "src/services/EmailService";
import { useFeesStore } from "src/stores/fees-store"; 


export const useEmailsStore = defineStore("emails", {
  state: () => ({
    emails: [],
    infoBody: "",
    agencyBCC: "",
    aditionalInfoBody: "",
    originalInfoExtra: "",
    isAttachOrderChecked: false,
    buildingCodesCache: new Map(),
    accommodationCodesCache: new Map(),
    emailsPrepared: false,
    comment: "",
    buildingEmail: null,
    isGeneralChecked: false,
    isAdicionalChecked: false,
    isConfirmHotelChecked: false,
    isLoading: false,
  }),

  actions: {
    getSubjectByAction(actionId, hotelNameWithOrigin = "", batchId = null) {
      const cleanHotelName = hotelNameWithOrigin.replace(/\([^)]+\)$/, '').trim();
      const subjects = {
        1: `Cierre de ventas / Stop sales - ${cleanHotelName}`,
        2: `Apertura de ventas / Open sales - ${cleanHotelName}`,
        3: `Cierre de régimen / Meal board closure - ${cleanHotelName}`,
        4: `Cierre de régimen / Meal board closure - ${cleanHotelName}`,
        5: `Cierre de régimen / Meal board closure - ${cleanHotelName}`,
        6: `Cierre de régimen / Meal board closure - ${cleanHotelName}`,
        7: `Cierre de régimen / Meal board closure - ${cleanHotelName}`,
        8: `Apertura de régimen / Meal board opening - ${cleanHotelName}`,
        9: `Apertura de régimen / Meal board opening - ${cleanHotelName}`,
        10: `Apertura de régimen / Meal board opening - ${cleanHotelName}`,
        11: `Apertura de régimen / Meal board opening - ${cleanHotelName}`,
        12: `Apertura de régimen / Meal board opening - ${cleanHotelName}`,
        13: `Cierre de ventas / Stop sales - ${cleanHotelName}`,
        14: `Cierre de ventas / Stop sales - ${cleanHotelName}`,
        15: `Cierre por ocupación / Stop sales due to occupancy - ${cleanHotelName}`,
        16: `Apertura por ocupación / Open Sales due to occupancy - ${cleanHotelName}`,

      };
      const baseSubject = subjects[actionId] || "Notificación de proceso";
      return batchId ? `${baseSubject} Lote: ${batchId}` : baseSubject;
    },

    setCheckboxStates({ general, adicional, confirmHotel }) {
      this.isGeneralChecked = !!general;
      this.isAdicionalChecked = !!adicional;
      this.isConfirmHotelChecked = !!confirmHotel;
    },

    parseBuildingList(buildingList) {
      if (!buildingList) return [];
      return buildingList
        .split(",")
        .map((entry) => {
          const match = entry.trim().match(/^(\d+)\s*\(([a-zA-Z0-9]+)\)$/);
          return match ? { idBuilding: match[1], origin: match[2] } : null;
        })
        .filter((entry) => entry);
    },

    async fetchBuildingCodes(agencyId, idBuilding, origin) {
      const cacheKey = `${agencyId}-${origin}-${idBuilding}`;
      if (this.buildingCodesCache.has(cacheKey)) {
        return this.buildingCodesCache.get(cacheKey);
      }

      if (origin.toLowerCase() === "backnet") {
        this.buildingCodesCache.set(cacheKey, []);
        return [];
      }

      try {
        const response = await BuildingService.getBuildingCodes(
          origin,
          idBuilding,
          agencyId
        );
        const codes = Array.isArray(response.data) ? response.data : [];
        this.buildingCodesCache.set(cacheKey, codes);
        return codes;
      } catch (error) {
        console.error("Error al obtener códigos de edificio:", error);
        this.buildingCodesCache.set(cacheKey, []);
        return [];
      }
    },

    async fetchAccommodationCodes(agencyId, idBuilding, origin, codeAcoList) {
      const cacheKey = `${agencyId}-${origin}-${idBuilding}-${codeAcoList.join(";")}`;
      if (this.accommodationCodesCache.has(cacheKey)) {
        return this.accommodationCodesCache.get(cacheKey);
      }

      if (origin.toLowerCase() === "backnet") {
        this.accommodationCodesCache.set(cacheKey, []);
        return [];
      }

      try {
        const response = await AccoService.getAccommodationCodes(
          origin,
          idBuilding,
          agencyId,
          codeAcoList
        );
        const codes = Array.isArray(response.data) ? response.data : [];
        this.accommodationCodesCache.set(cacheKey, codes);
        return codes;
      } catch (error) {
        console.error("Error al obtener códigos de acomodaciones:", error);
        this.accommodationCodesCache.set(cacheKey, []);
        return [];
      }
    },

    translateActionToEnglish(actionLabel) {
      const translations = {
        Cierre: "Stop sales",
        Apertura: "Open sales",
       "Cierre Solo alojamiento" : "Stop sales Room Only",
       "Cierre Alojamiento y desayuno" : "Stop sales Bed and Breakfast",
       "Cierre Media pensión" : "Stop sales Half Board",
       "Cierre Pensión completa" : "Stop sales Full Board",
       "Cierre Todo incluido" : "Stop sales All Inclusive",
       "Apertura Solo alojamiento" : "Open sales Room Only",
       "Apertura Alojamiento y desayuno" : "Open sales Bed and Breakfast",
       "Apertura Media pensión" : "Open sales Half Board",
       "Apertura Pensión completa" : " Open sales Full Board",
       "Apertura Todo incluido" : "Open sales All Inclusive",
        "Cierre por ocupación" : " Stop sales due to occupancy",
        "Apertura por ocupación" : "Open Sales due to occupancy",
        Release: "Release change",
        "Estancia mínima": "Minimum stay change",
        "Cierre régimen": "Meal board closure",
      };
      return translations[actionLabel] || actionLabel || "Not specified";
    },

     async generateTemplate(
      agencyName = "Nombre de la agencia",
      agency = null,
      isPreview = false,
      agencyBuildingId = null,
      customHotelName = null,
      isAdditional = false
    ) {
      const buildingStore = useBuildingsStore();
      const periodsStore = usePeriodsStore();
      const actionsStore = useActionsStore();
      const accosStore = useAccosStore();
      const globalStore = useGlobalStore();
      const groupsStore = useGroupsStore();
    
      let selectedBuildingId =
        agencyBuildingId || buildingStore.selectedBuilding?.id;
      if (!selectedBuildingId && accosStore.selectedAccos.length > 0) {
        selectedBuildingId = accosStore.selectedAccos[0].id_building;
      }
    
      let hotelName =
        customHotelName || buildingStore.selectedBuilding?.name || "Room";
      let buildingOrigin = "as400";
      let buildingId = selectedBuildingId || "unknown";
    
      if (!customHotelName && selectedBuildingId) {
        const building = buildingStore.buildings.find(
          (b) => Number(b.id_building) === Number(selectedBuildingId)
        );
        if (building) {
          hotelName = building.name;
          buildingOrigin = building.origin || "as400";
          buildingId = building.id_building;
        } else if (accosStore.selectedAccos.length > 0) {
          const acco = accosStore.selectedAccos.find(
            (acco) => Number(acco.id_building) === Number(selectedBuildingId)
          );
          if (acco) {
            const group = groupsStore.groups.find(
              (g) =>
                Number(g.id_building) === Number(selectedBuildingId) &&
                g.origin.toLowerCase() === acco.origin.toLowerCase()
            );
            if (group) {
              const groupBuilding = buildingStore.buildings.find(
                (b) =>
                  Number(b.id_building) === Number(group.id_building) &&
                  b.origin.toLowerCase() === group.origin.toLowerCase()
              );
              hotelName = groupBuilding ? groupBuilding.name : hotelName;
              buildingOrigin = group.origin || acco.origin || "as400";
              buildingId =
                group.id_building || group.id_edificio || selectedBuildingId;
            }
          }
        }
      }
    
      let buildingCodesString = "";
      let relevantBuildingEntries = [];
      let isBacknetBuilding = false;
    
      if (agency?.agency_id && agency.building_list && selectedBuildingId) {
        const buildingEntries = this.parseBuildingList(agency.building_list);
        isBacknetBuilding = buildingEntries.some(
          (entry) =>
            entry.idBuilding === String(selectedBuildingId) &&
            entry.origin.toLowerCase() === "backnet"
        );
        relevantBuildingEntries = buildingEntries.filter(
          (entry) =>
            entry.idBuilding === String(selectedBuildingId) &&
            entry.origin.toLowerCase() !== "backnet"
        );
    
        if (relevantBuildingEntries.length === 0 && !isBacknetBuilding) {
          console.warn(
            `No se encontró el selectedBuildingId ${selectedBuildingId} en building_list para agency ${agency.agency_id} con origin as400`
          );
        } else if (!isBacknetBuilding) {
          const buildingCodes = (
            await Promise.all(
              relevantBuildingEntries.map((building) =>
                this.fetchBuildingCodes(
                  agency.agency_id,
                  building.idBuilding,
                  building.origin
                ).then((codes) =>
                  codes.map((code) => ({
                    building_code: code.building_code || code.edito,
                    priority: code.priority || code.pri,
                  }))
                )
              )
            )
          ).flat();
    
          if (buildingCodes.length > 0) {
            buildingCodesString = `[${[
              ...new Set(
                buildingCodes.map(
                  (code) =>
                    `${code.building_code}${code.priority === "P" ? "*" : ""}`
                )
              ),
            ].join(" | ")}]`;
          } else {
            console.warn(
              "No se encontraron building codes para los edificios relevantes"
            );
          }
        }
      } else if (!isPreview) {
        console.warn(
          "Falta agency, agency.agency_id, building_list o selectedBuildingId",
          {
            agency,
            selectedBuildingId,
          }
        );
      }
    
      const allAccos = accosStore.accos.flatMap((group) => group.accos);
      const selectedAccos = accosStore.selectedAccos;
      const selectedAccoNames = new Set(
        selectedAccos.map((acco) =>
          acco.origin.toLowerCase() === "backnet" ? acco.description : acco.name
        )
      );
      const allAccoNames = new Set(
        allAccos.map((acco) =>
          acco.origin.toLowerCase() === "backnet" ? acco.description : acco.name
        )
      );
      const allSelected =
        allAccos.length > 0 &&
        selectedAccoNames.size === allAccoNames.size &&
        [...selectedAccoNames].every((name) => allAccoNames.has(name));
    
      const occupantTranslations = {
        'Tercer ocupante': 'Third occupant',
        'Tercer adulto': 'Third adult',
        'Tercer chd': 'Third child',
      };
    
      let accommodationsHtml = "";
      let occupantHeader = "";
    
      if (allSelected && !isPreview) {
        accommodationsHtml = "<strong>All rooms</strong>";
        if ((actionsStore.selectedActions?.value === 15 || actionsStore.selectedActions?.value === 16) && accosStore.applyToAllByOrigin) {
          const as400Acco = selectedAccos.find(acco => acco.origin.toLowerCase() === "as400");
          if (as400Acco) {
            const allocation = accosStore.batchAllocations.find(
              alloc => alloc.accommodationId === (as400Acco.id || as400Acco.code) && alloc.origin === "as400"
            );
            const occupant = allocation?.allocationValue || "Not specified";
            occupantHeader = occupantTranslations[occupant] ? `<p class="email-section"><strong>for ${occupantTranslations[occupant]}</strong> on the following <strong>accommodations</strong>:</p>` : "";
          }
        }
      } else if (selectedAccos.length > 0) {
        let filteredAccos = selectedAccos;
        let accoCodesMap = new Map();
    
        const uniqueAccos = [];
        const seenAccoNames = new Set();
        filteredAccos.forEach((acco) => {
          const accoName = acco.origin.toLowerCase() === "backnet" ? acco.description : acco.name;
          if (!seenAccoNames.has(accoName)) {
            seenAccoNames.add(accoName);
            uniqueAccos.push(acco);
          }
        });
    
        filteredAccos = isPreview
          ? uniqueAccos
          : uniqueAccos.filter(
              (acco) => acco.id_building === String(selectedBuildingId)
            );
    
        if (filteredAccos.length > 0) {
          const codeAcoList = filteredAccos
            .map((acco) => acco.code)
            .filter(
              (code) =>
                code &&
                code !== null &&
                typeof code === "string" &&
                code.trim() !== ""
            );
    
          const backnetAccos = filteredAccos.filter(acco => acco.origin.toLowerCase() === "backnet");
          const as400Accos = filteredAccos.filter(acco => acco.origin.toLowerCase() === "as400");
    
          let backnetHtml = "";
          let as400Html = "";
    
          if (backnetAccos.length > 0) {
            backnetHtml = `<p class="email-section"><strong>Backnet</strong>:</p><ul><li>${backnetAccos
              .map(acco => acco.description)
              .join("</li><li>")}</li></ul>`;
          }
    
          if (as400Accos.length > 0 && (actionsStore.selectedActions?.value === 15 || actionsStore.selectedActions?.value === 16)) {
            if (accosStore.applyToAllByOrigin) {
              const firstAs400Acco = as400Accos[0];
              const allocation = accosStore.batchAllocations.find(
                alloc => alloc.accommodationId === (firstAs400Acco.id || firstAs400Acco.code) && alloc.origin === "as400"
              );
              const occupant = allocation?.allocationValue || "Not specified";
              occupantHeader = occupantTranslations[occupant] ? `<p class="email-section"><strong>for ${occupantTranslations[occupant]}</strong> on the following <strong>accommodations</strong>:</p>` : "";
              as400Html = `<p class="email-section"><strong>AS400</strong>:</p><ul><li>${as400Accos
                .map(acco => acco.name)
                .join("</li><li>")}</li></ul>`;
            } else {
              as400Html = `<p class="email-section"><strong>AS400</strong>:</p><ul><li>${as400Accos
                .map(acco => {
                  const allocation = accosStore.batchAllocations.find(
                    alloc => alloc.accommodationId === (acco.id || acco.code) && alloc.origin === "as400"
                  );
                  const occupant = allocation?.allocationValue || "Not specified";
                  return `${acco.name}${occupantTranslations[occupant] ? ` - ${occupantTranslations[occupant]}` : ""}`;
                })
                .join("</li><li>")}</li></ul>`;
            }
          } else if (as400Accos.length > 0) {
            as400Html = `<p class="email-section"><strong>AS400</strong>:</p><ul><li>${as400Accos
              .map(acco => acco.name)
              .join("</li><li>")}</li></ul>`;
          }
    
          if (!isBacknetBuilding && !isPreview && !isAdditional && codeAcoList.length > 0) {
            const uniqueOrigins = [...new Set(filteredAccos.map(acco => acco.origin.toLowerCase()))];
            const accoCodesPromises = uniqueOrigins.map((origin) =>
              this.fetchAccommodationCodes(
                agency?.agency_id || "unknown",
                selectedBuildingId,
                origin,
                codeAcoList
              ).then((codes) =>
                codes.map((code) => ({
                  code_agency: code.code_agency,
                  pr: code.pr,
                  code: code.code,
                  origin: origin,
                }))
              )
            );
            const accoCodes = (await Promise.all(accoCodesPromises)).flat();
    
            accoCodes.forEach((code) => {
              const acco = filteredAccos.find(
                (acco) =>
                  acco.code &&
                  (acco.code === code.code || acco.code === code.code_agency) &&
                  acco.origin.toLowerCase() === code.origin
              );
              const accoName = acco
                ? acco.origin.toLowerCase() === "backnet"
                  ? acco.description
                  : acco.name
                : code.code_agency;
              if (!accoCodesMap.has(accoName)) {
                accoCodesMap.set(accoName, []);
              }
              accoCodesMap.get(accoName).push(code);
            });

            // Cambio clave: Filtrar solo accos con códigos válidos devueltos por la API
            const validBacknetAccos = backnetAccos.filter(acco => accoCodesMap.has(acco.description) && accoCodesMap.get(acco.description).length > 0);
            const validAs400Accos = as400Accos.filter(acco => accoCodesMap.has(acco.name) && accoCodesMap.get(acco.name).length > 0);

            if (validBacknetAccos.length > 0) {
              backnetHtml = `<p class="email-section"><strong>Backnet</strong>:</p><ul><li>${validBacknetAccos
                .map(acco => {
                  const codes = accoCodesMap.get(acco.description) || [];
                  const codesString =
                    codes.length > 0
                      ? `[${[...new Set(codes.map(c => `${c.code_agency}${c.pr === "P" ? "*" : ""}`))].join(" | ")}]`
                      : "";
                  return `${acco.description}${codesString}`;
                })
                .join("</li><li>")}</li></ul>`;
            } else {
              backnetHtml = ""; // No mostrar si no hay válidas
            }
    
            if (validAs400Accos.length > 0) {
              if (actionsStore.selectedActions?.value === 15 || actionsStore.selectedActions?.value === 16) {
                if (accosStore.applyToAllByOrigin) {
                  const firstAs400Acco = validAs400Accos[0];
                  const allocation = accosStore.batchAllocations.find(
                    alloc => alloc.accommodationId === (firstAs400Acco.id || firstAs400Acco.code) && alloc.origin === "as400"
                  );
                  const occupant = allocation?.allocationValue || "Not specified";
                  occupantHeader = occupantTranslations[occupant] ? `<p class="email-section"><strong>for ${occupantTranslations[occupant]}</strong> on the following <strong>accommodations</strong>:</p>` : "";
                  as400Html = `<p class="email-section"><strong>AS400</strong>:</p><ul><li>${validAs400Accos
                    .map(acco => {
                      const codes = accoCodesMap.get(acco.name) || [];
                      const codesString =
                        codes.length > 0
                          ? `[${[...new Set(codes.map(c => `${c.code_agency}${c.pr === "P" ? "*" : ""}`))].join(" | ")}]`
                          : "";
                      return `${acco.name}${codesString}`;
                    })
                    .join("</li><li>")}</li></ul>`;
                } else {
                  as400Html = `<p class="email-section"><strong>AS400</strong>:</p><ul><li>${validAs400Accos
                    .map(acco => {
                      const allocation = accosStore.batchAllocations.find(
                        alloc => alloc.accommodationId === (acco.id || acco.code) && alloc.origin === "as400"
                      );
                      const occupant = allocation?.allocationValue || "Not specified";
                      const codes = accoCodesMap.get(acco.name) || [];
                      const codesString =
                        codes.length > 0
                          ? `[${[...new Set(codes.map(c => `${c.code_agency}${c.pr === "P" ? "*" : ""}`))].join(" | ")}]`
                          : "";
                      return `${acco.name}${occupantTranslations[occupant] ? ` - ${occupantTranslations[occupant]}` : ""}${codesString}`;
                    })
                    .join("</li><li>")}</li></ul>`;
                }
              } else {
                as400Html = `<p class="email-section"><strong>AS400</strong>:</p><ul><li>${validAs400Accos
                  .map(acco => {
                    const codes = accoCodesMap.get(acco.name) || [];
                    const codesString =
                      codes.length > 0
                        ? `[${[...new Set(codes.map(c => `${c.code_agency}${c.pr === "P" ? "*" : ""}`))].join(" | ")}]`
                        : "";
                    return `${acco.name}${codesString}`;
                  })
                  .join("</li><li>")}</li></ul>`;
              }
            } else {
              as400Html = ""; // No mostrar si no hay válidas
            }
          }
          accommodationsHtml = [backnetHtml, as400Html].filter(html => html).join("");
          if (!accommodationsHtml) {
            accommodationsHtml = "No especificadas"; // Si no hay válidas, mantener flujo actual
          }
        } else {
          accommodationsHtml = "No especificadas";
          console.warn("No se encontraron acomodaciones compatibles", {
            isBacknetBuilding,
            selectedBuildingId,
            selectedAccos,
          });
        }
      } else {
        accommodationsHtml = "No especificadas";
        console.warn("No hay selectedAccos");
      }
    
      const periodsTable = `<table class="preventa" style="border-collapse: collapse;"><tr><th style="border: 1px solid black; padding: 5px; background-color: #ccc;">Start</th><th style="border: 1px solid black; padding: 5px; background-color: #ccc;">End</th><th style="border: 1px solid black; padding: 5px; background-color: #ccc;"></th></tr>${periodsStore.selectedPeriods
        .map((period) => {
          const note =
            period.dates.from === period.dates.to || !period.dates.to
              ? "(One night)"
              : "(Both included)";
          return `<tr><td style="border: 1px solid black; text-align: center; padding: 3px;">${
            period.dates.from
          }</td><td style="border: 1px solid black; text-align: center; padding: 3px;">${
            period.dates.to || ""
          }</td><td style="border: 1px solid black; text-align: center; padding: 3px;">${note}</td></tr>`;
        })
        .join("")}</table>`;
    
      let messageContent = `
        <p class="email-section"><strong>Tour Operator</strong>: ${
          isAdditional ? "Remitente Adicional" : agencyName
        }</p>
        <p class="email-section"><strong>Building</strong>: ${hotelName}${
        buildingCodesString ? " " + buildingCodesString : ""
      }</p>
        <p class="email-section"><strong>Periods</strong>:</p>
        <p class="email-section">${periodsTable}</p>
        ${occupantHeader || '<p class="email-section">for the following <strong>accommodations</strong>:</p>'}
        <p class="email-section">${isPreview ? accommodationsHtml : accommodationsHtml}</p>
        <p class="email-section">Thank you for your cooperation.</p>
      `;
    
      let html = `
        <!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//ES" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
        <html>
          <head>
            <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
            <title>${this.getSubjectByAction(1,`${hotelName}`)}</title>
            <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
          </head>
          <style>
            .form{border: 1px solid black; border-radius: 5px; margin: 2px auto; width: 600px; padding: 5px; box-shadow: 5px 5px 5px #ddd}
            table{border-collapse:collapse}        
            table td{padding: 3px;}
            .preventa td{border:1px solid black; text-align: center;}
            .preventa th{background-color: #ccc;border:1px solid black; padding: 5px;}
            .email-section {margin-bottom: 15px;}
          </style>
          <body>
            <table align="center" border="0" cellpadding="0" cellspacing="0" width="600" style="border-collapse: collapse;">
              <tr>
                <td align="center" bgcolor="#DC002E" style="padding: 20px 0 20px 0;">
                  <img src="https://sidetours-logos.s3.eu-west-1.amazonaws.com/logomail_stopsales.png" alt="Sidetours incoming services" width="300" height="135" style="display: block;" />
                </td>
              </tr>
              <tr>
                <td bgcolor="#f2f2f2" style="padding: 10px 30px 10px 30px;">
                  <table border="0" cellpadding="0" cellspacing="0" width="100%">
                    <tr>
                      <td style="color: #153643;">
                       <p style="text-align: left;">Please take note of the following <strong style="color: red;">${
                         this.translateActionToEnglish(
                           actionsStore.selectedActions?.label
                         ) || "Not specified"
                       }</strong> as follows:</p>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding: 10px 0 10px 0; color: #153643; line-height: 20px;">
                        <strong>Comment</strong>: ${this.comment || ""}<br><br>
                        ${messageContent}
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
              <tr>
                <td bgcolor="#383731" style="padding: 20px 20px 20px 20px;">
                  <table border="0" cellpadding="0" cellspacing="0" width="100%">
                    <tr>
                      <td style="color: #ffffff;">
                        <p>Stop Sales (${
                          globalStore.globalUser?.user_office || "Oficina"
                        })</p>
                        <p>Sidetours Incoming Services<br><a style="color: #ffffff;" href="https://www.sidetours.com">www.sidetours.com</a></p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </body>
        </html>
      `;
    
      if (isPreview) {
        this.infoBody = html;
      }
      return html;
    },

    async generateGeneralTemplate() {
      await this.generateTemplate("Nombre de la agencia", null, true);
    },

    async generateAditionalTemplate() {
      this.aditionalInfoBody = await this.generateTemplate(
        "Remitente Adicional",
        null,
        false,
        null,
        null,
        true
      );
    },

async prepareEmailsForGeneral() {
  this.isLoading = true;
  try {
    const agencyStore = useAgencyStore();
    const buildingStore = useBuildingsStore();
    const accosStore = useAccosStore();
    const globalStore = useGlobalStore();
    const feesStore = useFeesStore();

    if (!globalStore.globalUser?.email) {
      Notify.create({
        type: "negative",
        message: "No se encontró el email del usuario activo",
      });
      return;
    }

    let defaultBuildingId = buildingStore.selectedBuilding?.id;
    if (!defaultBuildingId && accosStore.selectedAccos.length > 0) {
      const accoBuildingIds = [
        ...new Set(accosStore.selectedAccos.map((acco) => acco.id_building)),
      ];
      defaultBuildingId = accoBuildingIds[0];
    }

    if (!defaultBuildingId) {
      Notify.create({
        type: "negative",
        message: "Por favor, seleccione un edificio antes de generar los correos",
      });
      this.emailsPrepared = false;
      return;
    }

    this.emails = [];
    this.emailsPrepared = true;
    const expandedGroups = [...feesStore.expandedGroups];

    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

    const agencyMap = new Map();
    agencyStore.selectedAgencies.forEach((agency) => {
      const agencyKey = `${agency.agency_id}-${agency.building_origin}`;
      if (!agencyMap.has(agencyKey)) {
        agencyMap.set(agencyKey, {
          ...agency,
          fee_ids: new Set([String(agency.fee_id)]),
          building_list: agency.building_list || "",
        });
      } else {
        const existingAgency = agencyMap.get(agencyKey);
        existingAgency.fee_ids.add(String(agency.fee_id));
        const existingBuildings = existingAgency.building_list
          ? existingAgency.building_list.split(",")
          : [];
        const newBuildings = agency.building_list
          ? agency.building_list.split(",")
          : [];
        existingAgency.building_list = [...new Set([...existingBuildings, ...newBuildings])].join(",");
      }
    });

    const deduplicatedAgencies = Array.from(agencyMap.values()).map(agency => ({
      ...agency,
      fee_ids: Array.from(agency.fee_ids),
    }));

    console.log("Agencias deduplicadas:", JSON.stringify(deduplicatedAgencies, null, 2));

    const selectedAgencies = deduplicatedAgencies.filter((agency) => {
      const emailValid = agency.email &&
        Array.isArray(agency.email) &&
        agency.email.length > 0 &&
        agency.email.some(
          (email) =>
            email &&
            email !== "No tiene email" &&
            email !== "NO ENVIAR" &&
            emailRegex.test(email)
        );

      const groupValid = expandedGroups.some((group) => {
        const [feeId, origin] = group.split("-");
        const feeIdMatch = agency.fee_ids.includes(String(feeId));
        const originMatch = agency.building_origin === origin;
        console.log(`Validando agencia ${agency.agency_id}: feeIdMatch=${feeIdMatch}, originMatch=${originMatch}, fee_ids=${JSON.stringify(agency.fee_ids)}, group=${group}`);
        return feeIdMatch && originMatch;
      });

      return emailValid && groupValid;
    });

    console.log("expandedGroups en prepareEmailsForGeneral:", expandedGroups);
    console.log("selectedAgencies después del filtro:", JSON.stringify(selectedAgencies, null, 2));

    if (!selectedAgencies.length && !this.agencyBCC) {
      Notify.create({
        type: "warning",
        message: "Ninguna agencia seleccionada ni remitentes adicionales tienen emails válidos",
        timeout: 20000,
      });
      this.emailsPrepared = false;
      return;
    }

    const validAgencies = selectedAgencies.filter(
      (agency) => {
        if (!agency.building_list) {
          console.warn(`La agencia ${agency.agency_id} no tiene building_list`);
          return false;
        }
        return true;
      }
    );

    if (validAgencies.length === 0 && !this.agencyBCC) {
      Notify.create({
        type: "warning",
        message: "Ninguna agencia seleccionada tiene una lista de edificios válida",
      });
      this.emailsPrepared = false;
      return;
    }

    const accoBuildingIds = new Set(
      accosStore.selectedAccos.map((acco) => acco.id_building)
    );
    const agencyData = validAgencies.flatMap((agency) => {
      const buildingEntries = this.parseBuildingList(agency.building_list);
      const agencyBuildingIds = new Set(
        buildingEntries.map((entry) => entry.idBuilding)
      );

      const validBuildingIds = [...accoBuildingIds].filter((id) =>
        agencyBuildingIds.has(id)
      );
      if (validBuildingIds.length === 0) {
        console.warn(
          `La agencia ${agency.agency_id} no tiene ningún id_building válido en su building_list`
        );
        return [];
      }

      return validBuildingIds.map((selectedBuildingId) => {
        const isBacknetBuilding = buildingEntries.some(
          (entry) =>
            entry.idBuilding === String(selectedBuildingId) &&
            entry.origin.toLowerCase() === "backnet"
        );
        const relevantBuildingEntries = buildingEntries.filter(
          (entry) =>
            entry.idBuilding === String(selectedBuildingId)
        );
        return {
          agency,
          buildingEntries,
          isBacknetBuilding,
          selectedBuildingId,
          relevantBuildingEntries,
        };
      });
    });

    const buildingCodesPromises = new Map();
    agencyData.forEach(
      ({ agency, relevantBuildingEntries, isBacknetBuilding }) => {
        relevantBuildingEntries.forEach((building) => {
          const cacheKey = `${agency.agency_id}-${building.origin}-${building.idBuilding}`;
          if (!buildingCodesPromises.has(cacheKey)) {
            buildingCodesPromises.set(
              cacheKey,
              this.fetchBuildingCodes(
                agency.agency_id,
                building.idBuilding,
                building.origin
              ).then((codes) =>
                codes.map((code) => ({
                  building_code: code.building_code || code.edito,
                  priority: code.priority || code.pri,
                }))
              )
            );
          }
        });
      }
    );

    const buildingCodesResults = await Promise.all(
      [...buildingCodesPromises.entries()].map(([cacheKey, promise]) =>
        promise.then((codes) => ({ cacheKey, codes }))
      )
    );

    const buildingCodesMap = new Map(
      buildingCodesResults.map(({ cacheKey, codes }) => [cacheKey, codes])
    );

    const emailPromises = agencyData.map(
      async ({
        agency,
        isBacknetBuilding,
        selectedBuildingId,
        relevantBuildingEntries,
      }) => {
        let buildingCodesString = "";
        if (!isBacknetBuilding) {
          const allBuildingCodes = relevantBuildingEntries
            .map((building) => {
              const cacheKey = `${agency.agency_id}-${building.origin}-${building.idBuilding}`;
              return buildingCodesMap.get(cacheKey) || [];
            })
            .flat();
          if (allBuildingCodes.length > 0) {
            buildingCodesString = `[${[
              ...new Set(
                allBuildingCodes.map(
                  (code) =>
                    `${code.building_code}${code.priority === "P" ? "*" : ""}`
                )
              ),
            ].join(" | ")}]`;
          }
        }

        let hotelName =
          buildingStore.selectedBuilding?.name || "Unknown Hotel";
        let buildingOrigin = isBacknetBuilding ? "backnet" : "as400";
        if (selectedBuildingId) {
          const building = buildingStore.buildings.find(
            (b) => Number(b.id_building) === Number(selectedBuildingId)
          );
          if (building) {
            hotelName = building.name;
            buildingOrigin = building.origin || "as400";
          }
        }

        const body = await this.generateTemplate(
          agency.agency_name || "Nombre de la agencia",
          agency,
          false,
          selectedBuildingId
        );

        // Cambio clave: Verificar si el cuerpo contiene "No especificadas"
        if (body.includes('<p class="email-section">No especificadas</p>')) {
          console.warn(`No se generará email para la agencia ${agency.agency_id} porque no tiene acomodaciones válidas`);
          return null; // No incluir este email
        }

        return {
          agency_id: agency.agency_id,
          agency_name: agency.agency_name || "",
          from:
            globalStore.globalUser?.user_office === "IBZ"
              ? "stopsalesibiza@sidetours.com"
              : globalStore.globalUser?.user_office === "PMI"
              ? "stopsalesmallorca@sidetours.com"
              : globalStore.globalUser.email,
          username: globalStore.globalUser.name || "",
          to:
            globalStore.globalUser?.user_office === "AGP"
              ? "cierreventas@sidetours.com"
              : "pruebascierres@gmail.com",
          cc: null,
          cco: agency.email.join(";"),
          action: 1,
          batch_id: null,
          id_process: null,
          email_states: 0,
          subject: this.getSubjectByAction(1, `${hotelName}`),
          body,
          to_extra: null,
          info_to_extra: null,
          info_extra_agency: null,
          building_id: `${selectedBuildingId}(${buildingOrigin})`,
        };
      }
    );

    this.emails = (await Promise.all(emailPromises)).filter(email => email !== null);

    if (this.emails.length === 0 && !this.agencyBCC) {
      Notify.create({
        type: "warning",
        message: "No se generaron emails porque ninguna agencia tiene acomodaciones válidas",
        timeout: 20000,
      });
      this.emailsPrepared = false;
      return;
    }

    Notify.create({
      type: "positive",
      message: `Hay ${this.emails.length} Agencias preparados para envío`,
      timeout: 900,
    });
  } finally {
    this.isLoading = false;
  }
},

    async updateEmailsWithAgencyBCC() {
      const normalizedBCC = this.agencyBCC
        ? this.agencyBCC
            .replace(/\s+/g, "")
            .split(/[,;]+/)
            .map((email) => email.trim())
            .filter((email) => email.includes("@") && email.length > 0)
            .join(";")
        : null;

      console.log("Actualizando correos con normalizedBCC:", normalizedBCC);

      this.emails = this.emails.map((email) => {
        if (email.agency_id !== "0000") {
          return {
            ...email,
            to_extra: normalizedBCC,
            info_to_extra: this.aditionalInfoBody || null,
          };
        }
        return email;
      });

      if (!normalizedBCC) {
        this.emails = this.emails.filter((email) => email.agency_id !== "0000");
        console.log("Eliminado correo adicional porque agencyBCC está vacío");
        return;
      }

      const hasAdditionalEmail = this.emails.some(
        (email) => email.agency_id === "0000"
      );
      if (normalizedBCC && !hasAdditionalEmail) {
        const agencyStore = useAgencyStore();
        const buildingStore = useBuildingsStore();
        const accosStore = useAccosStore();
        const globalStore = useGlobalStore();
        const groupsStore = useGroupsStore();

        let defaultBuildingId = buildingStore.selectedBuilding?.id;
        if (!defaultBuildingId && accosStore.selectedAccos.length > 0) {
          const accoBuildingIds = [
            ...new Set(
              accosStore.selectedAccos.map((acco) => acco.id_building)
            ),
          ];
          defaultBuildingId = accoBuildingIds[0];
        }

        const validAgencies = agencyStore.selectedAgencies.filter(
          (agency) => agency.building_list
        );
        const accoBuildingIds = new Set(
          accosStore.selectedAccos.map((acco) => acco.id_building)
        );

        const buildingEntries =
          validAgencies.length > 0 && validAgencies[0].building_list
            ? this.parseBuildingList(validAgencies[0].building_list)
            : [];
        const agencyBuildingIds = new Set(
          buildingEntries.map((entry) => entry.idBuilding)
        );
        const validBuildingIds = [...accoBuildingIds].filter((id) =>
          agencyBuildingIds.has(id)
        );

        const buildingNames = validBuildingIds
          .map((id) => {
            const group = groupsStore.groups.find(
              (g) => String(g.id_building) === String(id)
            );
            if (group) {
              const building = buildingStore.buildings.find(
                (b) =>
                  Number(b.id_building) === Number(group.id_building) &&
                  b.origin.toLowerCase() === group.origin.toLowerCase()
              );
              const name = building
                ? building.name
                : buildingStore.selectedBuilding?.name || "Unknown Hotel";
            return name;
            }
            return `Unknown Hotel(${defaultBuildingId ? "as400" : "unknown"})`;
          })
          .filter((name) => !name.includes("Unknown Hotel"));

          const subjectHotelName =
          buildingNames.length > 0
            ? buildingNames.join(", ")
            : buildingStore.selectedBuilding?.name || "Unknown Hotel";

        await this.generateAditionalTemplate();

        const additionalEmailData = {
          agency_id: "0000",
          agency_name: "Remitente Adicional",
          from:
  globalStore.globalUser?.user_office === "IBZ"
    ? "stopsalesibiza@sidetours.com"
    : globalStore.globalUser?.user_office === "PMI"
    ? "stopsalesmallorca@sidetours.com"
    : globalStore.globalUser.email,
          username: globalStore.globalUser.name || "",
          to:
  globalStore.globalUser?.user_office === "AGP"
    ? "cierreventas@sidetours.com"
    : "pruebascierres@gmail.com",
          cc: null,
          cco: normalizedBCC,
          action: 1,
          batch_id: null,
          id_process: null,
          email_states: 0,
          subject: this.getSubjectByAction(1, subjectHotelName),
          body: this.aditionalInfoBody,
          to_extra: null,
          info_to_extra: null,
          info_extra_agency: null,
          building_id:
            validBuildingIds.length > 0
              ? validBuildingIds
                  .map(
                    (id) =>
                      `${id}(${
                        buildingEntries.find((e) => e.idBuilding === id)
                          ?.origin || "as400"
                      })`
                  )
                  .join(",")
              : `${defaultBuildingId || "unknown"}(as400)`,
        };

        console.log("additionalEmailData generado:", additionalEmailData);
        this.emails.push(additionalEmailData);
      }

      Notify.create({
        type: "positive",
        message: `Correos actualizados con ${this.emails.length} agencias preparados para envío`,
        timeout: 900,
      });
    },

    async prepareEmailsForAdditionalOnly() {
      console.log(
        "Iniciando prepareEmailsForAdditionalOnly, agencyBCC:",
        this.agencyBCC
      );
      console.log("Emails iniciales:", JSON.stringify(this.emails, null, 2));

      const confirmHotelEmails = this.emails.filter(
        (email) => email.agency_name === "Confirmacion al hotel"
      );

      const normalizedBCC = this.agencyBCC
        ? this.agencyBCC
            .replace(/\s+/g, "")
            .split(/[,;]+/)
            .map((email) => email.trim())
            .filter((email) => email.includes("@") && email.length > 0)
            .join(";")
        : null;

      if (!normalizedBCC) {
        console.warn("agencyBCC está vacío o inválido");
        Notify.create({
          type: "warning",
          message: "No se proporcionaron remitentes adicionales válidos",
        });
        this.emails = confirmHotelEmails;
        return;
      }

      const buildingStore = useBuildingsStore();
      const globalStore = useGlobalStore();
      const idBuilding = buildingStore.selectedBuilding?.id_building || "73";
      const building = buildingStore.buildings.find(
        (b) => Number(b.id_building) === Number(idBuilding)
      );
      const hotelName = building?.name || "Unknown Hotel";
      const buildingOrigin = building?.origin || "as400";

      await this.generateAditionalTemplate();

      const additionalEmailData = {
        agency_id: "0000",
        agency_name: "Remitente Adicional",
        from:
  globalStore.globalUser?.user_office === "IBZ"
    ? "stopsalesibiza@sidetours.com"
    : globalStore.globalUser?.user_office === "PMI"
    ? "stopsalesmallorca@sidetours.com"
    : globalStore.globalUser.email,
        usernames: globalStore.globalUser.name || "",
        to:
  globalStore.globalUser?.user_office === "AGP"
    ? "cierreventas@sidetours.com"
    : "pruebascierres@gmail.com",
        cc: null,
        cco: normalizedBCC,
        action: 1,
        batch_id: null,
        id_process: null,
        email_states: 0,
        subject: this.getSubjectByAction(1,`${hotelName}`),
        body: this.aditionalInfoBody,
        to_extra: normalizedBCC,
        info_to_extra: null,
        info_extra_agency: null,
        building_id: `${idBuilding}(${buildingOrigin})`,
      };

      this.emails = [...confirmHotelEmails, additionalEmailData];
      this.emailsPrepared = true;
      console.log(
        "Emails generados para Remitentes Adicionales:",
        JSON.stringify(this.emails, null, 2)
      );

      Notify.create({
        type: "positive",
        message: `Correo adicional preparado para envío`,
        timeout: 900,
      });
    },

    async fetchHotelEmailAndPrepare(idBuilding) {
      this.isLoading = true;
      try {
        const buildingStore = useBuildingsStore();
        const globalStore = useGlobalStore();
        const apiforgeToken = sessionStorage.getItem("apiforge_token");

        if (!idBuilding) {
          this.buildingEmail = null;
          return {
            success: false,
            message: "No se proporcionó un ID de edificio",
          };
        }
        if (!apiforgeToken) {
          this.buildingEmail = null;
          return { success: false, message: "No se encontró apiforge_token" };
        }

        const response = await EmailService.fetchHotelEmail(
          idBuilding,
          apiforgeToken
        );
        const mailstop = response[0]?.mailstop || "";

        if (!mailstop) {
          this.buildingEmail = null;
          return { success: false, message: "El hotel no tiene email" };
        }

        this.buildingEmail = mailstop;

        const building = buildingStore.buildings.find(
          (b) => Number(b.id_building) === Number(idBuilding)
        );
        const hotelName = building?.name || "Unknown Hotel";
        const buildingOrigin = building?.origin || "as400";

        const body = await this.generateTemplate(
          "Confirmacion al hotel",
          null,
          false,
          idBuilding,
          hotelName
        );

        const emailData = {
          agency_id: "0001",
          agency_name: "Confirmacion al hotel",
          from:
          globalStore.globalUser?.user_office === "IBZ"
            ? "stopsalesibiza@sidetours.com"
            : globalStore.globalUser?.user_office === "PMI"
            ? "stopsalesmallorca@sidetours.com"
            : globalStore.globalUser.email,
          username: globalStore.globalUser.name || "",
          to:
  globalStore.globalUser?.user_office === "AGP"
    ? "cierreventas@sidetours.com"
    : "pruebascierres@gmail.com",
          cc: null,
          cco: mailstop,
          action: 1,
          batch_id: null,
          id_process: null,
          email_states: 0,
          subject: this.getSubjectByAction(1, hotelName),
          body,
          to_extra: null,
          info_to_extra: null,
          info_extra_agency: null,
          building_id: `${idBuilding}(${buildingOrigin})`,
        };

        const exists = this.emails.some((e) => e.agency_id === "0001");
        if (!exists) {
          this.emails.push(emailData);
        } else {
          this.emails = this.emails.map((e) =>
            e.agency_id === "0001" ? emailData : e
          );
        }

        return {
          success: true,
          message: "Email del hotel procesado correctamente",
        };
      } catch (error) {
        console.error("Error en fetchHotelEmailAndPrepare:", error);
        this.buildingEmail = null;
        return {
          success: false,
          message: "Error al obtener el email del hotel",
        };
      } finally {
        this.isLoading = false;
      }
    },

    clearHotelEmail() {
      this.buildingEmail = null;
      this.emails = this.emails.filter((e) => e.agency_id !== "0001");
    },

    clearEmails() {
      this.emails = [];
      this.emailsPrepared = false;
      this.buildingCodesCache.clear();
      this.accommodationCodesCache.clear();
      this.isGeneralChecked = false;
      this.isAdicionalChecked = false;
      this.isConfirmHotelChecked = false;
      this.isAttachOrderChecked = false;
    },

    resetEmails() {
      this.emails = [];
      this.infoBody = "";
      this.agencyBCC = "";
      this.aditionalInfoBody = "";
      this.originalInfoExtra = "";
      this.isAttachOrderChecked = false;
      this.emailsPrepared = false;
      this.comment = "";
      this.buildingCodesCache.clear();
      this.accommodationCodesCache.clear();
      this.isGeneralChecked = false;
      this.isAdicionalChecked = false;
      this.isConfirmHotelChecked = false;
      this.isLoading = false;
    },

    updateEmailsWithComment() {
      this.emailsPrepared = false;
    },
  },

 persist: {
    serializer: {
      deserialize: (value) => {
        const parsed = JSON.parse(value);
        if (parsed.buildingCodesCache && !(parsed.buildingCodesCache instanceof Map)) {
          parsed.buildingCodesCache = new Map(Object.entries(parsed.buildingCodesCache));
        } else {
          parsed.buildingCodesCache = new Map();
        }
        if (parsed.accommodationCodesCache && !(parsed.accommodationCodesCache instanceof Map)) {
          parsed.accommodationCodesCache = new Map(Object.entries(parsed.accommodationCodesCache));
        } else {
          parsed.accommodationCodesCache = new Map();
        }
        return parsed;
      },
      serialize: (value) => {
        const state = { ...value };
        if (state.buildingCodesCache instanceof Map) {
          state.buildingCodesCache = Object.fromEntries(state.buildingCodesCache);
        }
        if (state.accommodationCodesCache instanceof Map) {
          state.accommodationCodesCache = Object.fromEntries(state.accommodationCodesCache);
        }
        return JSON.stringify(state);
      },
    },
  },
});