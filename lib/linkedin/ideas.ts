// Banco de temas. Cada idea se ofrece mientras no exista un post con su clave (borrador,
// programado o publicado). Solo hechos ya públicos en la web o en los repos: este archivo
// también lo es. `source` indica de dónde saca los hechos el generador.

export interface Idea {
  key: string
  title: string
  /** El hilo de la historia: qué pasó, dónde se torció, cómo terminó */
  angle: string
  topic: string
  lang: "en" | "es"
  source: `blog:${string}` | `project:${string}` | `research:${string}` | `pub:${string}` | "text"
  facts?: string
  link?: string
  image?: string
  /** Fecha del calendario (lib/linkedin/dates.ts) con la que encaja */
  occasion?: string
}

const VSC = "https://github.com/ChristianFonseca/monitor_screen_splitter"
const CRAB = "https://github.com/ChristianFonseca/crabair"
const BLOG = "https://christianfonseca.dev/es/blog/"
const VUELTITO =
  "Vueltito (tuvueltito.com) es un asistente de gastos por WhatsApp hecho en el Perú. Le mandas un audio, un texto o la foto del voucher y registra el gasto; le preguntas «¿cuánto me queda?» y responde. Entiende «lucas», «cocos», «menú», «combi». Si sacas efectivo del cajero, en la noche te pregunta en qué se fue. Los avisos de consumo del banco se anotan solos si los reenvías (por ahora BCP). Nunca pide claves bancarias y borra los audios después de transcribirlos. No presta dinero. Está por abrir, con lista de espera en la web."

