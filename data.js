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

// Estructura base lista para que pegues las 1.000 curiosidades de tus Word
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
  { term: "Año luz", def: "Unidad de distancia (no de tiempo) que equivale a la distancia que recorre la luz en un año terrestre: unos 9,46 billones de kilómetros." },
  { term: "Agujero negro", def: "Región del espacio donde la gravedad es tan intensa que nada, ni siquiera la luz, puede escapar tras cruzar el horizonte de sucesos." },
  { term: "Big Bang", def: "Modelo cosmológico que explica cómo el universo se expandió y enfrió desde un estado ultradenso hace unos 13.800 millones de años." },
  { term: "Constelación", def: "Agrupación aparente de estrellas en el cielo nocturno que forman figuras vistas desde la Tierra, aunque estén a distancias muy distintas entre sí." },
  { term: "Enana blanca", def: "Núcleo denso y caliente que queda tras la muerte de una estrella de masa baja o media como nuestro Sol." },
  { term: "Estrella de neutrones", def: "Remanente ultradenso del núcleo de una estrella masiva tras explotar como supernova." },
  { term: "Exoplaneta", def: "Planeta que orbita alrededor de una estrella distinta de nuestro Sol." },
  { term: "Fusión nuclear", def: "Proceso en el núcleo de las estrellas donde átomos ligeros como el hidrógeno se unen bajo presiones extremas liberando energía." },
  { term: "Horizonte de sucesos", def: "Frontera invisible alrededor de un agujero negro a partir de la cual la velocidad de escape supera la velocidad de la luz." },
  { term: "Materia oscura", def: "Materia invisible que no emite ni refleja luz, pero cuya gravedad mantiene unidas a las galaxias." },
  { term: "Nebulosa", def: "Nube gigante de gas y polvo espacial donde nacen nuevas estrellas o quedan restos de estrellas muertas." },
  { term: "Supernova", def: "Explosión colosal que marca el final de la vida de una estrella muy masiva." },
  { term: "Unidad Astronómica (UA)", def: "Distancia promedio entre la Tierra y el Sol, equivalente a unos 150 millones de kilómetros." }
];

const QUIZ_QUESTIONS = [
  {
    q: "¿Por qué flotan los astronautas en la Estación Espacial Internacional?",
    options: ["Porque a 400 km ya no existe gravedad", "Porque están en caída libre constante alrededor de la Tierra", "Porque el vacío espacial empuja hacia arriba"],
    answer: 1,
    info: "A 400 km de altura la gravedad es casi el 90 % de la terrestre; flotan porque caen en órbita a 28.000 km/h."
  },
  {
    q: "¿De qué color es realmente el Sol visto desde fuera de la atmósfera?",
    options: ["Amarillo intenso", "Naranja rojizo", "Blanco puro"],
    answer: 2,
    info: "El Sol emite luz equilibrada en todo el espectro visible; nuestra atmósfera dispersa el azul y lo hace parecer amarillento."
  },
  {
    q: "¿Qué mide exactamente un año luz?",
    options: ["El tiempo que tarda el Sol en girar", "La distancia que recorre la luz en un año", "La edad de una estrella joven"],
    answer: 1,
    info: "Es una unidad de longitud equivalente a 9,46 billones de kilómetros."
  },
  {
    q: "¿Cuál es el planeta más caliente del Sistema Solar?",
    options: ["Mercurio", "Venus", "Marte"],
    answer: 1,
    info: "Venus alcanza 465 °C por su densa atmósfera de dióxido de carbono, superando a Mercurio."
  },
  {
    q: "¿Por qué la Estrella Polar se usa para orientarse en el norte?",
    options: ["Porque es la más brillante del cielo", "Porque está alineada con el eje de rotación norte de la Tierra", "Porque está más cerca que el Sol"],
    answer: 1,
    info: "Ocupa apenas el puesto 48 en brillo, pero coincide casi con el polo norte celeste actual."
  }
];

const CHALLENGES = [
  { id: "c1", title: "Reto Relámpago (60 segundos)", desc: "Responde 5 preguntas seguidas antes de que se acabe el tiempo.", xp: 100 },
  { id: "c2", title: "Cazador de Mitos", desc: "Distingue entre verdades científicas y mitos populares del espacio.", xp: 150 },
  { id: "c3", title: "Explorador de 10 Secretos", desc: "Lee y marca como aprendidas 10 tarjetas hoy.", xp: 80 }
];
