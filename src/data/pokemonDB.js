const CARRITO_KEY = 'cp_carrito';

export const blogsIniciales = [
  {
    id: 1,
    titulo: 'Consejos para Cuidar Pokémones Tipo Fuego',
    fecha: '03 de Septiembre, 2026',
    resumen: 'Descubre las mejores prácticas para mantener la llama de Charmander en temporada de lluvia.',
    contenido:
      'Los Pokémon de tipo Fuego como Charmander requieren mantener su temperatura corporal estable. Evita exponer su cola a lluvias intensas, utiliza paraguas térmicos durante tus rutas y complementa su dieta con Bayas Zreza para fortalecer su energía ígnea.',
    autor: 'Enfermera Joy',
  },
  {
    id: 2,
    titulo: 'Importancia de la Nutrición Equilibrada',
    fecha: '28 de Agosto, 2026',
    resumen: 'Análisis sobre cómo las bayas influyen en las estadísticas base y combate.',
    contenido:
      'Una alimentación balanceada con Bayas Aranja, Zidra y Meloc permite acelerar la recuperación tras los combates de gimnasio y mejora el rendimiento en ligas regionales.',
    autor: 'Profesor Oak',
  },
  {
    id: 3,
    titulo: 'Tecnologías en la Curación de Estados',
    fecha: '15 de Agosto, 2026',
    resumen: 'Entrevista con la Enfermera Joy sobre la automatización del Centro.',
    contenido:
      'Las nuevas cápsulas de transferencia de energía permiten restaurar PS y PP en menos de 5 segundos, integrando diagnóstico preventivo de Pokerus y fatiga muscular.',
    autor: 'Enfermera Joy',
  },
];

export const regionesComunas = {
  'Región Metropolitana de Santiago': ['Santiago', 'La Florida', 'Providencia', 'Maipú', 'Cerrillos', 'Puente Alto', 'Ñuñoa'],
  'Región de Valparaíso': ['Valparaíso', 'Viña del Mar', 'San Antonio', 'Quilpué', 'Concón'],
  'Región del Biobío': ['Concepción', 'Talcahuano', 'San Pedro de la Paz', 'Chiguayante'],
};

export function obtenerCarritoLS() {
  const data = localStorage.getItem(CARRITO_KEY);
  if (!data) return [];
  try {
    return JSON.parse(data);
  } catch {
    return [];
  }
}

export function guardarCarritoLS(carrito) {
  localStorage.setItem(CARRITO_KEY, JSON.stringify(carrito));
}