export const IDEAS: Idea[] = [
  // Productos
  { key: "vueltito-lucas", title: "Enseñarle a una app qué es «una luca»", angle: "La gente no habla como un formulario: dice lucas, cocos, combi. Contar una conversación de ejemplo y lo que tiene que entender la app.", topic: "producto", lang: "es", source: "text", facts: VUELTITO, link: "https://tuvueltito.com", image: "/projects/vueltito/inicio.webp" },
  { key: "vueltito-cajero", title: "Los S/ 200 que salieron del cajero", angle: "Sacas efectivo y a los dos días no sabes en qué se fue. La escena de la noche, cuando Vueltito pregunta.", topic: "producto", lang: "es", source: "text", facts: VUELTITO, link: "https://tuvueltito.com", image: "/projects/vueltito/inicio.webp" },
  { key: "vueltito-claves", title: "La clave que nunca vamos a pedir", angle: "Cómo se registran los gastos del banco sin conectarse al banco: reenviando el aviso. La decisión y lo que se deja de lado.", topic: "producto", lang: "es", source: "text", facts: VUELTITO, link: "https://tuvueltito.com", occasion: "Día de la Protección de Datos" },
  { key: "furtale-resumen", title: "Lo que el veterinario no sabe de Luna", angle: "Una consulta contada desde el que recibe a una mascota por primera vez; lo importante es que el resumen dice qué falta.", topic: "producto", lang: "es", source: "project:Furtale", link: "https://furtale.pet", image: "/projects/furtale/06-clinica-resumen-previo.webp" },
  { key: "furtale-foto", title: "La foto borrosa de un análisis", angle: "Alguien fotografía un informe de laboratorio arrugado. Qué pasa entre esa foto y un dato en el que se puede confiar.", topic: "producto", lang: "es", source: "blog:photo-to-structured-data", link: "https://furtale.pet", image: "/projects/furtale/04-plan-de-salud.webp" },
  { key: "furtale-voz", title: "Anotar con las manos ocupadas", angle: "Quien pasea a un perro no se detiene a escribir. Cómo la bitácora pasó a escuchar y qué pasa cuando el dictado del celular falla.", topic: "producto", lang: "es", source: "project:Furtale", link: "https://furtale.pet", image: "/projects/furtale/03-tus-mascotas.webp", occasion: "Día Internacional del Perro" },
  { key: "furtale-citas", title: "El asistente que tiene que enseñar de dónde lo sacó", angle: "Un dueño pregunta algo de salud de su mascota. Por qué la respuesta debe venir con el informe del que salió.", topic: "producto", lang: "en", source: "project:Furtale", link: "https://furtale.pet", image: "/projects/furtale/02-asistente.poster.webp" },
  { key: "furtale-recordatorio", title: "La vacuna que nadie recuerda", angle: "La fecha de un refuerzo se pierde entre papeles. La historia de un recordatorio que llega a tiempo.", topic: "producto", lang: "es", source: "project:Furtale", link: "https://furtale.pet", image: "/projects/furtale/07-clinica-recordatorios.webp", occasion: "Día Mundial del Veterinario" },
  // Repos públicos
  { key: "vsc-7px", title: "La rendija de siete píxeles", angle: "Las ventanas quedaban casi alineadas, nunca del todo. La búsqueda del culpable: bordes invisibles de Windows.", topic: "producto", lang: "es", source: "project:VSC Splitter", facts: "Windows 10/11 añade bordes invisibles de 7 px a las ventanas, la causa habitual de que no queden alineadas al ponerlas a mano. La app los mide y los compensa.", link: VSC, image: "/projects/vsc-splitter/01-editor-4-monitores.webp" },
  { key: "vsc-reinicio", title: "Reiniciar y volver a empezar", angle: "Se reinicia la PC y desaparece el orden de todas las ventanas. Cómo reconocer una ventana que ya no existe.", topic: "producto", lang: "en", source: "project:VSC Splitter", link: VSC, image: "/projects/vsc-splitter/02-zonas-a-medida.webp" },
  { key: "crabair-espera", title: "A crab flying a plane while I wait", angle: "Mirar una terminal esperando a que un agente termine. De ahí a un cangrejo piloto que despega cuando trabaja.", topic: "producto", lang: "en", source: "project:CrabAir", link: CRAB, image: "/projects/crabair/dia.webp" },
  { key: "crabair-turbulencia", title: "Cuando falla un comando, el avión tiembla", angle: "Cómo un detalle de juego acabó contando el estado real del trabajo: turbulencia, escoltas, aterrizaje.", topic: "producto", lang: "es", source: "project:CrabAir", link: CRAB, image: "/projects/crabair/noche.webp", occasion: "Día del Programador" },
  // Oficio
  { key: "sitio-invisible", title: "Tres meses invisible para Google", angle: "Todo en verde y cero visitas. La línea olvidada.", topic: "oficio", lang: "es", source: "blog:the-site-nobody-could-find", link: BLOG + "the-site-nobody-could-find" },
  { key: "rce", title: "El día que me leyeron las claves del servidor", angle: "Un campo raro en los logs y lo que había dentro.", topic: "oficio", lang: "es", source: "blog:anatomy-of-a-real-rce", link: BLOG + "anatomy-of-a-real-rce", occasion: "Día de la Protección de Datos" },
  { key: "rce-despues", title: "El ataque no paró, dejó de importar", angle: "Después de parchear, el mismo exploit siguió llegando desde decenas de IPs. Qué se veía en el firewall.", topic: "oficio", lang: "en", source: "blog:anatomy-of-a-real-rce", link: "https://christianfonseca.dev/blog/anatomy-of-a-real-rce", occasion: "Día de la Seguridad Informática" },
  { key: "atalaya-100", title: "Cien alertas en una semana, ningún incidente", angle: "Contar una por una las alertas de una semana y descubrir que ninguna era real.", topic: "oficio", lang: "es", source: "project:Atalaya" },
  { key: "atalaya-backup", title: "¿Y si el ladrón borra también el respaldo?", angle: "Tener copias no basta: probar que el propio servidor no pueda borrarlas.", topic: "oficio", lang: "es", source: "project:Atalaya", occasion: "Día Mundial del Backup" },
  { key: "mat-15-agentes", title: "Fifteen agents arguing about what to buy", angle: "Una mesa de agentes que discuten y ninguno puede ejecutar la orden.", topic: "oficio", lang: "en", source: "project:MAT" },
  { key: "mat-futuro", title: "El modelo que ya sabía el final", angle: "Probar una estrategia con datos del pasado usando un modelo que quizá ya leyó lo que pasó después.", topic: "oficio", lang: "es", source: "project:MAT" },
  { key: "orchestrai-debate", title: "Cuatro modelos, una pregunta y ningún acuerdo", angle: "Poner a Claude, GPT, Gemini y Grok a criticarse por rondas y mirar qué pasa.", topic: "oficio", lang: "es", source: "project:OrchestrAI" },
  { key: "klipsum-video", title: "El video de una hora que nadie iba a volver a ver", angle: "De una grabación olvidada a un documento con capturas y minutos.", topic: "producto", lang: "es", source: "project:Klipsum" },
  { key: "rag-cita", title: "«¿Y eso de dónde lo sacaste?»", angle: "La pregunta que un asistente no sabía contestar, y el cambio que obliga a citar.", topic: "oficio", lang: "es", source: "blog:rag-that-cites-your-data", link: BLOG + "rag-that-cites-your-data" },
  { key: "multicloud", title: "Tres nubes y nadie sabía dónde estaban los datos", angle: "El multi-cloud que iba a dar libertad y qué lo vuelve manejable.", topic: "oficio", lang: "en", source: "blog:multi-cloud-worth-it", link: "https://christianfonseca.dev/blog/multi-cloud-worth-it" },
  { key: "ml-reanudar", title: "El entrenamiento que se cortó a la mitad", angle: "Reanudar desde los pesos y descubrir que ya es otro experimento.", topic: "oficio", lang: "en", source: "blog:reproducible-resumable-ml", link: "https://christianfonseca.dev/blog/reproducible-resumable-ml" },
  // Investigación
  { key: "bkmr", title: "0.079 where 0.25 should have been", angle: "Datos sin señal, un número que no cuadra y la búsqueda del error.", topic: "investigacion", lang: "en", source: "research:Auditoría de software bayesiano", link: "https://doi.org/10.5281/zenodo.23488608", image: "/projects/bkmr/prior-check-023.webp" },
  { key: "bkmr-issue", title: "Escribirle a quien mantiene un paquete", angle: "Encontrar un error en software ajeno y tener que estar muy seguro antes de decirlo: tres verificaciones, un issue y una corrección en CRAN.", topic: "investigacion", lang: "es", source: "research:Auditoría de software bayesiano", link: "https://github.com/jenfb/bkmr/issues/43" },
  { key: "p300-casa", title: "Encender una luz sin mover un dedo", angle: "Una interfaz cerebro-computadora para manejar una casa con cuatro electrodos, con personas que habían sufrido un ACV.", topic: "investigacion", lang: "es", source: "pub:10.1109/FUZZ-IEEE.2017.8015770", link: "https://doi.org/10.1109/FUZZ-IEEE.2017.8015770", occasion: "Día Mundial del Ictus" },
  { key: "p300-letra", title: "The brain wave that shows up 300 ms late", angle: "Qué es la P300 contado con una escena: esperar algo y verlo aparecer. De ahí al clasificador.", topic: "investigacion", lang: "en", source: "pub:10.1109/SMC.2018.00629", link: "https://doi.org/10.1109/SMC.2018.00629", occasion: "Día Mundial del Cerebro" },
  { key: "robots-mina", title: "Robots donde no debería entrar una persona", angle: "Una mina subterránea, gases que no sabes dónde están y varios robots que se reparten el mapa.", topic: "investigacion", lang: "es", source: "pub:10.1007/978-3-319-09858-6_10", link: "https://doi.org/10.1007/978-3-319-09858-6_10" },
  { key: "neurovision-nd", title: "La métrica que preferí dejar en blanco", angle: "Cuando las etiquetas no son públicas, el sistema responde «no disponible» en vez de un número bonito.", topic: "investigacion", lang: "es", source: "research:NeuroVision", occasion: "Día Mundial de la Ciencia" },
]
