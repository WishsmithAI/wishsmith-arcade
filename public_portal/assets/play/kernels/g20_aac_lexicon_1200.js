// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// G20 Bilingual (EN / ES tú) Fitzgerald-Keyed AAC Lexicon (1,200+ Clean-Room Entries)
// Designed for inclusive educational play and calm general wellness communication.
// 100% clean-room MIT/Apache-2.0 data, Unicode glyphs, and inline SVG icon keys.
// Latin-American informal Spanish (tu) only; zero copyleft assets, zero external sockets.

export const FITZGERALD_CATEGORIES = Object.freeze({
  pronouns: Object.freeze({
    key: 'pronouns',
    en: 'Pronouns & People',
    es: 'Pronombres y Personas',
    fitzgeraldColor: 'yellow',
    bg: '#fef9c3',
    border: '#ca8a04',
    ink: '#713f12',
    icon: 'hands',
    baseHz: 392.0
  }),
  verbs: Object.freeze({
    key: 'verbs',
    en: 'Action Verbs',
    es: 'Verbos y Acciones',
    fitzgeraldColor: 'green',
    bg: '#dcfce7',
    border: '#16a34a',
    ink: '#14532d',
    icon: 'play',
    baseHz: 440.0
  }),
  descriptors: Object.freeze({
    key: 'descriptors',
    en: 'Descriptors',
    es: 'Descriptores',
    fitzgeraldColor: 'blue',
    bg: '#dbeafe',
    border: '#2563eb',
    ink: '#1e3a8a',
    icon: 'sparkle',
    baseHz: 493.88
  }),
  nouns_core: Object.freeze({
    key: 'nouns_core',
    en: 'Everyday Nouns',
    es: 'Objetos y Hogar',
    fitzgeraldColor: 'orange',
    bg: '#ffedd5',
    border: '#ea580c',
    ink: '#7c2d12',
    icon: 'cube',
    baseHz: 329.63
  }),
  nouns_nature_play: Object.freeze({
    key: 'nouns_nature_play',
    en: 'Nature & Play',
    es: 'Naturaleza y Juego',
    fitzgeraldColor: 'orange',
    bg: '#fed7aa',
    border: '#c2410c',
    ink: '#7c2d12',
    icon: 'sun',
    baseHz: 523.25
  }),
  social_feelings: Object.freeze({
    key: 'social_feelings',
    en: 'Social & Feelings',
    es: 'Social y Emociones',
    fitzgeraldColor: 'pink',
    bg: '#fce7f3',
    border: '#db2777',
    ink: '#831843',
    icon: 'heart',
    baseHz: 587.33
  }),
  questions_prepositions: Object.freeze({
    key: 'questions_prepositions',
    en: 'Questions & Places',
    es: 'Preguntas y Lugares',
    fitzgeraldColor: 'purple',
    bg: '#ede9fe',
    border: '#7c3aed',
    ink: '#4c1d95',
    icon: 'arrow',
    baseHz: 349.23
  }),
  stem_school: Object.freeze({
    key: 'stem_school',
    en: 'STEM & School',
    es: 'Ciencia y Escuela',
    fitzgeraldColor: 'teal',
    bg: '#ccfbf1',
    border: '#0d9488',
    ink: '#134e4a',
    icon: 'star',
    baseHz: 659.25
  })
});

export const FITZGERALD_CATEGORY_ORDER = Object.freeze([
  'pronouns',
  'verbs',
  'descriptors',
  'nouns_core',
  'nouns_nature_play',
  'social_feelings',
  'questions_prepositions',
  'stem_school'
]);

// Core-36 high-frequency quick bar (includes all 16 original G20 core word IDs first)
export const CORE_36_IDS = Object.freeze([
  'look', 'together', 'my_turn', 'your_turn', 'help', 'more', 'stop', 'calm',
  'go', 'build', 'fly', 'jump', 'happy', 'ready', 'all_done', 'celebrate',
  'i', 'you', 'we', 'want', 'need', 'like', 'play', 'make',
  'open', 'close', 'yes', 'no', 'please', 'thank_you', 'what', 'where',
  'who', 'here', 'big', 'little'
]);

const PENTATONIC_TONES = Object.freeze([
  261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99
]);

