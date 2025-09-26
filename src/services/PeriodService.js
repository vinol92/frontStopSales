import { api } from "src/boot/axios";
import useGroupsStore from "src/stores/groups-store";


const PeriodService = {
  async getActions() {
    const token = sessionStorage.getItem("access_token");
    if (!token) throw new Error("No hay sesión activa");

    return await api.get(`/api/actions`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  },

  async fetchCalendarEvents() {
    const token = sessionStorage.getItem("access_token");
    if (!token) throw new Error("No hay sesión activa");

    // Obtener los building_ids desde groupsStore
    const groupsStore = useGroupsStore();
    const buildingIds = groupsStore.selectedGroups.map(group => group.id_building);

    return await api.get('/api/batch-dates/calendar-events', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      params: {
        building_ids: buildingIds // Enviar como array
      }
    }).then(response => response.data)
      .catch(error => ({ success: false, message: error.message }));
  },
};

export default PeriodService;