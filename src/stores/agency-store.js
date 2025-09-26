import { defineStore } from "pinia";
import { Notify } from "quasar";
import AgencyService from "src/services/AgencyService";
import useGlobalStore from "src/stores/global-store";

export const useAgencyStore = defineStore("agency", {
  state: () => ({
    loading: false,
    agencies: [],
    selectedAgencies: [],
    externalAgencyStates: {},
  }),

  actions: {
    async loadAgencies(silent = false) {
      this.loading = true;
      try {
        const response = await AgencyService.getAllAgencies();
        console.log('Respuesta cruda de /agencies:', JSON.stringify(response, null, 2));
        const globalStore = useGlobalStore();
        const userOffice = globalStore.globalUser?.user_office?.trim() || null;
        console.log('userOffice en loadAgencies:', userOffice);

        this.agencies = response
          .map((agency) => ({
            agency_id: String(agency.agency_id),
            building_origin: agency.building_origin,
            email: agency.mails ? agency.mails.split(",").map((e) => e.trim()).filter((e) => e !== "") : [],
            agency_name: agency.agency_name || "",
            building_list: agency.building_list || "",
            office_group_id: agency.office_group_id?.trim() || null,
            external_stop_sale: agency.external_stop_sale || false,
            labels: agency.labels || null,
          }))
          .filter(agency => {
            const matches = agency.office_group_id === userOffice;
            console.log(`Agencia ${agency.agency_id}, office_group_id: ${agency.office_group_id}, matches userOffice (${userOffice}): ${matches}`);
            return matches;
          });

        console.log('Agencias cargadas en agencyStore:', JSON.stringify(this.agencies, null, 2));
      } catch (error) {
        console.error("Error cargando agencias:", error);
        if (!silent) {
          Notify.create({
            type: "negative",
            message: `Error al cargar las agencias: ${error.message}`,
          });
        }
      } finally {
        this.loading = false;
      }
    },

    async updateAgencyEmail(agencyId, buildingOrigin, emails) {
      this.loading = true;
      const globalStore = useGlobalStore();
      try {
        const agency = this.agencies.find(
          (a) => String(a.agency_id) === String(agencyId) && a.building_origin === buildingOrigin
        );
        const agencyData = agency
          ? { ...agency }
          : {
              agency_id: String(agencyId),
              building_origin: buildingOrigin,
              agency_name: "",
              office_group_id: globalStore.globalUser?.user_office?.trim() || null,
            };
        agencyData.mails = Array.isArray(emails)
          ? emails.filter((e) => e && e.trim() !== "").join(",")
          : emails || "";
        // Preservar office_group_id existente o usar el del usuario
        if (agency && agency.office_group_id) {
          agencyData.office_group_id = agency.office_group_id;
        } else if (!agencyData.office_group_id) {
          agencyData.office_group_id = globalStore.globalUser?.user_office?.trim() || null;
        }

        console.log('Enviando datos a createOrUpdateAgency:', JSON.stringify(agencyData, null, 2));
        await AgencyService.createOrUpdateAgency(agencyData);

        if (agency) {
          agency.email = agencyData.mails
            ? agencyData.mails.split(",").map((e) => e.trim()).filter((e) => e !== "")
            : [];
          agency.office_group_id = agencyData.office_group_id;
        } else {
          this.agencies.push({
            agency_id: String(agencyId),
            building_origin: buildingOrigin,
            email: agencyData.mails
              ? agencyData.mails.split(",").map((e) => e.trim()).filter((e) => e !== "")
              : [],
            agency_name: agencyData.agency_name || "",
            office_group_id: agencyData.office_group_id,
          });
        }
        console.log('Agencias después de actualizar email:', JSON.stringify(this.agencies, null, 2));
      } catch (error) {
        console.error("Error actualizando email:", error);
        Notify.create({
          type: "negative",
          message: `Error al actualizar el email: ${error.message}`,
        });
        throw error;
      } finally {
        this.loading = false;
      }
    },

    setExternalAgencyState(agencyId, batch_fee_id, state) {
      const key = `${agencyId}-${batch_fee_id}`;
      this.externalAgencyStates[key] = state;
      console.log(
        `Estado establecido para ${key}:`,
        this.externalAgencyStates[key]
      );
    },

    resetExternalAgencyStates() {
      this.externalAgencyStates = {};
    },

  async saveSelectedAgencies(selectedFees, selectedAgencies, modifiedAgencies) {
  const globalStore = useGlobalStore();
  const userOffice = globalStore.globalUser?.user_office?.trim() || null;
  this.loading = true;

  try {
    const modifiedAgenciesArray = Object.values(modifiedAgencies);
    const newAgencies = [];
    const updatedAgencies = [];
    this.selectedAgencies = [];

    const emailRegex =
      /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

    for (const [groupIndex, agencies] of Object.entries(selectedAgencies)) {
      const groupedFees = Object.values(
        selectedFees.reduce((acc, fee) => {
          const key = `${fee.fee_id}-${fee.origin}`;
          if (!acc[key]) acc[key] = fee;
          return acc;
        }, {})
      );

      const fee = groupedFees[groupIndex];
      const buildingOrigin = fee?.origin;
      const feeId = fee?.fee_id;
      const feeName = fee?.fee_name;

      if (!buildingOrigin || !feeId) {
        console.warn(`No se encontró fee para groupIndex ${groupIndex}`);
        continue;
      }

      const newBuildingIds = [
        ...new Set(
          selectedFees
            .filter((fee) => fee.origin === buildingOrigin)
            .map((fee) => ({
              id: fee.id_building,
              origin: buildingOrigin,
            }))
        ),
      ];

      for (const agency of agencies) {
        const existsInAgencies = this.agencies.some(
          (a) =>
            String(a.agency_id) === String(agency.agency_id) &&
            a.building_origin === buildingOrigin &&
            a.office_group_id === userOffice
        );
        const updatedFee = selectedFees.find(
          (f) => String(f.agency_id) === String(agency.agency_id) && f.origin === buildingOrigin
        );
        const agencyData = this.agencies.find(
          (a) =>
            String(a.agency_id) === String(agency.agency_id) &&
            a.building_origin === buildingOrigin &&
            a.office_group_id === userOffice
        );
        let agencyEmails = agencyData
          ? (agencyData.email || [])
          : (agency.emails || updatedFee?.emails || []).map((email) =>
              email ? email.trim() : null
            );

        // Para backnet, usar email1 si no hay emails en agencyData
        if (buildingOrigin === "backnet" && (!agencyEmails || agencyEmails.length === 0 || agencyEmails.every(e => e === "No tiene email"))) {
          agencyEmails = updatedFee?.email1 && updatedFee.email1.trim() !== ""
            ? [updatedFee.email1.trim()]
            : ["No tiene email"];
        }

        const validEmails = agencyEmails
          .filter((email) => email && email !== "No tiene email" && email !== "NO ENVIAR");

        if (validEmails.length > 0) {
          for (const email of validEmails) {
            console.log(`Validando correo: '${email}', Resultado: ${emailRegex.test(email)}`);
            if (!emailRegex.test(email)) {
              throw new Error(
                `Error al procesar agencias: Hay una agencia en ${feeId} - ${feeName} con el email '${email}' no válido, borre el email o modifíquelo. Agencia ${agency.agency_id}`
              );
            }
          }
        }

        let buildingList = [...new Set(newBuildingIds.map((b) => `${b.id}(${b.origin})`))].join(",");
        if (existsInAgencies) {
          const existingAgency = this.agencies.find(
            (a) =>
              String(a.agency_id) === String(agency.agency_id) &&
              a.building_origin === buildingOrigin &&
              a.office_group_id === userOffice
          );
          const existingBuildingIds = existingAgency.building_list
            ? existingAgency.building_list.split(",").map((entry) => {
                const match = entry.trim().match(/^(\d+)\s*\(([a-zA-Z0-9]+)\)$/);
                return match ? { id: match[1], origin: match[2] } : { id: entry.trim(), origin: buildingOrigin };
              })
            : [];
          const combinedBuildingIds = [
            ...new Set([
              ...existingBuildingIds.map((b) => `${b.id}(${b.origin})`),
              ...newBuildingIds.map((b) => `${b.id}(${b.origin})`),
            ]),
          ];
          buildingList = combinedBuildingIds.join(",");
        }

        if (existsInAgencies) {
          const existingAgency = this.agencies.find(
            (a) =>
              String(a.agency_id) === String(agency.agency_id) &&
              a.building_origin === buildingOrigin &&
              a.office_group_id === userOffice
          );
          const currentEmails = existingAgency?.email || [];
          const currentBuildingList = existingAgency?.building_list || "";
          const currentAgencyName = existingAgency?.agency_name || "";
          if (
            JSON.stringify(currentEmails) === JSON.stringify(agencyEmails) &&
            currentBuildingList === buildingList &&
            currentAgencyName === (agency.agency_name || updatedFee?.agency_name || "")
          ) {
            console.log(`Agencia ${agency.agency_id} no necesita actualización: datos idénticos en agencyStore.agencies`);
            this.selectedAgencies.push({
              agency_id: agency.agency_id,
              building_origin: buildingOrigin,
              fee_id: feeId,
              email: agencyEmails,
              agency_name: agency.agency_name || updatedFee?.agency_name || "",
              building_list: buildingList,
            });
            continue;
          }
        }

        if (!existsInAgencies) {
          console.log(`Agencia ${agency.agency_id} es nueva para office_group_id ${userOffice}, añadiendo a newAgencies`);
          newAgencies.push({
            agency_id: String(agency.agency_id),
            building_origin: buildingOrigin,
            email: agencyEmails,
            agency_name: agency.agency_name,
            building_list: buildingList,
            office_group_id: userOffice,
          });
        } else {
          console.log(`Agencia ${agency.agency_id} necesita actualización, añadiendo a updatedAgencies`);
          updatedAgencies.push({
            agency_id: String(agency.agency_id),
            building_origin: buildingOrigin,
            email: agencyEmails,
            agency_name: agency.agency_name || existingAgency.agency_name,
            building_list: buildingList,
            office_group_id: userOffice,
          });
        }

        this.selectedAgencies.push({
          agency_id: String(agency.agency_id),
          building_origin: buildingOrigin,
          fee_id: feeId,
          email: agencyEmails,
          agency_name: agency.agency_name || updatedFee?.agency_name || "",
          building_list: buildingList,
        });
      }
    }

    const agenciesToSave = [...newAgencies, ...modifiedAgenciesArray, ...updatedAgencies];

    if (agenciesToSave.length === 0) {
      Notify.create({
        type: "positive",
        message: "No se detectaron cambios ni agencias nuevas para guardar",
        timeout: 800,
      });
    } else {
      for (const agencyToSave of agenciesToSave) {
        const emailsToSave = (agencyToSave.email || agencyToSave.emails || []).map((e) => e.trim());
        const existingAgency = this.agencies.find(
          (a) =>
            String(a.agency_id) === String(agencyToSave.agency_id) &&
            a.building_origin === agencyToSave.building_origin &&
            a.office_group_id === userOffice
        );
        const agencyName = agencyToSave.agency_name || "";
        const requiresStopSale = [
          "binoli",
          "l'tur",
          "ltur",
          "corendon",
        ].some((keyword) => agencyName.toLowerCase().includes(keyword));
        const agencyData = {
          agency_id: String(agencyToSave.agency_id),
          agency_name:
            agencyToSave.agency_name ||
            selectedFees.find(
              (f) => String(f.agency_id) === String(agencyToSave.agency_id) && f.origin === agencyToSave.building_origin
            )?.agency_name ||
            "",
          building_origin: agencyToSave.building_origin,
          external_stop_sale: requiresStopSale
            ? true
            : existingAgency
            ? existingAgency.external_stop_sale
            : false,
          labels: existingAgency ? existingAgency.labels : null,
          office_group_id: userOffice,
          building_list: agencyToSave.building_list,
          mails: emailsToSave.length > 0 ? emailsToSave.join(",") : "",
        };

        await AgencyService.createOrUpdateAgency(agencyData);

        const localAgency = this.agencies.find(
          (a) =>
            String(a.agency_id) === String(agencyData.agency_id) &&
            a.building_origin === agencyData.building_origin &&
            a.office_group_id === userOffice
        );
        if (localAgency) {
          localAgency.email = agencyData.mails
            ? agencyData.mails.split(",").map((e) => e.trim()).filter((e) => e !== "")
            : [];
          localAgency.agency_name = agencyData.agency_name;
          localAgency.building_list = agencyData.building_list;
          localAgency.external_stop_sale = agencyData.external_stop_sale;
          localAgency.labels = agencyData.labels;
        } else {
          this.agencies.push({
            agency_id: String(agencyData.agency_id),
            building_origin: agencyData.building_origin,
            email: agencyData.mails
              ? agencyData.mails.split(",").map((e) => e.trim()).filter((e) => e !== "")
              : [],
            agency_name: agencyData.agency_name,
            building_list: agencyData.building_list,
            office_group_id: agencyData.office_group_id,
            external_stop_sale: agencyData.external_stop_sale,
            labels: agencyData.labels,
          });
        }
      }
    }

    console.log("SelectedAgencies después de guardar:", JSON.stringify(this.selectedAgencies, null, 2));
  } catch (error) {
    console.error("Error al procesar agencias:", error);
    if (error.response && error.response.status === 422) {
      console.log("Error del backend:", JSON.stringify(error.response.data, null, 2));
      const errorMessage = error.response.data.errors?.mails?.[0] || "";
      const invalidEmailMatch = errorMessage.match(/'([^']+)'/);
      const invalidEmail = invalidEmailMatch ? invalidEmailMatch[1] : "desconocido";
      let agencyId = "desconocido";
      let feeId = "desconocido";
      let feeName = "Sin nombre";

      if (invalidEmail !== "desconocido") {
        const agency = agenciesToSave.find((a) => (a.email || []).includes(invalidEmail));
        if (agency) {
          agencyId = agency.agency_id;
          const fee = selectedFees.find(
            (f) => String(f.agency_id) === String(agency.agency_id) && f.origin === agency.building_origin
          );
          feeId = fee?.fee_id || "desconocido";
          feeName = fee?.fee_name || "Sin nombre";
        } else {
          const fee = selectedFees.find((f) => (f.emails || []).includes(invalidEmail));
          if (fee) {
            agencyId = fee.agency_id;
            feeId = fee.fee_id || "desconocido";
            feeName = fee.fee_name || "Sin nombre";
          }
        }
      }

      Notify.create({
        type: "negative",
        message: `Error al procesar agencias: Hay una agencia en ${feeId} - ${feeName} con el email '${invalidEmail}' no válido, borre el email o modifíquelo. Agencia ${agencyId}`,
      });
    } else {
      Notify.create({
        type: "negative",
        message: `Error al procesar agencias: ${error.message}`,
      });
    }
    throw error;
  } finally {
    this.loading = false;
  }
},

    clearAgenciesForTarifa(feeId, origin) {
      this.selectedAgencies = this.selectedAgencies.filter(
        (agency) => !(agency.fee_id === feeId && agency.building_origin === origin)
      );
      console.log(
        `Agencias eliminadas para tarifa ${feeId}-${origin}:`,
        JSON.stringify(this.selectedAgencies, null, 2)
      );
    },

    hasAgencyDataChanged(existingAgency, newAgencyData) {
      const fieldsToCompare = [
        "agency_name",
        "mails",
        "external_stop_sale",
        "labels",
        "office_group_id",
        "building_list",
      ];

      return fieldsToCompare.some((field) => {
        const existingValue =
          existingAgency[field] === null ? null : String(existingAgency[field]);
        const newValue =
          newAgencyData[field] === null ? null : String(newAgencyData[field]);
        return existingValue !== newValue;
      });
    },

    async resetSelectedAgencies() {
      this.agencies = [];
      this.selectedAgencies = [];
      this.loading = false;
      this.externalAgencyStates = {};
    },
  },
});