// Compact pipe-delimited bilingual tables: "en|es|glyph" or "en|es|glyph|explicitId|iconName|toneHz"
const RAW_CATEGORY_TABLES = Object.freeze({
  pronouns: `
I|Yo|🙋|i|hands|392
You|Tú|👉|you|arrow|440
We|Nosotros|🤝|we|hands|523.25
Me|A mí|🫶|me|heart|392
My|Mi|💛|my|star|440
Mine|Mío|⭐|mine|star|493.88
Your|Tu|🌟|your|star|440
Yours|Tuyo|✨|yours|sparkle|523.25
My turn|Mi turno|⭐|my_turn|star|523.25
Your turn|Tu turno|➡️|your_turn|arrow|587.33
Our turn|Nuestro turno|🔄|our_turn|hands|523.25
Us|A nosotros|🤗|us
Our|Nuestro|🏡|our
Ours|Nuestros|🏘️|ours
He|Él|🧑|he
Him|A él|👤|him
His|Su de él|🧢|his
She|Ella|👧|she
Her|A ella|🌷|her
Hers|Suyo de ella|🎀|hers
They|Ellos|👥|they
Them|A ellos|🧑‍🤝‍🧑|them
Their|Su de ellos|🎒|their
Theirs|Suyo de ellos|🪁|theirs
It|Eso|🔹|it
Its|Su suyo|🔸|its
This|Esto|👇|this
That|Eso de allá|👉|that
These|Estos|⬇️|these
Those|Esos|➡️|those
Myself|Yo mismo|🪞|myself
Yourself|Tú mismo|🪞|yourself
Himself|Él mismo|🧍|himself
Herself|Ella misma|🧍‍♀️|herself
Ourselves|Nosotros mismos|🤝|ourselves
Themselves|Ellos mismos|👥|themselves
Everyone|Todos|🌍|everyone
Everybody|Todas las personas|🫶|everybody
Someone|Alguien|👤|someone
Somebody|Alguna persona|🙋|somebody
Anyone|Cualquiera|👋|anyone
Anybody|Cualquier persona|🙂|anybody
No one|Nadie|⭕|no_one
Nobody|Ninguna persona|🚫|nobody
Everything|Todo|🌈|everything
Something|Algo|🎁|something
Anything|Cualquier cosa|✨|anything
Nothing|Nada|⚪|nothing
Both|Ambos|✌️|both
Each|Cada uno|1️⃣|each
All|Todo el grupo|🌐|all
Some|Algunos|🫧|some
None|Ninguno|0️⃣|none
Other|Otro|🔀|other
Another|Otro más|➕|another
Each other|Uno al otro|💞|each_other
Whoever|Quien sea|🌟|whoever
Whatever|Lo que sea|🎈|whatever
Friend|Amigo|😊|friend
Best friend|Mejor amigo|💖|best_friend
Buddy|Compañero|🤝|buddy
Partner|Pareja de juego|🧩|partner
Classmate|Compañero de clase|📚|classmate
Teammate|Compañero de equipo|⚽|teammate
Neighbor|Vecino|🏠|neighbor
Mom|Mamá|💛|mom
Dad|Papá|💙|dad
Parent|Madre o padre|🧡|parent
Grandma|Abuela|🌸|grandma
Grandpa|Abuelo|🌿|grandpa
Sister|Hermana|👧|sister
Brother|Hermano|👦|brother
Baby|Bebé|👶|baby
Aunt|Tía|🌼|aunt
Uncle|Tío|🍀|uncle
Cousin|Primo|😊|cousin
Teacher|Maestra|🍎|teacher
Helper|Ayudante|🛟|helper
Coach|Entrenador|🏅|coach
Librarian|Bibliotecaria|📖|librarian
Driver|Conductor|🚌|driver
Chef|Cocinero|👨‍🍳|chef
Artist|Artista|🎨|artist
Musician|Músico|🎵|musician
Scientist|Científico|🔬|scientist
Explorer|Explorador|🧭|explorer
Leader|Líder|🚩|leader
Guest|Invitado|🎉|guest
Child|Niño|🧒|child
Kid|Chico|😄|kid
Grownup|Adulto|🧑|grownup
Family|Familia|🏡|family
Team|Equipo|🏆|team
Group|Grupo|👥|group
People|Personas|🌐|people
Person|Persona|🙂|person
Caregiver|Cuidador|🫶|caregiver
Storyteller|Narrador|📖|storyteller
Builder|Constructor|🧱|builder
Gardener|Jardinero|🌱|gardener
`,

  verbs: `
Look!|¡Mira!|👁️|look|eye|392
Go!|¡Vamos!|▶️|go|play|523.25
Pause|Pausa|⏸️|stop|pause|261.63
Build|Construir|🧱|build|cube|392
Fly|Volar|🕊️|fly|wing|659.25
Jump|Saltar|🦘|jump|arc|587.33
Want|Quiero|🤲|want|heart|440
Need|Necesito|🫶|need|heart|392
Like|Me gusta|👍|like|heart|523.25
Play|Jugar|🎲|play|play|523.25
Make|Hacer|🛠️|make|cube|440
Open|Abrir|📂|open|play|493.88
Close|Cerrar|📁|close|pause|329.63
Love|Amar|❤️|love
Get|Conseguir|🙌|get
Give|Dar|🎁|give
Take|Tomar|✋|take
Put|Poner|📥|put
Turn|Girar|🔄|turn
Come|Venir|👋|come
See|Ver|👀|see
Hear|Escuchar|👂|hear
Listen|Poner atención|🎧|listen
Watch|Observar|🔭|watch
Feel|Sentir|💫|feel
Eat|Comer|🍽️|eat
Drink|Beber|🥤|drink
Sleep|Dormir|😴|sleep
Walk|Caminar|🚶|walk
Run|Correr|🏃|run
Sit|Sentarse|🪑|sit
Stand|Pararse|🧍|stand
Read|Leer|📖|read
Write|Escribir|✏️|write
Draw|Dibujar|🖍️|draw
Sing|Cantar|🎤|sing
Dance|Bailar|💃|dance
Hop|Brincar|🐇|hop
Skip|Saltar alegre|🎵|skip
Climb|Trepar|🧗|climb
Crawl|Gatear|🐛|crawl
Roll|Rodar|🛞|roll
Slide|Deslizarse|🛝|slide
Swing|Columpiarse|🪁|swing
Spin|Dar vueltas|🌀|spin
Stretch|Estirarse|🧘|stretch
Bend|Doblarse|↪️|bend
Reach|Alcanzar|🙋|reach
Kick|Patear|⚽|kick
Throw|Lanzar|🏀|throw
Catch|Atrapar|🧤|catch
Bounce|Rebotar|🏀|bounce
Push|Empujar|👐|push
Pull|Jalar|🪢|pull
Lift|Levantar|🏋️|lift
Carry|Cargar|🎒|carry
Hold|Sostener|🤲|hold
Drop|Soltar|💧|drop
Wave|Saludar con la mano|👋|wave
Clap|Aplaudir|👏|clap
Stomp|Pisar fuerte|🦶|stomp
Tiptoe|Caminar de puntitas|🤫|tiptoe
March|Marchar|🥁|march
Swim|Nadar|🏊|swim
Float|Flotar|🛟|float
Dive|Bucear|🤿|dive
Paddle|Remar|🛶|paddle
Glide|Planear|🪁|glide
Soar|Elevarse|🦅|soar
Land|Aterrizar|🛬|land
Ride|Montar|🚲|ride
Pedal|Pedalear|🚴|pedal
Steer|Conducir|🛞|steer
Skate|Patinar|🛼|skate
Sled|Deslizar en trineo|🛷|sled
Hike|Caminar en sendero|🥾|hike
Stroll|Pasear tranquilo|🌿|stroll
Explore|Explorar|🧭|explore
Wander|Recorrer|🗺️|wander
Follow|Seguir|👣|follow
Lead|Guiar|🔦|lead
Chase|Perseguir jugando|🏃|chase
Hide|Esconderse|🙈|hide
Seek|Buscar jugando|🔍|seek
Find|Encontrar|💡|find
Discover|Descubrir|✨|discover
Balance|Equilibrar|⚖️|balance
Lean|Inclinarse|↗️|lean
Twirl|Girar suave|🩰|twirl
Nod|Asentir|🙂|nod
Shake|Agitar|🫨|shake
Point|Señalar|👆|point
Tap|Tocar suave|👆|tap
Touch|Tocar|🤚|touch
Pat|Acariciar suave|🐾|pat
Hug|Abrazar|🤗|hug
Cuddle|Acurrucarse|🧸|cuddle
Rest|Descansar|🛋️|rest
Nap|Tomar siesta|💤|nap
Wake|Despertar|🌅|wake
Yawn|Bostezar|🥱|yawn
Breathe|Respirar|🌬️|breathe
Inhale|Inhalar|💨|inhale
Exhale|Exhalar|🍃|exhale
Blink|Parpadear|👁️|blink
Smile|Sonreír|😊|smile
Laugh|Reír|😄|laugh
Giggle|Reír bajito|🤭|giggle
Whisper|Susurrar|🤫|whisper
Hum|Tararear|🎶|hum
Whistle|Silbar|🐦|whistle
Say|Decir|💬|say
Tell|Contar|🗣️|tell
Ask|Preguntar|❓|ask
Answer|Responder|💡|answer
Talk|Hablar|🗨️|talk
Chat|Platicar|💬|chat
Speak|Expresar|🎙️|speak
Call|Llamar|📞|call
Greet|Saludar|👋|greet
Share|Compartir|🤝|share
Show|Mostrar|🖼️|show
Explain|Explicar|📋|explain
Describe|Describir|📝|describe
Notice|Notar|🔎|notice
Check|Revisar|✅|check
Choose|Elegir|☑️|choose
Pick|Escoger|🍓|pick
Decide|Decidir|🧭|decide
Think|Pensar|💭|think
Wonder|Preguntarse|🌌|wonder
Imagine|Imaginar|🦄|imagine
Dream|Soñar|🌙|dream
Remember|Recordar|🧠|remember
Forget|Olvidar|🌫️|forget
Know|Saber|📘|know
Learn|Aprender|🎓|learn
Study|Estudiar|📖|study
Practice|Practicar|🎯|practice
Try|Intentar|💪|try
Test|Probar|🧪|test
Solve|Resolver|🧩|solve
Count|Contar números|🔢|count
Measure|Medir|📏|measure
Compare|Comparar|⚖️|compare
Sort|Clasificar|🗂️|sort
Match|Emparejar|🃏|match
Plan|Planear|🗓️|plan
Predict|Predecir|🔮|predict
Guess|Adivinar|🎲|guess
Understand|Entender|💡|understand
Agree|Estar de acuerdo|🤝|agree
Change|Cambiar|🔁|change
Switch|Intercambiar|🔀|switch
Repeat|Repetir|🔂|repeat
Begin|Comenzar|🚩|begin
Start|Empezar|▶️|start
Continue|Continuar|⏭️|continue
Finish|Terminar|🏁|finish
Wait|Esperar|⏳|wait
Stay|Quedarse|🏡|stay
Leave|Salir|🚪|leave
Return|Regresar|↩️|return
Arrive|Llegar|📍|arrive
Visit|Visitar|🗺️|visit
Meet|Conocer|🤝|meet
Join|Unirse|➕|join
Invite|Invitar|💌|invite
Paint|Pintar|🖌️|paint
Color|Colorear|🖍️|color
Cut|Cortar|✂️|cut
Glue|Pegar|🧴|glue
Tape|Poner cinta|🩹|tape
Fold|Doblar|📄|fold
Stack|Apilar|🗼|stack
Connect|Conectar|🔗|connect
Snap|Encajar|🧩|snap
Mix|Mezclar|🥣|mix
Stir|Revolver|🥄|stir
Pour|Servir|🫗|pour
Scoop|Sacar con cuchara|🍨|scoop
Bake|Hornear|🧁|bake
Cook|Cocinar|🍳|cook
Chop|Picar|🥕|chop
Peel|Pelar|🍌|peel
Taste|Probar sabor|😋|taste
Smell|Oler|🌸|smell
Bite|Morder|🍎|bite
Chew|Masticar|🥨|chew
Swallow|Tragar|💧|swallow
Wash|Lavar|🧼|wash
Rinse|Enjuagar|🚿|rinse
Dry|Secar|🧻|dry
Brush|Cepillar|🪥|brush
Comb|Peinar|💇|comb
Dress|Vestirse|👕|dress
Wear|Usar ropa|🧥|wear
Zip|Subir cierre|🧥|zip
Button|Abotonar|👔|button
Tie|Amarrar|👟|tie
Untie|Desamarrar|🪢|untie
Pack|Empacar|🎒|pack
Unpack|Desempacar|📦|unpack
Clean|Limpiar|🧹|clean
Wipe|Limpiar con paño|🧽|wipe
Sweep|Barrer|🧹|sweep
Tidy|Ordenar|🧺|tidy
Organize|Organizar|🗃️|organize
Fix|Arreglar|🔧|fix
Repair|Reparar|🛠️|repair
Craft|Crear manualidad|🎨|craft
Sculpt|Esculpir|🏺|sculpt
Carve|Tallar|🪵|carve
Weave|Tejer|🧶|weave
Sew|Coser|🧵|sew
Knit|Tejer con aguja|🧣|knit
Plant|Plantar|🌱|plant
Water plants|Regar plantas|🚿|water_plants
Dig|Cavar|⛏️|dig
Harvest|Cosechar|🌾|harvest
Grow|Crecer|🌿|grow
Bloom|Florecer|🌺|bloom
Shine|Brillar|☀️|shine
Glow|Resplandecer|🏮|glow
Sparkle|Centellear|✨|sparkle
Ripple|Ondular|🌊|ripple
Splash|Salpicar|💦|splash
Drip|Gotear|💧|drip
Melt|Derretir|🫠|melt
Freeze|Congelar|🧊|freeze
Warm up|Calentar|🔥|warm_up
Cool down|Enfriar|❄️|cool_down
Collect|Coleccionar|🧺|collect
Gather|Reunir|🍂|gather
Save|Guardar|💾|save
Keep|Conservar|📦|keep
Bring|Traer|🛍️|bring
Send|Enviar|✉️|send
Pass|Pasar|🤲|pass
Trade|Intercambiar cartas|🃏|trade
Borrow|Pedir prestado|📚|borrow
Lend|Prestar|🤝|lend
Buy|Comprar|🛒|buy
Pay|Pagar|🪙|pay
Cheer|Animar|📣|cheer
Strum|Rasguear|🎸|strum
Drum|Tocar tambor|🥁|drum
Tune|Afinar|🎻|tune
Record|Grabar|🎙️|record
Zoom|Acercar|🔍|zoom
Scroll|Desplazar|📜|scroll
Click|Hacer clic|🖱️|click
Swipe|Deslizar dedo|👆|swipe
Press|Presionar|🔘|press
Drag|Arrastrar|✊|drag
Type|Teclear|⌨️|type
Search|Buscar|🔎|search
Print|Imprimir|🖨️|print
Lock|Cerrar con llave|🔒|lock
Unlock|Abrir con llave|🔓|unlock
Knock|Tocar la puerta|🚪|knock
Ring|Tocar campana|🔔|ring
Turn on|Encender|💡|turn_on
Turn off|Apagar|🌑|turn_off
Wrap|Envolver|🎁|wrap
Unwrap|Desenvolver|🎀|unwrap
Fill|Llenar|🪣|fill
Cover|Cubrir|☂️|cover
Uncover|Descubrir tapa|🎩|uncover
Protect|Proteger|🛡️|protect
Care|Cuidar|💚|care
Feed|Alimentar|🥣|feed
Pet|Acariciar mascota|🐶|pet
Rescue|Rescatar|🛟|rescue
Encourage|Alentar|🌟|encourage
Thank|Agradecer|🙏|thank
Apologize|Disculparse|💐|apologize
Forgive|Perdonar|🕊️|forgive
Win|Ganar|🏆|win
Succeed|Lograrlo|🎯|succeed
Work|Trabajar|💼|work
Cooperate|Cooperar|🤝|cooperate
Create|Crear|🎨|create
Design|Diseñar|📐|design
Invent|Inventar|💡|invent
Decorate|Decorar|🎊|decorate
Sketch|Bocetar|✏️|sketch
Trace|Trazar|🖊️|trace
Stamp|Sellar|🔖|stamp
`,

  descriptors: `
More|Más|➕|more|plus|493.88
Ready|Listo|✅|ready|check|440
All done|Terminé|🌙|all_done|moon|349.23
Big|Grande|🐘|big|sparkle|392
Little|Pequeño|🐣|little|sparkle|523.25
Small|Chico|🐭|small
Large|Amplio|🏔️|large
Tiny|Diminuto|🐞|tiny
Huge|Enorme|🐋|huge
Giant|Gigante|🦕|giant
Medium|Mediano|⚖️|medium
Tall|Alto|🦒|tall
Short|Corto|📏|short
Long|Largo|🐍|long
Wide|Ancho|↔️|wide
Narrow|Angosto|↕️|narrow
Thick|Grueso|🪵|thick
Thin|Delgado|📄|thin
Deep|Profundo|🌊|deep
Shallow|Poco profundo|🏖️|shallow
High|Elevado|☁️|high
Low|Bajo|🌿|low
Heavy|Pesado|🪨|heavy
Light weight|Ligero|🪶|light_weight
Fast|Rápido|⚡|fast
Slow|Lento|🐢|slow
Quick|Veloz|💨|quick
Gentle|Suave y amable|🕊️|gentle
Soft|Blando|☁️|soft
Hard|Duro|🪨|hard
Smooth|Liso|🪨|smooth
Rough|Áspero|🧱|rough
Bumpy|Rugoso|⛰️|bumpy
Fuzzy|Peludito|🍑|fuzzy
Fluffy|Esponjoso|🐑|fluffy
Silky|Sedoso|🎀|silky
Sticky|Pegajoso|🍯|sticky
Slippery|Resbaloso|🧊|slippery
Wet|Mojado|💧|wet
Dry|Seco|☀️|dry_adj
Damp|Húmedo|🌫️|damp
Warm|Tibio|☀️|warm
Hot|Caliente|🔥|hot
Cool|Fresco|🍃|cool
Cold|Frío|❄️|cold
Chilly|Fresquito|🧥|chilly
Cozy|Acogedor|🛋️|cozy
Comfy|Cómodo|🛏️|comfy
Bright|Brillante|🌟|bright
Dim|Tenue|🕯️|dim
Dark|Oscuro|🌑|dark
Sunny|Soleado|☀️|sunny
Cloudy|Nublado|☁️|cloudy
Rainy|Lluvioso|🌧️|rainy
Windy|Ventoso|💨|windy
Snowy|Nevado|🌨️|snowy
Foggy|Con neblina|🌫️|foggy
Clear|Despejado|🌤️|clear_adj
Quiet|Silencioso|🤫|quiet
Loud|Fuerte de sonido|📢|loud
Noisy|Ruidoso|🥁|noisy
Silent|En silencio|🔇|silent
Musical|Musical|🎼|musical
Sweet|Dulce|🍓|sweet
Sour|Ácido|🍋|sour
Salty|Salado|🥨|salty
Spicy|Picoso|🌶️|spicy
Savory|Sabroso|🍲|savory
Crunchy|Crujiente|🥕|crunchy
Chewy|Masticable|🥯|chewy
Juicy|Jugoso|🍉|juicy
Fresh|Fresco y nuevo|🥗|fresh
Ripe|Maduro|🍌|ripe
Yummy|Rico|😋|yummy
Tasty|Delicioso|🍰|tasty
Clean|Limpio|✨|clean_adj
Messy|Desordenado|🎨|messy
Neat|Prolijo|📐|neat
Orderly|Ordenado|🗂️|orderly
Dirty|Sucio|🐾|dirty
Muddy|Lodoso|🥾|muddy
Dusty|Polvoriento|🧹|dusty
Shiny|Reluciente|💎|shiny
Sparkly|Chispeante|✨|sparkly
Glossy|Brilloso|🫧|glossy
Matte|Mate|🎨|matte
Colorful|Colorido|🎨|colorful
Multicolored|Multicolor|🎈|multicolored
Plain|Sencillo|⬜|plain
Striped|A rayas|🦓|striped
Spotted|Con manchas|🐆|spotted
Checkered|A cuadros|🏁|checkered
Dotted|Con puntitos|🐞|dotted
Red|Rojo|🔴|red
Orange color|Anaranjado|🟠|orange_color
Yellow|Amarillo|🟡|yellow
Green|Verde|🟢|green
Blue|Azul|🔵|blue
Purple|Morado|🟣|purple
Pink|Rosa|🩷|pink
Brown|Café|🟤|brown
Black|Negro|⚫|black
White|Blanco|⚪|white
Gray|Gris|🩶|gray
Gold|Dorado|🥇|gold
Silver|Plateado|🥈|silver
Teal|Verde azulado|🩵|teal
Turquoise|Turquesa|🌊|turquoise
Coral pink|Color coral|🪸|coral_pink
Lavender|Lavanda|🪻|lavender
Mint|Menta|🌿|mint
Peach color|Durazno claro|🍑|peach_color
Indigo|Índigo|🌌|indigo
Violet|Violeta|🪻|violet
Navy|Azul marino|⚓|navy
Amber|Ámbar|🍯|amber
Emerald|Esmeralda|💚|emerald
Crimson|Carmesí|🌺|crimson
Ivory|Marfil|🐚|ivory
Beige|Beige|🏖️|beige
Round|Redondo|⭕|round
Square|Cuadrado|🟦|square
Triangular|Triangular|🔺|triangular
Rectangular|Rectangular|▭|rectangular
Oval|Ovalado|🥚|oval
Flat|Plano|🥞|flat
Curved|Curvo|🌙|curved
Straight|Recto|📏|straight
Bent|Doblado|↪️|bent
Pointed|Puntiagudo|⛰️|pointed
Spiral|En espiral|🐚|spiral
Hollow|Hueco|🥥|hollow
Solid|Sólido|🧱|solid
Transparent|Transparente|🫧|transparent
Symmetrical|Simétrico|🦋|symmetrical
Less|Menos|➖|less
Enough|Suficiente|👌|enough
Extra|Extra|➕|extra
Many|Muchos|✨|many
Few|Pocos|🫧|few
Several|Varios|🔢|several
Full|Lleno|🫙|full
Empty|Vacío|🥛|empty
Half|Mitad|🌗|half
Whole|Entero|🌕|whole
Single|Uno solo|1️⃣|single
Double|Doble|2️⃣|double
Triple|Triple|3️⃣|triple
New|Nuevo|🆕|new_adj
Old|Viejo|🕰️|old
Young|Joven|🌱|young
Ancient|Antiguo|🏛️|ancient
Modern|Moderno|🚀|modern
Finished|Terminado|🏁|finished
Broken|Roto|🩹|broken
Fixed|Arreglado|🔧|fixed
Open wide|Abierto|🔓|open_wide
Closed|Cerrado|🔒|closed
Locked|Con seguro|🔐|locked
Safe|Seguro|🛡️|safe
Steady|Estable|🪨|steady
Balanced|Equilibrado|⚖️|balanced
Strong|Fuerte|💪|strong
Sturdy|Resistente|🌳|sturdy
Fragile|Frágil|🫧|fragile
Flexible|Flexible|🌿|flexible
Stretchy|Elástico|🪢|stretchy
Bouncy|Rebotador|🏀|bouncy
Good|Bueno|👍|good
Great|Genial|🌟|great
Awesome|Increíble|🎉|awesome
Wonderful|Maravilloso|🌈|wonderful
Amazing|Asombroso|✨|amazing
Nice|Agradable|😊|nice
Kind|Amable|💛|kind
Friendly|Amistoso|🐶|friendly
Helpful|Servicial|🤝|helpful
Fair|Justo|⚖️|fair
Honest|Honesto|💎|honest
Brave|Valiente|🦁|brave
Curious|Curioso|🦊|curious
Creative|Creativo|🎨|creative
Clever|Ingenioso|🦉|clever
Smart|Inteligente|🧠|smart
Funny|Divertido|😄|funny
Silly|Chistoso|🤪|silly
Playful|Juguetón|🐱|playful
Favorite|Favorito|⭐|favorite
Special|Especial|🌟|special
Unique|Único|❄️|unique
Different|Diferente|🔀|different
Same|Igual|🟰|same
Similar|Parecido|👯|similar
Opposite|Opuesto|🔄|opposite
Easy|Fácil|👌|easy
Tricky|Un poco difícil|🧩|tricky
Challenging|Retador|🏔️|challenging
Simple|Simple|⚪|simple
Real|Real|🌍|real
Pretend|De mentiritas|🎭|pretend
Awake|Despierto|👀|awake
Sleepy|Con sueño|😴|sleepy
Hungry|Con hambre|🍽️|hungry
Thirsty|Con sed|💧|thirsty
Early|Temprano|🌅|early
Late|Tarde|🌇|late
Busy|Ocupado|🐝|busy
Free time|Libre|🕊️|free_time
`,

  nouns_core: `
Water|Agua|💧|water
Milk|Leche|🥛|milk
Juice|Jugo|🧃|juice
Tea|Té|🍵|tea
Cocoa|Chocolate caliente|☕|cocoa
Smoothie|Licuado|🥤|smoothie
Apple|Manzana|🍎|apple
Banana|Plátano|🍌|banana
Orange|Naranja|🍊|orange
Grape|Uva|🍇|grape
Strawberry|Fresa|🍓|strawberry
Blueberry|Arándano|🫐|blueberry
Raspberry|Frambuesa|🍓|raspberry
Watermelon|Sandía|🍉|watermelon
Melon|Melón|🍈|melon
Pineapple|Piña|🍍|pineapple
Mango|Mango|🥭|mango
Peach|Durazno|🍑|peach
Pear|Pera|🍐|pear
Cherry|Cereza|🍒|cherry
Lemon|Limón amarillo|🍋|lemon
Lime|Limón verde|🍋‍🟩|lime
Avocado|Aguacate|🥑|avocado
Coconut|Coco|🥥|coconut
Carrot|Zanahoria|🥕|carrot
Broccoli|Brócoli|🥦|broccoli
Corn|Elote|🌽|corn
Pea|Chícharo|🫛|pea
Bean|Frijol|🫘|bean
Potato|Papa|🥔|potato
Tomato|Tomate|🍅|tomato
Cucumber|Pepino|🥒|cucumber
Lettuce|Lechuga|🥬|lettuce
Spinach|Espinaca|🌿|spinach
Bell pepper|Pimiento|🫑|bell_pepper
Onion|Cebolla|🧅|onion
Pumpkin|Calabaza|🎃|pumpkin
Bread|Pan|🍞|bread
Toast|Pan tostado|🍞|toast
Sandwich|Sándwich|🥪|sandwich
Rice|Arroz|🍚|rice
Pasta|Pasta|🍝|pasta
Noodle|Fideo|🍜|noodle
Soup|Sopa|🍲|soup
Salad|Ensalada|🥗|salad
Pizza|Pizza|🍕|pizza
Taco|Taco|🌮|taco
Quesadilla|Quesadilla|🫓|quesadilla
Tortilla|Tortilla|🫓|tortilla
Egg|Huevo|🥚|egg
Cheese|Queso|🧀|cheese
Yogurt|Yogur|🥣|yogurt
Butter|Mantequilla|🧈|butter
Cereal|Cereal|🥣|cereal
Oatmeal|Avena|🥣|oatmeal
Pancake|Hotcake|🥞|pancake
Waffle|Wafle|🧇|waffle
Muffin|Panquecito|🧁|muffin
Cookie|Galleta|🍪|cookie
Cracker|Galleta salada|🍘|cracker
Pretzel|Pretzel|🥨|pretzel
Popcorn|Palomitas|🍿|popcorn
Cake|Pastel|🎂|cake
Pie|Pay|🥧|pie
Honey|Miel|🍯|honey
Jam|Mermelada|🍓|jam
Snack|Merienda|🥨|snack
Breakfast|Desayuno|🌅|breakfast
Lunch|Almuerzo|🥪|lunch
Dinner|Cena|🍽️|dinner
Picnic|Día de campo|🧺|picnic
Home|Hogar|🏡|home
House|Casa|🏠|house
Room|Cuarto|🚪|room
Bedroom|Recámara|🛏️|bedroom
Kitchen|Cocina|🍳|kitchen
Bathroom|Baño|🛁|bathroom
Living room|Sala|🛋️|living_room
Yard|Patio|🌳|yard
Porch|Porche|🏡|porch
Window|Ventana|🪟|window
Door|Puerta|🚪|door
Roof|Techo|🏠|roof
Floor|Piso|🪵|floor
Wall|Pared|🧱|wall
Stairs|Escaleras|🪜|stairs
Bed|Cama|🛏️|bed
Pillow|Almohada|🛏️|pillow
Blanket|Cobija|🧶|blanket
Quilt|Colcha|🪡|quilt
Chair|Silla|🪑|chair
Table|Mesa|🪵|table
Desk|Escritorio|🖥️|desk
Sofa|Sofá|🛋️|sofa
Shelf|Estante|📚|shelf
Lamp|Lámpara|💡|lamp
Clock|Reloj|🕰️|clock
Mirror|Espejo|🪞|mirror
Rug|Tapete|🧶|rug
Curtain|Cortina|🪟|curtain
Closet|Clóset|👕|closet
Drawer|Cajón|🗄️|drawer
Sink|Lavabo|🚰|sink
Bathtub|Tina|🛁|bathtub
Shower|Regadera|🚿|shower
Towel|Toalla|🧺|towel
Soap|Jabón|🧼|soap
Toothbrush|Cepillo de dientes|🪥|toothbrush
Cup|Taza|☕|cup
Mug|Tarro|🍵|mug
Glass|Vaso|🥛|glass
Plate|Plato|🍽️|plate
Bowl|Tazón|🥣|bowl
Spoon|Cuchara|🥄|spoon
Fork|Tenedor|🍴|fork
Napkin|Servilleta|🧻|napkin
Pot|Olla|🍲|pot
Pan|Sartén|🍳|pan
Oven|Horno|🔥|oven
Fridge|Refrigerador|🧊|fridge
Shirt|Camisa|👕|shirt
Sweater|Suéter|🧶|sweater
Hoodie|Sudadera|🧥|hoodie
Jacket|Chamarra|🧥|jacket
Coat|Abrigo|🧥|coat
Pants|Pantalón|👖|pants
Shorts|Short|🩳|shorts
Skirt|Falda|👗|skirt
Dress|Vestido|👗|dress
Socks|Calcetines|🧦|socks
Shoes|Zapatos|👟|shoes
Boots|Botas|🥾|boots
Sandals|Sandalias|🩴|sandals
Slippers|Pantuflas|🥿|slippers
Hat|Sombrero|👒|hat
Cap|Gorra|🧢|cap
Beanie|Gorro tejido|🧶|beanie
Scarf|Bufanda|🧣|scarf
Gloves|Guantes|🧤|gloves
Mittens|Manoplas|🧤|mittens
Pajamas|Pijama|🌙|pajamas
Swimsuit|Traje de baño|🩱|swimsuit
Raincoat|Impermeable|☔|raincoat
Backpack|Mochila|🎒|backpack
Pocket|Bolsillo|👖|pocket
Zipper|Cierre|🧥|zipper
Glasses|Lentes|👓|glasses
Umbrella|Paraguas|☂️|umbrella
Headphones|Audífonos|🎧|headphones
Head|Cabeza|🙂|head
Hair|Cabello|💇|hair
Face|Cara|😊|face
Eye|Ojo|👁️|eye
Ear|Oreja|👂|ear
Nose|Nariz|👃|nose
Mouth|Boca|👄|mouth
Tooth|Diente|🦷|tooth
Chin|Barbilla|🙂|chin
Cheek|Mejilla|😊|cheek
Neck|Cuello|🦒|neck
Shoulder|Hombro|💪|shoulder
Arm|Brazo|💪|arm
Elbow|Codo|💪|elbow
Wrist|Muñeca|⌚|wrist
Hand|Mano|✋|hand
Finger|Dedo|👆|finger
Thumb|Pulgar|👍|thumb
Chest|Pecho|❤️|chest
Back|Espalda|🧍|back
Belly|Panza|😊|belly
Leg|Pierna|🦵|leg
Knee|Rodilla|🦵|knee
Ankle|Tobillo|🦶|ankle
Foot|Pie|🦶|foot
Toe|Dedo del pie|🦶|toe
Heart|Corazón|❤️|heart
Car|Carro|🚗|car
Bus|Autobús|🚌|bus
Train|Tren|🚂|train
Subway|Metro|🚇|subway
Tram|Tranvía|🚋|tram
Bicycle|Bicicleta|🚲|bicycle
Tricycle|Triciclo|🚲|tricycle
Scooter|Patín del diablo|🛴|scooter
Truck|Camión|🚚|truck
Van|Camioneta|🚐|van
Boat|Bote|⛵|boat
Ship|Barco|🚢|ship
Sailboat|Velero|⛵|sailboat
Canoe|Canoa|🛶|canoe
Kayak|Kayak|🛶|kayak
Ferry|Ferri|⛴️|ferry
Airplane|Avión|✈️|airplane
Glider|Planeador|🪁|glider
Helicopter|Helicóptero|🚁|helicopter
Rocket|Cohete|🚀|rocket
Balloon|Globo|🎈|balloon
Wheel|Rueda|🛞|wheel
Road|Camino|🛣️|road
Street|Calle|🚦|street
Bridge|Puente|🌉|bridge
Tunnel|Túnel|🚇|tunnel
Sidewalk|Banqueta|🚶|sidewalk
Crosswalk|Cruce peatonal|🚸|crosswalk
Park|Parque|🏞️|park
Playground|Área de juegos|🛝|playground
Library|Biblioteca|📚|library
School|Escuela|🏫|school
Classroom|Salón de clases|🍎|classroom
Museum|Museo|🏛️|museum
Aquarium|Acuario|🐠|aquarium
Zoo|Zoológico|🦁|zoo
Garden|Jardín|🌷|garden
Farm|Granja|🚜|farm
Store|Tienda|🏪|store
Market|Mercado|🧺|market
Bakery|Panadería|🥐|bakery
Cafe|Cafetería|☕|cafe
Station|Estación|🚉|station
Harbor|Puerto|⚓|harbor
Lighthouse|Faro|🗼|lighthouse
Town|Pueblo|🏘️|town
City|Ciudad|🏙️|city
Village|Aldea|🏡|village
Camp|Campamento|⛺|camp
Cabin|Cabaña|🛖|cabin
`,

  nouns_nature_play: `
Sea turtle|Tortuga marina|🐢|sea_turtle
Dolphin|Delfín|🐬|dolphin
Whale|Ballena|🐋|whale
Seal|Foca|🦭|seal
Otter|Nutria|🦦|otter
Penguin|Pingüino|🐧|penguin
Octopus|Pulpo|🐙|octopus
Jellyfish|Medusa|🪼|jellyfish
Starfish|Estrella de mar|⭐|starfish
Crab|Cangrejo|🦀|crab
Lobster|Langosta|🦞|lobster
Shrimp|Camarón|🦐|shrimp
Clam|Almeja|🐚|clam
Oyster|Ostra|🦪|oyster
Snail|Caracol|🐌|snail
Fish|Pez|🐟|fish
Clownfish|Pez payaso|🐠|clownfish
Seahorse|Caballito de mar|🐴|seahorse
Stingray|Mantarraya|🌊|stingray
Manatee|Manatí|🌊|manatee
Pelican|Pelícano|🐦|pelican
Seagull|Gaviota|🕊️|seagull
Puffin|Frailecillo|🐧|puffin
Coral|Coral marino|🪸|coral
Anemone|Anémona|🌺|anemone
Kelp|Alga marina|🌿|kelp
Seaweed|Alga de mar|🌿|seaweed
Shell|Concha|🐚|shell
Conch|Caracola|🐚|conch
Pearl|Perla|🫧|pearl
Tidepool|Poza de marea|🌊|tidepool
Lagoon|Laguna|🏝️|lagoon
Reef|Arrecife|🪸|reef
Cove|Caleta|🏖️|cove
Atoll|Atolón|🏝️|atoll
Dog|Perro|🐶|dog
Puppy|Cachorro|🐶|puppy
Cat|Gato|🐱|cat
Kitten|Gatito|🐱|kitten
Rabbit|Conejo|🐰|rabbit
Bunny|Conejito|🐇|bunny
Hamster|Hámster|🐹|hamster
Guinea pig|Cuyo|🐹|guinea_pig
Horse|Caballo|🐴|horse
Pony|Poni|🐴|pony
Cow|Vaca|🐮|cow
Calf|Becerro|🐮|calf
Sheep|Oveja|🐑|sheep
Lamb|Cordero|🐑|lamb
Goat|Cabra|🐐|goat
Pig|Cerdo|🐷|pig
Chicken|Gallina|🐔|chicken
Duck|Pato|🦆|duck
Duckling|Patito|🐥|duckling
Goose|Ganso|🪿|goose
Turkey|Pavo|🦃|turkey
Rooster|Gallo|🐓|rooster
Owl|Búho|🦉|owl
Eagle|Águila|🦅|eagle
Hawk|Halcón|🦅|hawk
Robin|Petirrojo|🐦|robin
Sparrow|Gorrión|🐦|sparrow
Cardinal|Cardenal|🐦|cardinal
Hummingbird|Colibrí|🐦|hummingbird
Parrot|Loro|🦜|parrot
Flamingo|Flamenco|🦩|flamingo
Swan|Cisne|🦢|swan
Peacock|Pavo real|🦚|peacock
Fox|Zorro|🦊|fox
Wolf|Lobo|🐺|wolf
Bear|Oso|🐻|bear
Panda|Panda|🐼|panda
Koala|Koala|🐨|koala
Kangaroo|Canguro|🦘|kangaroo
Deer|Venado|🦌|deer
Moose|Alce|🫎|moose
Elk|Ciervo|🦌|elk
Squirrel|Ardilla|🐿️|squirrel
Chipmunk|Ardilla rayada|🐿️|chipmunk
Hedgehog|Erizo|🦔|hedgehog
Raccoon|Mapache|🦝|raccoon
Badger|Tejón|🦡|badger
Beaver|Castor|🦫|beaver
Frog|Rana|🐸|frog
Tadpole|Renacuajo|🐸|tadpole
Toad|Sapo|🐸|toad
Lizard|Lagartija|🦎|lizard
Gecko|Geco|🦎|gecko
Iguana|Iguana|🦎|iguana
Chameleon|Camaleón|🦎|chameleon
Tortoise|Tortuga de tierra|🐢|tortoise
Elephant|Elefante|🐘|elephant
Giraffe|Jirafa|🦒|giraffe
Zebra|Cebra|🦓|zebra
Lion|León|🦁|lion
Tiger|Tigre|🐯|tiger
Cheetah|Guepardo|🐆|cheetah
Monkey|Mono|🐒|monkey
Gorilla|Gorila|🦍|gorilla
Hippo|Hipopótamo|🦛|hippo
Rhino|Rinoceronte|🦏|rhino
Camel|Camello|🐪|camel
Llama|Llama|🦙|llama
Alpaca|Alpaca|🦙|alpaca
Butterfly|Mariposa|🦋|butterfly
Caterpillar|Oruga|🐛|caterpillar
Ladybug|Catarina|🐞|ladybug
Firefly|Luciérnaga|✨|firefly
Dragonfly|Libélula|🪰|dragonfly
Bee|Abeja|🐝|bee
Bumblebee|Abejorro|🐝|bumblebee
Ant|Hormiga|🐜|ant
Cricket|Grillo|🦗|cricket
Grasshopper|Saltamontes|🦗|grasshopper
Beetle|Escarabajo|🪲|beetle
Spider|Araña|🕷️|spider
Worm|Lombriz|🪱|worm
Sun|Sol|☀️|sun
Moon|Luna|🌙|moon
Star|Estrella|⭐|star
Cloud|Nube|☁️|cloud
Rainbow|Arcoíris|🌈|rainbow
Sunshine|Luz del sol|☀️|sunshine
Moonlight|Luz de luna|🌙|moonlight
Starlight|Luz de estrella|✨|starlight
Sky|Cielo|🌌|sky
Breeze|Brisa|🍃|breeze
Wind|Viento|💨|wind
Rain|Lluvia|🌧️|rain
Raindrop|Gota de lluvia|💧|raindrop
Puddle|Charco|💦|puddle
Snow|Nieve|❄️|snow
Snowflake|Copo de nieve|❄️|snowflake
Ice|Hielo|🧊|ice
Icicle|Carámbano|🧊|icicle
Frost|Escarcha|❄️|frost
Fog|Niebla|🌫️|fog
Mist|Bruma|🌫️|mist
Dew|Rocío|💧|dew
Thunder|Trueno|🌩️|thunder
Lightning|Relámpago|⚡|lightning
Storm|Tormenta|⛈️|storm
Season|Estación del año|🗓️|season
Spring|Primavera|🌸|spring
Summer|Verano|☀️|summer
Autumn|Otoño|🍂|autumn
Winter|Invierno|❄️|winter
Sunrise|Amanecer|🌅|sunrise
Sunset|Atardecer|🌇|sunset
Twilight|Crepúsculo|🌆|twilight
Morning|Mañana|🌅|morning
Afternoon|Tarde|☀️|afternoon
Evening|Anochecer|🌆|evening
Night|Noche|🌃|night
Ocean|Océano|🌊|ocean
Sea|Mar|🌊|sea
Beach|Playa|🏖️|beach
Sand|Arena|🏖️|sand
Dune|Duna|🏜️|dune
Shore|Orilla|🌊|shore
Island|Isla|🏝️|island
River|Río|🏞️|river
Stream|Arroyo|💧|stream
Creek|Riachuelo|🌿|creek
Waterfall|Cascada|🏞️|waterfall
Lake|Lago|🏞️|lake
Pond|Estanque|🪷|pond
Mountain|Montaña|🏔️|mountain
Hill|Colina|⛰️|hill
Valley|Valle|🏞️|valley
Canyon|Cañón|🏜️|canyon
Meadow|Pradera|🌼|meadow
Prairie|Llanura|🌾|prairie
Forest|Bosque|🌲|forest
Woods|Arboleda|🌳|woods
Jungle|Selva|🌴|jungle
Desert|Desierto|🏜️|desert
Cave|Cueva|🪨|cave
Cliff|Acantilado|⛰️|cliff
Volcano|Volcán|🌋|volcano
Rock|Roca|🪨|rock
Stone|Piedra|🪨|stone
Pebble|Piedrita|⚪|pebble
Cairn|Torre de piedras|🪨|cairn
Boulder|Roca grande|🪨|boulder
Soil|Tierra|🌱|soil
Mud|Lodo|🟤|mud
Clay|Arcilla|🏺|clay
Tree|Árbol|🌳|tree
Willow|Sauce|🌿|willow
Oak|Roble|🌳|oak
Pine|Pino|🌲|pine
Palm|Palmera|🌴|palm
Branch|Rama|🌿|branch
Twig|Ramita|🪵|twig
Bark|Corteza|🪵|bark
Leaf|Hoja|🍃|leaf
Root|Raíz|🌱|root
Seed|Semilla|🌱|seed
Acorn|Bellota|🌰|acorn
Pinecone|Piña de pino|🌲|pinecone
Flower|Flor|🌸|flower
Daisy|Margarita|🌼|daisy
Rose|Rosa flor|🌹|rose
Sunflower|Girasol|🌻|sunflower
Tulip|Tulipán|🌷|tulip
Lily|Lirio|🪷|lily
Clover|Trébol|🍀|clover
Moss|Musgo|🌿|moss
Fern|Helecho|🌿|fern
Grass|Pasto|🌱|grass
Bush|Arbusto|🌿|bush
Vine|Enredadera|🌿|vine
Mushroom|Hongo|🍄|mushroom
Toy|Juguete|🧸|toy
Ball|Pelota|⚽|ball
Marble|Canica|🔮|marble
Block|Bloque|🧱|block
Puzzle|Rompecabezas|🧩|puzzle
Kite|Cometa|🪁|kite
Pinwheel|Rehilete|🎡|pinwheel
Bubble|Burbuja|🫧|bubble
Chalk|Gis|🖍️|chalk
Crayon|Crayola|🖍️|crayon
Marker|Plumón|🖊️|marker
Paintbrush|Pincel|🖌️|paintbrush
Easel|Caballete|🎨|easel
Canvas|Lienzo|🖼️|canvas
Origami|Origami|🦢|origami
Play dough|Plastilina|🎨|play_dough
Bead|Cuenta de collar|📿|bead
Ribbon|Listón|🎀|ribbon
Yarn|Estambre|🧶|yarn
Sticker|Calcomanía|⭐|sticker
Stamp pad|Sello de tinta|🔖|stamp_pad
Puppet|Títere|🧦|puppet
Doll|Muñeca|🪆|doll
Plushie|Peluche|🧸|plushie
Teddy|Osito de peluche|🧸|teddy
Castle|Castillo|🏰|castle
Fort|Fuerte de cobijas|⛺|fort
Tent|Tienda de campaña|⛺|tent
Lantern|Farol|🏮|lantern
Compass|Brújula|🧭|compass
Map|Mapa|🗺️|map
Treasure|Tesoro|💎|treasure
Binoculars|Binoculares|🔭|binoculars
Magnifier|Lupa|🔍|magnifier
Sandcastle|Castillo de arena|🏰|sandcastle
Bucket|Cubeta|🪣|bucket
Shovel|Pala|⛏️|shovel
Seesaw|Sube y baja|⚖️|seesaw
Sandbox|Arenero|🏖️|sandbox
Trampoline|Trampolín|🤸|trampoline
Hopscotch|Avioncito|🔢|hopscotch
Jump rope|Cuerda para saltar|🪢|jump_rope
Hula hoop|Aro hula|⭕|hula_hoop
Frisbee|Disco volador|🥏|frisbee
Board game|Juego de mesa|🎲|board_game
Card game|Juego de cartas|🃏|card_game
Dice|Dados|🎲|dice
Domino|Dominó|🁢|domino
Piano|Piano|🎹|piano
Marimba|Marimba|🎵|marimba
Xylophone|Xilófono|🎶|xylophone
Windchime|Campanas de viento|🎐|windchime
Guitar|Guitarra|🎸|guitar
Ukulele|Ukelele|🪕|ukulele
Flute|Flauta|🪈|flute
Tambourine|Pandereta|🥁|tambourine
Shaker|Maraca|🪇|shaker
Bell|Campana|🔔|bell
Melody|Melodía|🎵|melody
Rhythm|Ritmo|🥁|rhythm
Song|Canción|🎶|song
Story|Historia|📖|story
Adventure|Aventura|🧭|adventure
Quest|Misión de juego|🗺️|quest
Beacon|Faro guía|🔦|beacon
`,

  social_feelings: `
Together|Juntos|🤝|together|hands|440
Help please|Ayuda por favor|🫶|help|heart|329.63
Quiet sound|Sonido suave|🌊|calm|wave|293.66
Happy|Feliz|☀️|happy|sun|659.25
We did it!|¡Lo logramos!|✨|celebrate|sparkle|783.99
Yes|Sí|✅|yes|check|523.25
No|No|⭕|no|pause|293.66
Please|Por favor|🙏|please|heart|440
Thank you|Gracias|💛|thank_you|heart|587.33
Hello|Hola|👋|hello
Hi|Hola amigo|😊|hi
Good morning|Buenos días|🌅|good_morning
Good afternoon|Buenas tardes|☀️|good_afternoon
Good evening|Buenas noches al llegar|🌆|good_evening
Good night|Buenas noches a dormir|🌙|good_night
Goodbye|Adiós|👋|goodbye
Bye|Hasta luego|🌟|bye
See you soon|Nos vemos pronto|🌈|see_you_soon
Welcome|¡Bienvenido!|🎉|welcome
Thanks|Muchas gracias|💐|thanks
You are welcome|De nada|😊|you_are_welcome
Excuse me|Con permiso|🙋|excuse_me
Sorry|Lo siento|💙|sorry
No problem|No hay problema|👌|no_problem
Okay|Está bien|👍|okay
Sure|Claro que sí|✅|sure
Of course|Por supuesto|🌟|of_course
Maybe|Tal vez|🤔|maybe
Not yet|Todavía no|⏳|not_yet
Wait a moment|Espera un momento|✋|wait_a_moment
Just a second|Un segundito|⏱️|just_a_second
Come with me|Ven conmigo|🤝|come_with_me
Follow me|Sígueme|👣|follow_me
Show me|Muéstrame|👀|show_me
Tell me|Cuéntame|💬|tell_me
Watch this|Mira esto|✨|watch_this
Let us play|Vamos a jugar|🎲|let_us_play
Let us share|Vamos a compartir|🤝|let_us_share
Let us try|Vamos a intentar|💪|let_us_try
Let us rest|Vamos a descansar|🛋️|let_us_rest
Good job|¡Buen trabajo!|🌟|good_job
Well done|¡Muy bien hecho!|🏅|well_done
Way to go|¡Así se hace!|🎉|way_to_go
Hooray|¡Hurra!|🎊|hooray
Yay|¡Sí, genial!|✨|yay
Bravo|¡Bravo!|👏|bravo
Nice work|Qué bonito trabajo|🎨|nice_work
High five|¡Choca esos cinco!|🙌|high_five
Fist bump|¡Choca el puño!|👊|fist_bump
I love you|Te quiero mucho|❤️|i_love_you
I like this|Esto me gusta|💛|i_like_this
Need a break|Necesito una pausa|🍃|need_a_break
Take a breath|Respira profundo|🌬️|take_a_breath
Slow down|Más despacio|🐢|slow_down
Too loud|Muy fuerte el sonido|🔇|too_loud
Too bright|Muy brillante|🕶️|too_bright
Just right|Así está perfecto|👌|just_right
All better|Ya me siento mejor|🌈|all_better
Feeling safe|Me siento seguro|🛡️|feeling_safe
Feeling cozy|Me siento a gusto|🧸|feeling_cozy
Need space|Necesito espacio|🌿|need_space
Want a hug|Quiero un abrazo|🤗|want_a_hug
Can I join|¿Puedo unirme?|🙋|can_i_join
Want to play|¿Quieres jugar?|🎲|want_to_play
Tell me more|Cuéntame más|👂|tell_me_more
I am listening|Te estoy escuchando|🎧|i_am_listening
I am ready|Ya estoy listo|✅|i_am_ready
I am finished|Ya terminé|🏁|i_am_finished
One more time|Una vez más|🔁|one_more_time
Try again|Intentar de nuevo|🌱|try_again
Joyful|Alegre|😄|joyful
Glad|Contento|😊|glad
Cheerful|Animado|🌻|cheerful
Excited|Emocionado|🎉|excited
Proud|Orgulloso|🏆|proud
Grateful|Agradecido|🙏|grateful
Thankful|Con gratitud|💛|thankful
Hopeful|Esperanzado|🌅|hopeful
Peaceful|En paz|🕊️|peaceful
Relaxed|Relajado|🌊|relaxed
Serene|Sereno|🪷|serene
Content|Satisfecho|😌|content
Comfortable|A gusto|🛋️|comfortable
Confident|Seguro de mí|⭐|confident
Amazed|Asombrado|🤩|amazed
Surprised|Sorprendido|😮|surprised
Delighted|Encantado|✨|delighted
Inspired|Inspirado|💡|inspired
Gleeful|Radiante|🌞|gleeful
Loving|Cariñoso|💖|loving
Caring|Atento y amable|🫶|caring
Tender|Tierno|🌸|tender
Sad|Triste|💙|sad
Lonely|Solito|🌧️|lonely
Disappointed|Desanimado|☁️|disappointed
Worried|Preocupado|🫧|worried
Nervous|Nervioso|🌬️|nervous
Shy|Tímido|🙈|shy
Unsure|Indeciso|🤔|unsure
Confused|Confundido|❓|confused
Frustrated|Frustrado|😤|frustrated
Upset|Molesto|⛈️|upset
Grumpy|De mal humor|🐻|grumpy
Mad|Enojado|🌋|mad
Angry|Muy enojado|🔥|angry
Bored|Aburrido|🥱|bored
Tired|Cansado|😴|tired
Exhausted|Agotado|🛌|exhausted
Overwhelmed|Abrumado|🌊|overwhelmed
Startled|Sobresaltado|⚡|startled
Scared|Asustado|🛡️|scared
Afraid|Con miedo|🌙|afraid
Giggly|Risueño|🤭|giggly
Goofy|Ocurrente|😜|goofy
Determined|Decidido|🎯|determined
Focused|Concentrado|🔍|focused
Patient|Paciente|🐢|patient
Mindful|Presente y atento|🪷|mindful
Grounded|Tranquilo y firme|🌳|grounded
Refreshed|Renovado|💧|refreshed
Energized|Con energía|⚡|energized
Rested|Descansado|☀️|rested
Included|Incluido|🤝|included
Welcomed|Bien recibido|🏡|welcomed
Appreciated|Valorado|🌟|appreciated
Understood|Comprendido|💬|understood
Supported|Apoyado|🫶|supported
Calm inside|Calma por dentro|🌊|calm_inside
`,

  questions_prepositions: `
What|¿Qué?|❓|what|arrow|392
Where|¿Dónde?|📍|where|arrow|440
Who|¿Quién?|👤|who|hands|493.88
Here|Aquí|👇|here|arrow|523.25
When|¿Cuándo?|🕒|when
Why|¿Por qué?|💭|why
How|¿Cómo?|🧭|how
Which|¿Cuál?|🔀|which
Whose|¿De quién?|🏷️|whose
How many|¿Cuántos?|🔢|how_many
How much|¿Cuánto?|⚖️|how_much
How long|¿Cuánto tiempo?|⏳|how_long
How far|¿Qué tan lejos?|📏|how_far
What is that|¿Qué es eso?|🔎|what_is_that
Where is it|¿Dónde está?|🗺️|where_is_it
Who is there|¿Quién está ahí?|🚪|who_is_there
Can I|¿Puedo yo?|🙋|can_i
Can you|¿Puedes tú?|🤝|can_you
Can we|¿Podemos nosotros?|🌟|can_we
May I|¿Me das permiso?|🙏|may_i
Could you|¿Podrías tú?|💛|could_you
Would you|¿Te gustaría?|😊|would_you
Do you want|¿Quieres tú?|🎁|do_you_want
Is it ready|¿Ya está listo?|✅|is_it_ready
And|Y|➕|and
Or|O|🔀|or
But|Pero|↩️|but
Because|Porque|💡|because
So|Así que|➡️|so
If|Si condicional|🌱|if_word
While|Mientras|🔄|while
Until|Hasta que|🏁|until
Unless|A menos que|🚧|unless
Although|Aunque|🌉|although
Since|Desde que|📆|since
Than|Que comparativo|⚖️|than
Also|También|➕|also
Too|Además|✨|too
Either|Cualquiera de dos|↔️|either
Neither|Ninguno de dos|🚫|neither
Instead|En lugar de|🔄|instead
However|Sin embargo|↪️|however
Actually|De hecho|💬|actually
Really|De verdad|❗|really
Very|Muy|🌟|very
Quite|Bastante|👌|quite
Almost|Casi|🤏|almost
Nearly|Cerca de|📍|nearly
Already|Ya|✅|already
Still|Todavía|⏳|still
Yet|Aún|⌛|yet
Again|Otra vez|🔁|again
Always|Siempre|♾️|always
Usually|Usualmente|📅|usually
Often|A menudo|🔄|often
Sometimes|A veces|🌦️|sometimes
Rarely|Rara vez|🌙|rarely
Never|Nunca|⭕|never
Ever|Alguna vez|✨|ever
Only|Solo|1️⃣|only
Just|Justo|🎯|just
Even|Incluso|➕|even
Maybe later|Quizás después|🕒|maybe_later
There|Allá|👉|there
Everywhere|En todas partes|🌍|everywhere
Somewhere|En algún lugar|🗺️|somewhere
Anywhere|En cualquier lugar|🧭|anywhere
Nowhere|En ningún lugar|⭕|nowhere
In|En|📥|in_prep
Inside|Adentro|🏠|inside
Into|Hacia adentro|⤵️|into
Out|Afuera|📤|out
Outside|Al aire libre|🌳|outside
On|Sobre|⬆️|on
Onto|Encima de|⤴️|onto
Off|Fuera de|⬇️|off
Over|Por encima|🌈|over
Above|Arriba de|⬆️|above
Under|Debajo|⬇️|under
Underneath|Por debajo|🪨|underneath
Below|Abajo de|📉|below
Beneath|Bajo|🌊|beneath
Beside|Al lado|↔️|beside
Next to|Junto a|🤝|next_to
Near|Cerca|📍|near
Close by|Muy cerca|🏡|close_by
Far|Lejos|🏔️|far
Away|Lejos de aquí|✈️|away
Between|Entre dos|↔️|between
Among|Entre varios|🌲|among
Around|Alrededor|🔄|around
Through|A través de|🚇|through
Across|Al otro lado|🌉|across
Along|A lo largo|🛤️|along
Past|Pasando|⏭️|past
Beyond|Más allá|🌌|beyond
Behind|Detrás|⬅️|behind
In front|Enfrente|➡️|in_front
Toward|Hacia|🧭|toward
From|Desde|🛫|from
To|Hacia destino|🛬|to
With|Con|🤝|with
Without|Sin|⭕|without
About|Acerca de|💬|about
For|Para|🎁|for_prep
Of|De|🔗|of_prep
By|Por|🚶|by_prep
Up|Arriba|⬆️|up
Upward|Hacia arriba|🚀|upward
Down|Abajo|⬇️|down
Downward|Hacia abajo|🪂|downward
Left|Izquierda|⬅️|left
Right|Derecha|➡️|right
Forward|Adelante|⏫|forward
Backward|Atrás|⏬|backward
North|Norte|🧭|north
South|Sur|🧭|south
East|Este|🌅|east
West|Oeste|🌇|west
Center|Centro|🎯|center
Edge|Orilla borde|📐|edge
Corner|Esquina|📐|corner
Top|Cima|🏔️|top
Bottom|Fondo|🌊|bottom
Side|Lado|↔️|side
Now|Ahora|⚡|now
Later|Más tarde|🕒|later
Soon|Pronto|🌅|soon
Today|Hoy|📅|today
Tomorrow|Mañana siguiente|☀️|tomorrow
Yesterday|Ayer|🕰️|yesterday
First|Primero|1️⃣|first
Second|Segundo|2️⃣|second
Third|Tercero|3️⃣|third
Next|Siguiente|⏭️|next
Then|Luego|➡️|then
After|Después|⏩|after
Before|Antes|⏪|before
During|Durante|⏳|during
Finally|Finalmente|🏁|finally
`,

  stem_school: `
Zero|Cero|0️⃣|zero
One|Uno|1️⃣|one
Two|Dos|2️⃣|two
Three|Tres|3️⃣|three
Four|Cuatro|4️⃣|four
Five|Cinco|5️⃣|five
Six|Seis|6️⃣|six
Seven|Siete|7️⃣|seven
Eight|Ocho|8️⃣|eight
Nine|Nueve|9️⃣|nine
Ten|Diez|🔟|ten
Eleven|Once|🔢|eleven
Twelve|Doce|🔢|twelve
Twenty|Veinte|🔢|twenty
Fifty|Cincuenta|🔢|fifty
Hundred|Cien|💯|hundred
Thousand|Mil|🔢|thousand
Number|Número|🔢|number
Digit|Dígito|🔢|digit
Plus|Más signo|➕|plus
Minus|Menos signo|➖|minus
Equals|Igual a|🟰|equals
Add|Sumar|➕|add
Subtract|Restar|➖|subtract
Multiply|Multiplicar|✖️|multiply
Divide|Dividir|➗|divide
Fraction|Fracción|🍕|fraction
Quarter|Un cuarto|🥧|quarter
Percent|Por ciento|📊|percent
Sum|Suma|➕|sum
Total|Total|🧮|total
Pattern|Patrón|🔷|pattern
Sequence|Secuencia|🔗|sequence
Graph|Gráfica|📈|graph
Chart|Tabla|📊|chart
Angle|Ángulo|📐|angle
Circle|Círculo|⭕|circle
Triangle|Triángulo|🔺|triangle
Rectangle|Rectángulo|🟦|rectangle
Hexagon|Hexágono|⬡|hexagon
Cube|Cubo|🧊|cube
Sphere|Esfera|🔮|sphere
Cylinder|Cilindro|🥫|cylinder
Cone|Cono|🍦|cone
Pyramid|Pirámide|🔺|pyramid
Prism|Prisma|🌈|prism
Symmetry|Simetría|🦋|symmetry
Grid|Cuadrícula|⊞|grid
Ruler|Regla|📏|ruler
Scale|Balanza|⚖️|scale
Planet|Planeta|🪐|planet
Earth|Tierra planeta|🌍|earth
Mercury|Mercurio|🪨|mercury
Venus|Venus|🟡|venus
Mars|Marte|🔴|mars
Jupiter|Júpiter|🟠|jupiter
Saturn|Saturno|🪐|saturn
Uranus|Urano|🩵|uranus
Neptune|Neptuno|🔵|neptune
Galaxy|Galaxia|🌌|galaxy
Nebula|Nebulosa|✨|nebula
Comet|Cometa espacial|☄️|comet
Meteor|Meteoro|🌠|meteor
Asteroid|Asteroide|🪨|asteroid
Orbit|Órbita|🛸|orbit
Gravity|Gravedad|🍎|gravity
Eclipse|Eclipse|🌑|eclipse
Telescope|Telescopio|🔭|telescope
Astronaut|Astronauta|👩‍🚀|astronaut
Satellite|Satélite|🛰️|satellite
Capsule|Cápsula|🚀|capsule
Energy|Energía|⚡|energy
Solar|Energía solar|☀️|solar
Magnet|Imán|🧲|magnet
Battery|Batería|🔋|battery
Circuit|Circuito|💡|circuit
Wire|Cable|🔌|wire
Power switch|Interruptor|🔘|power_switch
Motor|Motor|⚙️|motor
Gear|Engrane|⚙️|gear
Lever|Palanca|⚖️|lever
Pulley|Polea|🪢|pulley
Ramp|Rampa|📐|ramp
Spring coil|Resorte|🌀|spring_coil
Atom|Átomo|⚛️|atom
Molecule|Molécula|🧪|molecule
Crystal|Cristal|💎|crystal
Mineral|Mineral|🪨|mineral
Fossil|Fósil|🦴|fossil
Dinosaur|Dinosaurio|🦕|dinosaur
Tyrannosaurus|Tiranosaurio|🦖|tyrannosaurus
Triceratops|Triceratops|🦕|triceratops
Stegosaurus|Estegosaurio|🦕|stegosaurus
Pteranodon|Pteranodón|🦅|pteranodon
Habitat|Hábitat|🌿|habitat
Ecosystem|Ecosistema|🌍|ecosystem
Food web|Red alimentaria|🍃|food_web
Pollen|Polen|🌼|pollen
Nectar|Néctar|🍯|nectar
Photosynthesis|Fotosíntesis|🌱|photosynthesis
Oxygen|Oxígeno|💨|oxygen
Carbon|Carbono|🫧|carbon
Vapor|Vapor|☁️|vapor
Evaporation|Evaporación|☀️|evaporation
Condensation|Condensación|💧|condensation
Thermometer|Termómetro|🌡️|thermometer
Microscope|Microscopio|🔬|microscope
Beaker|Vaso de laboratorio|🧪|beaker
Flask|Matraz|⚗️|flask
Funnel|Embudo|🧪|funnel
Experiment|Experimento|🔬|experiment
Hypothesis|Hipótesis|💭|hypothesis
Observation|Observación|👁️|observation
Discovery|Descubrimiento|🌟|discovery
Book|Libro|📖|book
Notebook|Cuaderno|📓|notebook
Journal|Diario|📔|journal
Page|Página|📄|page
Chapter|Capítulo|📑|chapter
Letter|Letra|🔤|letter
Word|Palabra|💬|word
Sentence|Oración|📝|sentence
Paragraph|Párrafo|📄|paragraph
Alphabet|Alfabeto|🔤|alphabet
Vowel|Vocal|🅰️|vowel
Syllable|Sílaba|🎵|syllable
Rhyme|Rima|🎶|rhyme
Poem|Poema|📜|poem
Fable|Fábula|🦊|fable
Dictionary|Diccionario|📘|dictionary
Atlas|Atlas|🗺️|atlas
Globe|Globo terráqueo|🌍|globe
Chalkboard|Pizarrón|🏫|chalkboard
Whiteboard|Pizarrón blanco|📝|whiteboard
Pencil|Lápiz|✏️|pencil
Pen|Pluma|🖊️|pen
Eraser|Borrador|🧽|eraser
Sharpener|Sacapuntas|✏️|sharpener
Scissors|Tijeras|✂️|scissors
Folder|Carpeta|📁|folder
Binder|Carpeta de argollas|📒|binder
Paper|Papel|📄|paper
Cardboard|Cartón|📦|cardboard
Clipboard|Tabla con clip|📋|clipboard
Reading lamp|Lámpara de lectura|💡|reading_lamp
Calendar|Calendario|📅|calendar
Schedule|Horario|🗓️|schedule
Checklist|Lista de pasos|☑️|checklist
Lesson|Lección|🎓|lesson
Project|Proyecto|🛠️|project
Workshop|Taller|🧰|workshop
Studio|Estudio creativo|🎨|studio
Lab|Laboratorio|🔬|lab
Computer|Computadora|💻|computer
Tablet|Tableta|📱|tablet
Keyboard|Teclado|⌨️|keyboard
Screen|Pantalla|🖥️|screen
Computer mouse|Ratón de computadora|🖱️|computer_mouse
Speaker|Bocina|🔊|speaker
Microphone|Micrófono|🎤|microphone
Camera|Cámara|📷|camera
Sensor|Sensor|📡|sensor
Robot|Robot|🤖|robot
Code|Código|💻|code
Algorithm|Algoritmo|🧩|algorithm
Loop|Bucle|🔁|loop
Variable|Variable|📦|variable
Function|Función|⚙️|function
Pixel|Píxel|🟪|pixel
Shader|Sombreador|✨|shader
Mesh|Malla 3D|🕸️|mesh
Blueprint|Plano técnico|📐|blueprint
Prototype|Prototipo|🛠️|prototype
Invention|Invención|💡|invention
Idea|Idea|💡|idea
Solution|Solución|✅|solution
`
});

