const BLOCKS = [
  { id: 1, name: "El Sistema Solar y nuestros vecinos", range: [1, 100] },
  { id: 2, name: "Estrellas: Vida, muerte y explosiones", range: [101, 200] },
  { id: 3, name: "Agujeros Negros y Relatividad", range: [201, 300] },
  { id: 4, name: "Galaxias y el Universo Profundo", range: [301, 400] },
  { id: 5, name: "Exoplanetas y Mundos Extraños", range: [401, 500] },
  { id: 6, name: "Astrobiología y Vida en el Cosmos", range: [501, 600] },
  { id: 7, name: "Exploración Espacial y Tecnología", range: [601, 700] },
  { id: 8, name: "La Tierra vista desde el Espacio", range: [701, 800] },
  { id: 9, name: "Cielo Nocturno y Cosmovisión", range: [801, 900] },
  { id: 10, name: "Mitos Desmentidos y Paradojas", range: [901, 1000] }
];

const SECRETS = [
  {
    id: 1,
    block: 1,
    title: "Un día en Venus dura más que un año venusiano",
    body: "Venus gira tan lento sobre su propio eje que tarda 243 días terrestres en completar una vuelta, mientras que tarda 225 días en dar la vuelta al Sol.\nAdemás, gira al revés que casi todos los planetas: allí el Sol sale por el oeste y se oculta por el este."
  },
  {
    id: 101,
    block: 2,
    title: "Una cucharadita de estrella de neutrones pesa como una montaña",
    body: "Cuando una estrella gigante muere, su núcleo se aplasta tanto que los átomos pierden su espacio vacío.\nToda esa masa se comprime en una esfera del tamaño de una ciudad, creando la materia más densa del universo observable."
  },
  {
    id: 201,
    block: 3,
    title: "Cerca de un agujero negro el tiempo transcurre más despacio",
    body: "Según la relatividad general de Einstein, la gravedad intensa curva el tejido del espacio-tiempo.\nSi pudieras acercarte al horizonte de sucesos y regresar, habrían pasado solo horas para ti mientras en la Tierra habrían transcurrido décadas."
  },
  {
    id: 901,
    block: 10,
    title: "En el espacio sí hay gravedad: los astronautas flotan por caída libre",
    body: "A 400 kilómetros de altura la gravedad terrestre sigue siendo casi el 90 % de la del suelo.\nLos astronautas flotan porque la estación viaja a 28.000 km/h y cae continuamente alrededor de la Tierra sin tocarla."
  },
  {
    id: 921,
    block: 10,
    title: "El color real del Sol desde el espacio es blanco puro",
    body: "Dibujamos el Sol amarillo porque nuestra atmósfera dispersa parte de la luz azul hacia el cielo.\nUn astronauta fuera de la atmósfera ve el Sol deslumbrantemente blanco como la nieve pura."
  }
];

