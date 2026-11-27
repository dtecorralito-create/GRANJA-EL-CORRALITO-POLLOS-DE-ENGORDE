export const GUIAS_ETAPAS = [
  { titulo: "Antes de la llegada", desde: -3, hasta: 0, puntos: ["Lava y desinfecta el galpón, comederos y bebederos; deja secar bien.", "Coloca cama seca de 5 a 10 cm y prepara agua limpia.", "Precalienta el galpón; busca cerca de 32 °C a la altura de los pollitos."] },
  { titulo: "Día 1: recepción", desde: 1, hasta: 1, puntos: ["Cuenta las aves recibidas y registra las débiles o muertas.", "Ofrece agua limpia y alimento preinicial accesible desde el primer momento.", "Observa cómo se distribuyen: amontonamiento sugiere frío; jadeo, exceso de calor."] },
  { titulo: "Días 2 a 7: arranque", desde: 2, hasta: 7, puntos: ["Mantén calor uniforme y reduce la temperatura gradualmente cada semana.", "Revisa que los buches estén llenos y blandos durante el primer día.", "Pesa una muestra al día 7 y revisa agua, temperatura y mortalidad si el peso no progresa."] },
  { titulo: "Días 8 a 21: crecimiento", desde: 8, hasta: 21, puntos: ["Cambia al alimento inicial de forma gradual.", "Ajusta comederos y bebederos a la altura del lomo.", "Ventila sin enfriar el galpón y mantén seca la cama.", "Pesa una muestra semanal y compara con la curva del lote."] },
  { titulo: "Días 22 a 35: engorde", desde: 22, hasta: 35, puntos: ["Haz el cambio de alimento mezclando el anterior durante dos o tres días.", "Prioriza ventilación, sombra y agua fresca.", "Retira cama húmeda y evita sobrecargar el espacio.", "Registra el consumo semanal para vigilar la conversión."] },
  { titulo: "Últimos días antes del sacrificio", desde: 36, hasta: 90, puntos: ["Respeta los días de retiro indicados para cada medicamento.", "Retira el alimento entre 8 y 12 horas antes del sacrificio; deja agua disponible.", "Pesa aves antes de la venta para comparar peso vivo y peso entregado."] },
];

export const GUIA_HIGIENE = ["Usa botas limpias o pediluvio al entrar al galpón.", "Limita visitas y evita el contacto con aves de traspatio.", "Controla roedores e insectos; almacena el alimento seco y tapado.", "Retira las aves muertas el mismo día y dispón de ellas de forma segura.", "Registra a diario consumo, bajas y tratamientos."];

export const GUIA_ENFERMEDADES = [
  { nombre: "Coccidiosis", senales: "Diarrea, a veces con sangre; plumas erizadas y menor consumo.", causa: "Parásitos intestinales que prosperan con cama húmeda.", queHacer: "Seca la cama, corrige fugas y consulta al veterinario antes de medicar." },
  { nombre: "Newcastle", senales: "Tos, estornudos, dificultad respiratoria, cuello torcido o muertes repentinas.", causa: "Enfermedad viral contagiosa.", queHacer: "Aísla el área, limita movimientos y contacta de inmediato al veterinario o autoridad sanitaria." },
  { nombre: "Estrés por calor", senales: "Jadeo, alas separadas, menor consumo y aves abatidas.", causa: "Temperatura alta, ventilación insuficiente o densidad elevada.", queHacer: "Aumenta ventilación y sombra, asegura agua fresca y consulta si no mejora." },
  { nombre: "Estrés por frío", senales: "Pollitos agrupados, chillidos persistentes y crecimiento lento.", causa: "Calefacción insuficiente o corrientes de aire.", queHacer: "Ajusta la calefacción y bloquea corrientes sin cerrar la ventilación necesaria." },
  { nombre: "Problemas respiratorios", senales: "Estornudos, tos, ojos llorosos o ruidos al respirar.", causa: "Amoníaco, polvo, cambios ambientales o infección.", queHacer: "Mejora ventilación, cambia cama húmeda y solicita evaluación veterinaria." },
  { nombre: "Ascitis", senales: "Abdomen distendido, coloración azulada y respiración trabajosa.", causa: "Desequilibrio entre crecimiento, oxigenación y condiciones ambientales.", queHacer: "Mejora ventilación y temperatura; pide diagnóstico veterinario." },
  { nombre: "Lesiones de patas", senales: "Cojera, inflamación o costras en patas y pechuga.", causa: "Cama húmeda, compactada o irritante.", queHacer: "Renueva cama, corrige humedad y revisa densidad y acceso a comederos." },
];

export const GUIA_RECOMENDACIONES = [
  { grupo: "Agua y alimento", puntos: ["Mantén agua limpia y disponible; lava bebederos a diario.", "Ajusta los equipos a la altura de las aves.", "Guarda alimento sobre tarimas, protegido de humedad y plagas."] },
  { grupo: "Ambiente", puntos: ["Distribución irregular de las aves puede señalar calor o frío.", "Ventila para retirar humedad y gases sin crear corrientes directas.", "Adapta la densidad al espacio y al clima local."] },
  { grupo: "Registros", puntos: ["Pesa semanalmente una muestra representativa.", "Anota las bajas con fecha y motivo.", "Registra cada tratamiento y respeta el retiro indicado."] },
];