function slugifyId(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function normalizeSearchText(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[¡!¿?.,;:()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

let cachedLexicon = null;
let cachedById = null;
let cachedCounts = null;

function buildLexiconOnce() {
  if (cachedLexicon) return cachedLexicon;
  const coreSet = new Set(CORE_36_IDS);
  const entries = [];
  const byId = new Map();
  const seenEn = new Set();
  const counts = {};

  let globalIdx = 0;
  for (const catKey of FITZGERALD_CATEGORY_ORDER) {
    const catMeta = FITZGERALD_CATEGORIES[catKey];
    const raw = RAW_CATEGORY_TABLES[catKey] || '';
    const lines = raw.split(/\r?\n/);
    let catCount = 0;

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      const parts = line.split('|');
      const en = (parts[0] || '').trim();
      const es = (parts[1] || '').trim();
      if (!en || !es) continue;

      const glyph = (parts[2] || '✨').trim();
      let id = (parts[3] || '').trim() || slugifyId(en);
      if (byId.has(id)) {
        id = `${id}_${catKey}`;
      }
      if (byId.has(id)) continue;

      const enNorm = normalizeSearchText(en);
      if (seenEn.has(enNorm)) continue;
      seenEn.add(enNorm);

      const icon = (parts[4] || catMeta.icon).trim();
      const toneHz = parts[5]
        ? Number(parts[5])
        : PENTATONIC_TONES[(globalIdx + catCount) % PENTATONIC_TONES.length];

      const entry = Object.freeze({
        id,
        en,
        es,
        category: catKey,
        color: catMeta.fitzgeraldColor,
        bg: catMeta.bg,
        border: catMeta.border,
        ink: catMeta.ink,
        glyph,
        icon,
        toneHz,
        isCore36: coreSet.has(id),
        _searchEn: enNorm,
        _searchEs: normalizeSearchText(es)
      });

      entries.push(entry);
      byId.set(id, entry);
      catCount++;
      globalIdx++;
    }
    counts[catKey] = catCount;
  }

  cachedLexicon = Object.freeze(entries);
  cachedById = byId;
  cachedCounts = Object.freeze(counts);
  return cachedLexicon;
}

const INITIAL_LEXICON = buildLexiconOnce();

export const AAC_LEXICON_COUNT = INITIAL_LEXICON.length;

export function getAacLexicon() {
  return buildLexiconOnce();
}

export function getAacEntryById(id) {
  buildLexiconOnce();
  return cachedById.get(String(id || '')) || null;
}

export function getAacCategoryCounts() {
  buildLexiconOnce();
  return cachedCounts;
}

export function getCore36Entries() {
  buildLexiconOnce();
  const out = [];
  for (const id of CORE_36_IDS) {
    const item = cachedById.get(id);
    if (item) out.push(item);
  }
  return out;
}

/**
 * Accent-insensitive bilingual search over all 1,200+ Fitzgerald AAC entries.
 * @param {string} [query=''] Search query in EN or ES
 * @param {string} [category='all'] 'all' | 'core36' | any FITZGERALD_CATEGORIES key
 * @param {string} [lang='both'] 'en' | 'es' | 'both'
 */
export function searchAacLexicon(query = '', category = 'all', lang = 'both') {
  const all = buildLexiconOnce();
  const cat = String(category || 'all').toLowerCase();
  const q = normalizeSearchText(query);
  const modeLang = lang === 'en' || lang === 'es' ? lang : 'both';

  let pool = all;
  if (cat === 'core36') {
    pool = getCore36Entries();
  } else if (cat !== 'all' && FITZGERALD_CATEGORIES[cat]) {
    pool = all.filter((e) => e.category === cat);
  }

  if (!q) return pool;

  const starts = [];
  const contains = [];
  for (const e of pool) {
    const hayEn = e._searchEn;
    const hayEs = e._searchEs;
    const matchEn = modeLang !== 'es' && hayEn.includes(q);
    const matchEs = modeLang !== 'en' && hayEs.includes(q);
    const crossMatch = !matchEn && !matchEs && (hayEn.includes(q) || hayEs.includes(q));
    if (matchEn || matchEs || crossMatch) {
      if (hayEn.startsWith(q) || hayEs.startsWith(q)) starts.push(e);
      else contains.push(e);
    }
  }
  return starts.concat(contains);
}

/**
 * Builds a clean bilingual sentence strip from an array of entry IDs or entry objects.
 * @param {Array<string|object>} ids
 * @param {'en'|'es'} [lang='en']
 */
export function buildSentenceStrip(ids = [], lang = 'en') {
  buildLexiconOnce();
  const activeLang = lang === 'es' ? 'es' : 'en';
  const entries = [];
  const resolvedIds = [];

  for (const raw of Array.isArray(ids) ? ids : []) {
    const entry = typeof raw === 'string' ? cachedById.get(raw) : (raw && raw.id ? cachedById.get(raw.id) || raw : null);
    if (entry) {
      entries.push(entry);
      resolvedIds.push(entry.id);
    }
  }

  const tokens = entries.map((e) => (activeLang === 'es' ? e.es : e.en));
  return {
    ids: resolvedIds,
    entries,
    lang: activeLang,
    wordCount: entries.length,
    text: tokens.join(' · '),
    spokenText: tokens.join(' ')
  };
}

export default {
  AAC_LEXICON_COUNT,
  FITZGERALD_CATEGORIES,
  FITZGERALD_CATEGORY_ORDER,
  CORE_36_IDS,
  getAacLexicon,
  getAacEntryById,
  getAacCategoryCounts,
  getCore36Entries,
  searchAacLexicon,
  buildSentenceStrip
};
