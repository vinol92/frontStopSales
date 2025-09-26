import { api } from "src/boot/axios";

const ContractService = {
  async getContracts(origin, idBuilding, idAcco, dateIn, dateOut) {
    const token = sessionStorage.getItem("access_token");
    const apiforgeToken = sessionStorage.getItem("apiforge_token");
    if (!token) throw new Error("No hay sesión activa");

    return await api.get(
      `api/${origin}/contracts/byBuildingId/${idBuilding}/${idAcco}/${dateIn}/${dateOut}/${apiforgeToken}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
  },

  async getContractsByRegime(origin, idBuilding, idAcco, dateIn, dateOut, regCode) {
    const token = sessionStorage.getItem("access_token");
    const apiforgeToken = sessionStorage.getItem("apiforge_token");
    if (!token) throw new Error("No hay sesión activa");

    return await api.get(
      `api/${origin}/contractsByRegimes/byBuildingId/${idBuilding}/${idAcco}/${dateIn}/${dateOut}/${regCode}/${apiforgeToken}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
  },
};

export default ContractService;
