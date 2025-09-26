<script setup>
import { ref, onMounted, onUnmounted } from "vue";
import useGlobalStore from "src/stores/global-store";
import { useRouter } from "vue-router";

const router = useRouter();
const store = useGlobalStore();

const credentials = ref({
  name: "",
  password: "",
});

async function login() {
  await store.login(credentials.value);

  router.push("/");
}

function handleKeyPress(event) {
  if (event.key === "Enter") {
    login();
  }
}

// Agregar y remover el listener cuando el componente se monta/desmonta
onMounted(() => {
  window.addEventListener("keydown", handleKeyPress);
});

onUnmounted(() => {
  window.removeEventListener("keydown", handleKeyPress);
});
</script>

<template>
  <q-page class="q-pa-md flex flex-center">
    <q-card class="q-pa-lg" style="width: 400px">
      <q-card-section>
        <div class="text-h6">Iniciar Sesión</div>
      </q-card-section>

      <q-card-section>
        <q-input v-model="credentials.name" label="Usuario" outlined dense />
        <q-input
          v-model="credentials.password"
          label="Contraseña"
          type="password"
          outlined
          dense
          class="q-mt-sm"
        />
      </q-card-section>

      <q-card-actions align="right">
        <q-btn
          label="Iniciar sesión"
          color="primary"
          @click="login"
          :loading="store.loading"
        />
      </q-card-actions>
    </q-card>
  </q-page>
</template>