const DICTIONARY = [
  { theme: "Sistema Solar y Dinámica Orbital", term: "Afelio", def: "Punto de la órbita de un planeta, asteroide o cometa en el que se encuentra más alejado del Sol." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Asteroide", def: "Cuerpo rocoso o metálico más pequeño que un planeta que orbita alrededor del Sol, principalmente entre Marte y Júpiter." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Cinturón de Kuiper", def: "Región en forma de disco más allá de la órbita de Neptuno poblada por miles de cuerpos helados y planetas enanos como Plutón." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Cometa", def: "Cuerpo celeste compuesto de hielo, polvo y rocas que desarrolla una atmósfera difusa y una cola al acercarse al Sol." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Eclíptica", def: "Plano imaginario que contiene la órbita de la Tierra alrededor del Sol y por donde aparentan desplazarse el Sol y los planetas." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Equinoccio", def: "Momento del año en que el Sol se sitúa exactamente sobre el ecuador terrestre y el día y la noche duran lo mismo." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Excentricidad orbital", def: "Medida que indica cuánto se desvía una órbita de un círculo perfecto; una excentricidad de 0 corresponde a un círculo exacto." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Heliosfera", def: "Burbuja magnética gigantesca creada por el viento solar que envuelve y protege a todo el Sistema Solar." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Leyes de Kepler", def: "Tres leyes físicas que describen el movimiento de los planetas en órbitas elípticas alrededor del Sol." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Meteorito", def: "Fragmento de roca o metal procedente del espacio que sobrevive al paso por la atmósfera y alcanza la superficie terrestre." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Meteoro", def: "Destello luminoso producido cuando un meteoroide entra a gran velocidad en la atmósfera y se vaporiza por fricción." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Nube de Oort", def: "Enorme esfera teórica de billones de cometas helados situada en los límites exteriores de la influencia gravitacional del Sol." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Órbita geoestacionaria", def: "Órbita circular a 35.786 km sobre el ecuador donde un satélite tarda 24 horas en girar, pareciendo fijo sobre el suelo." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Perihelio", def: "Punto de la órbita de un cuerpo celeste en el que alcanza su máxima cercanía al Sol." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Planeta enano", def: "Cuerpo celeste que orbita el Sol y tiene forma esférica por su propia gravedad, pero no ha limpiado su vecindario orbital." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Precesión", def: "Bamboleo lento y cónico del eje de rotación de la Tierra que tarda unos 25.770 años en completar un ciclo." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Solsticio", def: "Momento del año en que el Sol alcanza su mayor declinación norte o sur, marcando el día más largo o la noche más larga." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Unidad Astronómica (UA)", def: "Distancia promedio entre la Tierra y el Sol, equivalente a unos 149,6 millones de kilómetros." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Viento solar", def: "Flujo continuo de partículas cargadas expulsadas desde la atmósfera superior del Sol a cientos de kilómetros por segundo." },
  { theme: "Estrellas y Evolución Estelar", term: "Brillo aparente", def: "Medida de qué tan brillante se ve un astro desde la Tierra, dependiendo de su luminosidad real y su distancia." },
  { theme: "Estrellas y Evolución Estelar", term: "Cefeida", def: "Estrella variable pulsante cuyo período de brillo permite calcular distancias exactas a otras galaxias." },
  { theme: "Estrellas y Evolución Estelar", term: "Diagrama Hertzsprung-Russell", def: "Gráfico fundamental de la astrofísica que clasifica las estrellas según su luminosidad y temperatura." },
  { theme: "Estrellas y Evolución Estelar", term: "Enana blanca", def: "Núcleo denso, caliente y del tamaño de la Tierra que queda tras la muerte de una estrella como nuestro Sol." },
  { theme: "Estrellas y Evolución Estelar", term: "Enana marrón", def: "Objeto subestelar demasiado masivo para ser planeta pero sin masa suficiente para sostener fusión nuclear estable." },
  { theme: "Estrellas y Evolución Estelar", term: "Enana roja", def: "Tipo de estrella más común y longeva del universo, pequeña y fría, capaz de brillar durante billones de años." },
  { theme: "Estrellas y Evolución Estelar", term: "Estrella binaria", def: "Sistema formado por dos estrellas ligadas gravitacionalmente que orbitan alrededor de un centro común." },
  { theme: "Estrellas y Evolución Estelar", term: "Estrella de neutrones", def: "Remanente ultradenso del núcleo de una estrella masiva tras explotar como supernova." },
  { theme: "Estrellas y Evolución Estelar", term: "Fusión nuclear", def: "Reacción en el interior de las estrellas donde núcleos ligeros como el hidrógeno se unen liberando energía." },
  { theme: "Estrellas y Evolución Estelar", term: "Gigante roja", def: "Fase tardía de una estrella cuando agota el hidrógeno de su núcleo y expande enormemente sus capas exteriores." },
  { theme: "Estrellas y Evolución Estelar", term: "Límite de Chandrasekhar", def: "Masa máxima que soporta una enana blanca (1,44 masas solares) antes de colapsar o estallar." },
  { theme: "Estrellas y Evolución Estelar", term: "Magnetar", def: "Estrella de neutrones joven dotada de un campo magnético billones de veces más potente que el terrestre." },
  { theme: "Estrellas y Evolución Estelar", term: "Nebulosa planetaria", def: "Envoltura brillante de gas ionizado expulsada por una estrella similar al Sol en su etapa final." },
  { theme: "Estrellas y Evolución Estelar", term: "Nucleosíntesis estelar", def: "Proceso mediante el cual las estrellas fabrican elementos químicos nuevos a partir de hidrógeno y helio." },
  { theme: "Estrellas y Evolución Estelar", term: "Protoestrella", def: "Nube de gas y polvo en contracción gravitacional antes de encender la fusión nuclear estable." },
  { theme: "Estrellas y Evolución Estelar", term: "Púlsar", def: "Estrella de neutrones que gira rápido y emite haces de radiación desde sus polos magnéticos como un faro." },
  { theme: "Estrellas y Evolución Estelar", term: "Secuencia principal", def: "Etapa más larga y estable de la vida de una estrella, en la que fusiona hidrógeno en helio." },
  { theme: "Estrellas y Evolución Estelar", term: "Supernova", def: "Explosión estelar cataclísmica que libera en días tanta energía como el Sol en toda su existencia." },

  { theme: "Agujeros Negros y Relatividad", term: "Agujero negro", def: "Región del espacio-tiempo con gravedad tan intensa que nada, ni siquiera la luz, puede escapar." },
  { theme: "Agujeros Negros y Relatividad", term: "Agujero negro supermasivo", def: "Agujero negro con millones o miles de millones de masas solares situado en el centro de casi toda galaxia." },
  { theme: "Agujeros Negros y Relatividad", term: "Chorro relativista", def: "Haz estrecho de plasma expulsado a velocidades cercanas a la luz desde los polos de un agujero negro activo." },
  { theme: "Agujeros Negros y Relatividad", term: "Dilatación del tiempo", def: "Efecto relativista por el cual el tiempo avanza más lento cerca de una gran masa o a alta velocidad." },
  { theme: "Agujeros Negros y Relatividad", term: "Disco de acreción", def: "Estructura giratoria de gas y polvo supercaliente que cae en espiral hacia un agujero negro." },
  { theme: "Agujeros Negros y Relatividad", term: "Espacio-tiempo", def: "Tejido de cuatro dimensiones (tres espaciales y una temporal) que se curva ante la masa y la energía." },
  { theme: "Agujeros Negros y Relatividad", term: "Espaguetificación", def: "Estiramiento vertical y compresión horizontal extremos que sufre un cuerpo al acercarse a un agujero negro." },
  { theme: "Agujeros Negros y Relatividad", term: "Horizonte de sucesos", def: "Frontera invisible alrededor de un agujero negro desde donde la velocidad de escape supera la de la luz." },
  { theme: "Agujeros Negros y Relatividad", term: "Lente gravitacional", def: "Desviación de la luz de objetos lejanos provocada por la gravedad de una galaxia o cúmulo masivo." },
  { theme: "Agujeros Negros y Relatividad", term: "Ondas gravitacionales", def: "Ondulaciones en el tejido del espacio-tiempo generadas por choques de agujeros negros o estrellas de neutrones." },
  { theme: "Agujeros Negros y Relatividad", term: "Radiación de Hawking", def: "Emisión térmica cuántica cerca del horizonte de sucesos que hace evaporarse lentamente a los agujeros negros." },
  { theme: "Agujeros Negros y Relatividad", term: "Relatividad General", def: "Teoría de Einstein (1915) que explica la gravedad como la curvatura del espacio-tiempo." },
  { theme: "Agujeros Negros y Relatividad", term: "Singularidad", def: "Punto teórico en el centro de un agujero negro donde la densidad y curvatura tienden al infinito." },

  { theme: "Galaxias y Cosmología", term: "Año luz", def: "Unidad de longitud equivalente a la distancia que recorre la luz en un año: 9,46 billones de kilómetros." },
  { theme: "Galaxias y Cosmología", term: "Big Bang", def: "Modelo cosmológico que describe la expansión del universo desde un estado ultradenso hace 13.800 millones de años." },
  { theme: "Galaxias y Cosmología", term: "Corrimiento al rojo", def: "Alargamiento de la luz hacia el rojo cuando una galaxia se aleja debido a la expansión del espacio." },
  { theme: "Galaxias y Cosmología", term: "Cuásar", def: "Núcleo galáctico ultraluminoso alimentado por un agujero negro supermasivo devorando gas." },
  { theme: "Galaxias y Cosmología", term: "Cúmulo globular", def: "Agrupación esférica muy densa de cientos de miles de estrellas antiguas orbitando una galaxia." },
  { theme: "Galaxias y Cosmología", term: "Energía oscura", def: "Componente misterioso (68 % del cosmos) que acelera la expansión del universo." },
  { theme: "Galaxias y Cosmología", term: "Fondo Cósmico de Microondas", def: "Radiación fósil del Big Bang emitida unos 380.000 años después del origen del universo." },
  { theme: "Galaxias y Cosmología", term: "Galaxia", def: "Sistema masivo de cientos de miles de millones de estrellas, gas, polvo y materia oscura unidos por gravedad." },
  { theme: "Galaxias y Cosmología", term: "Grupo Local", def: "Cúmulo de más de 50 galaxias al que pertenecen la Vía Láctea y Andrómeda." },
  { theme: "Galaxias y Cosmología", term: "Inflación cósmica", def: "Expansión exponencial ultrarrápida ocurrida en la primera fracción de segundo tras el Big Bang." },
  { theme: "Galaxias y Cosmología", term: "Materia oscura", def: "Materia invisible que no emite ni refleja luz pero representa el 85 % de toda la masa del universo." },
  { theme: "Galaxias y Cosmología", term: "Pársec", def: "Unidad de distancia astronómica equivalente a 3,26 años luz." },
  { theme: "Galaxias y Cosmología", term: "Telaraña cósmica", def: "Red a gran escala de filamentos de galaxias y materia oscura separados por grandes vacíos." },
  { theme: "Galaxias y Cosmología", term: "Vía Láctea", def: "Nuestra galaxia espiral barrada, hogar de entre 100.000 y 400.000 millones de estrellas." },

  { theme: "Exoplanetas y Astrobiología", term: "Acoplamiento de marea", def: "Sincronización por la cual un planeta o luna muestra siempre la misma cara al astro que orbita." },
  { theme: "Exoplanetas y Astrobiología", term: "Astrobiología", def: "Ciencia que estudia el origen, evolución, distribución y futuro de la vida en el universo." },
  { theme: "Exoplanetas y Astrobiología", term: "Biofirma", def: "Molécula o señal atmosférica cuya presencia sugiere actividad biológica presente o pasada." },
  { theme: "Exoplanetas y Astrobiología", term: "Ecuación de Drake", def: "Fórmula probabilística para estimar civilizaciones tecnológicas comunicativas en la galaxia." },
  { theme: "Exoplanetas y Astrobiología", term: "Exoplaneta", def: "Planeta situado fuera del Sistema Solar que orbita una estrella distinta al Sol." },
  { theme: "Exoplanetas y Astrobiología", term: "Extremófilo", def: "Organismo capaz de prosperar en condiciones extremas de temperatura, radiación, acidez o vacío." },
  { theme: "Exoplanetas y Astrobiología", term: "Júpiter caliente", def: "Gigante gaseoso similar a Júpiter que orbita muy cerca de su estrella a altísimas temperaturas." },
  { theme: "Exoplanetas y Astrobiología", term: "Método de tránsito", def: "Detección de exoplanetas midiendo la leve caída de brillo de una estrella cuando un planeta pasa delante." },
  { theme: "Exoplanetas y Astrobiología", term: "Planeta errante", def: "Planeta que vaga libremente por el espacio interestelar sin orbitar ninguna estrella." },
  { theme: "Exoplanetas y Astrobiología", term: "Supertierra", def: "Exoplaneta rocoso u oceánico con masa mayor que la Tierra pero menor que Neptuno." },
  { theme: "Exoplanetas y Astrobiología", term: "Zona de habitabilidad", def: "Franja alrededor de una estrella donde un planeta puede mantener agua líquida en superficie." },

  { theme: "Observación e Instrumentos", term: "Asterismo", def: "Figura reconocible de estrellas en el cielo que no es una constelación oficial, como el Cinturón de Orión." },
  { theme: "Observación e Instrumentos", term: "Cenit", def: "Punto más alto del cielo situado exactamente en la vertical sobre la cabeza del observador." },
  { theme: "Observación e Instrumentos", term: "Conjunción", def: "Acercamiento aparente en el cielo entre dos o más astros vistos desde la Tierra." },
  { theme: "Observación e Instrumentos", term: "Constelación", def: "Cada una de las 88 regiones oficiales en que se divide la esfera celeste." },
  { theme: "Observación e Instrumentos", term: "Contaminación lumínica", def: "Exceso de luz artificial nocturna que ilumina la atmósfera e impide ver las estrellas débiles." },
  { theme: "Observación e Instrumentos", term: "Espectroscopia", def: "Análisis de la luz descompuesta en colores para conocer composición química y velocidad de un astro." },
  { theme: "Observación e Instrumentos", term: "Luz infrarroja", def: "Radiación invisible de onda larga clave para atravesar polvo cósmico y observar galaxias lejanas." },
  { theme: "Observación e Instrumentos", term: "Óptica adaptativa", def: "Espejos deformables que corrigen en tiempo real la turbulencia atmosférica en grandes telescopios." },
  { theme: "Observación e Instrumentos", term: "Paralaje estelar", def: "Desplazamiento aparente de una estrella cercana visto desde dos puntos opuestos de la órbita terrestre." },
  { theme: "Observación e Instrumentos", term: "Radioastronomía", def: "Estudio del universo captando ondas de radio emitidas por astros mediante radiotelescopios." },
  { theme: "Observación e Instrumentos", term: "Telescopio reflector", def: "Telescopio que usa espejos curvos para recoger y enfocar la luz." },
  { theme: "Observación e Instrumentos", term: "Telescopio refractor", def: "Telescopio que utiliza lentes de vidrio para concentrar la luz y formar imagen." }
];

