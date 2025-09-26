<script setup>
import { useEmailsStore } from 'src/stores/emails-store';
const store = useEmailsStore();
</script>

<template>
  <div class="text-h5 q-mb-md q-ml-xs q-mt-md">
    <p class="text-caption">
      Pega aquí el correo original del hotel. Este correo se adjuntara al envio de emails y se guardara como justificante.
      <!-- Este envío remite la orden original del proveedor junto con la confirmación de las acciones realizadas. -->
    </p>

  </div>

  <q-editor v-model="store.originalInfoExtra" min-height="25vh" />
</template>
