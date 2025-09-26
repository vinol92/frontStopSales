import { api } from "src/boot/axios";

const ProcessesService = {
  async getAll() {
    const token = sessionStorage.getItem("access_token");
    if (!token) throw new Error("No hay sesión activa");

    //ya no se puede cambiar de oficina
    return await api.get(`/api/processes`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  },
};

export default ProcessesService;