const QUIZ_QUESTIONS = [
  { q: "¿Por qué flotan los astronautas en la Estación Espacial?", options: ["No hay gravedad allí", "Están en caída libre constante", "El vacío empuja hacia arriba"], answer: 1, info: "A 400 km la gravedad es casi el 90 % de la terrestre; caen en órbita a 28.000 km/h." },
  { q: "¿De qué color es realmente el Sol visto desde el espacio?", options: ["Amarillo", "Naranja", "Blanco puro"], answer: 2, info: "El Sol emite luz equilibrada en todo el espectro; nuestra atmósfera dispersa el azul." },
  { q: "¿Qué mide exactamente un año luz?", options: ["Tiempo de giro solar", "Distancia que recorre la luz en un año", "Edad de una estrella"], answer: 1, info: "Equivale a 9,46 billones de kilómetros." },
  { q: "¿Cuál es el planeta más caliente del Sistema Solar?", options: ["Mercurio", "Venus", "Marte"], answer: 1, info: "Venus alcanza 465 °C por su densa atmósfera de dióxido de carbono." },
  { q: "¿Por qué la Estrella Polar guía hacia el norte?", options: ["Es la más brillante", "Está alineada con el eje de rotación norte", "Está muy cerca"], answer: 1, info: "Ocupa el puesto 48 en brillo, pero coincide casi con el polo norte celeste." },
  { q: "¿Qué pasa con el tiempo cerca de un agujero negro?", options: ["Avanza más rápido", "Transcurre más despacio", "Se detiene en todo el cosmos"], answer: 1, info: "La gravedad intensa curva el espacio-tiempo y dilata el tiempo." },
  { q: "¿Hacia dónde apunta siempre la cola de un cometa?", options: ["Detrás de su trayectoria", "En dirección opuesta al Sol", "Hacia la Tierra"], answer: 1, info: "La radiación y el viento solar empujan el gas y polvo hacia afuera del Sol." }
];

const CHALLENGES = [
  { id: "c1", title: "Reto Relámpago (60s)", desc: "Responde 5 preguntas antes de agotar el tiempo.", xp: 100 },
  { id: "c2", title: "Cazador de Mitos", desc: "Supera 5 preguntas sobre creencias espaciales.", xp: 150 },
  { id: "c3", title: "Desafío Experto", desc: "5 preguntas mixtas de todo el cosmos.", xp: 120 }
];
