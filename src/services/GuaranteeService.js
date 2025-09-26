import { api } from "src/boot/axios";

const GuaranteeService = {
  async getGuaranteesByOriginAndBuilding(origin, idBuilding) {
    const token = sessionStorage.getItem("access_token");
    const apiforgeToken = sessionStorage.getItem("apiforge_token");
    if (!token || !apiforgeToken) throw new Error("No hay sesión activa");

    return await api.get(
      `/api/guarantees/byOriginAndBuilding/${origin}/${idBuilding}/${apiforgeToken}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
  },
};

export default GuaranteeService;