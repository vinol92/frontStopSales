import { api } from "src/boot/axios";

const ActionsService = {
  async getActions() {
    const token = sessionStorage.getItem("access_token");
    if (!token) throw new Error("No hay sesión activa");

    //ya no se puede cambiar de oficina
    return await api.get(`/api/actions`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  },
};

export default ActionsService;
