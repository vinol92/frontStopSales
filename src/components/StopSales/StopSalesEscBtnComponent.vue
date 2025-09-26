<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';

// Estado reactivo para controlar la visibilidad del botón
const isVisible = ref(true);

// Emitir eventos
const emit = defineEmits('esc-pressed');

// Función para manejar la pulsación de la tecla Escape
const handleKeydown = (event) => {
  if (event.key === 'Escape') {
    emit('esc-pressed'); // Emitir el evento cuando se presiona Escape
    isVisible.value = false; // Destruir el botón si no está visible
  }
};

// Agregar el event listener cuando el componente se monta
onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

// Limpiar el event listener cuando el componente se destruye
onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<template>
  <q-btn flat label="Paso Anterior" class="q-ml-sm" color="primary"></q-btn>
  <!-- El botón no hace nada al ser pulsado -->
</template>
