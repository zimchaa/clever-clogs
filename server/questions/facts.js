// Hand-checked, slow-to-date facts. Everything here is combined by the generators in index.js.
export const TIER1 = 'GB IE FR DE ES IT PT NL BE CH AT GR SE NO DK FI IS PL TR UA US CA MX BR AR CL PE CU JM EG ZA KE NG MA AU NZ JP CN IN KR TH VN ID SA IL RU'.split(' ');
export const TIER2 = 'HU CZ RO BG HR RS SK SI EE LV LT LU MT CY AL MC VA BO CO VE EC UY PY CR PA GT DO HT BS BB TT GH ET TZ UG ZW ZM MZ MG NA BW DZ TN LY SN CI CM AO CD SD SO RW MU SC PK BD LK NP BT MM KH LA MY SG PH MN KZ UZ IR IQ SY JO LB AE QA KW OM YE AF GE AM AZ KP FJ PG'.split(' ');

export const EVENTS = [ // [year, text, level]
  [79,'Mount Vesuvius buried Pompeii',2],[1066,'the Battle of Hastings was fought',1],[1086,'the Domesday Book was completed',2],[1215,'Magna Carta was sealed',2],
  [1492,'Columbus first reached the Americas',1],[1564,'William Shakespeare was born',2],[1588,'the Spanish Armada sailed against England',2],[1605,'the Gunpowder Plot was foiled',1],
  [1632,'work began on the Taj Mahal',3],[1666,'the Great Fire of London broke out',1],[1687,'Isaac Newton published the Principia',3],[1776,'the US Declaration of Independence was adopted',1],
  [1783,'people first flew in a hot-air balloon',2],[1789,'the French Revolution began',1],[1799,'the Rosetta Stone was found',3],[1805,'the Battle of Trafalgar was fought',2],
  [1815,'Napoleon lost the Battle of Waterloo',2],[1829,"Stephenson's Rocket won the Rainhill Trials",3],[1837,'Victoria became queen',2],[1840,'the Penny Black stamp was issued',2],
  [1851,'the Great Exhibition opened in London',3],[1859,"Darwin published 'On the Origin of Species'",2],[1863,'the London Underground opened',2],[1869,'the Suez Canal opened',3],
  [1872,'the first FA Cup final was played',3],[1876,'Alexander Graham Bell patented the telephone',2],[1889,'the Eiffel Tower was finished',1],[1894,'Tower Bridge opened',3],
  [1896,'the first modern Olympics were held',2],[1903,'the Wright brothers made their first powered flight',1],[1911,'Amundsen reached the South Pole',2],[1912,'the Titanic sank',1],
  [1913,'the first modern crossword was published',3],[1914,'the Panama Canal opened',3],[1922,"Tutankhamun's tomb was discovered",2],[1928,'Alexander Fleming discovered penicillin',2],
  [1930,"the first football World Cup was held",2],[1937,'the Golden Gate Bridge opened',3],[1948,'the NHS was founded',2],[1953,'Everest was climbed for the first time',1],
  [1957,'Sputnik 1 was launched',2],[1961,'Yuri Gagarin became the first person in space',2],[1969,'people first walked on the Moon',1],[1971,'Britain switched to decimal money',2],
  [1973,'the Sydney Opera House opened',3],[1974,"the Rubik's Cube was invented",2],[1989,'the Berlin Wall came down',1],[1990,'the Hubble Space Telescope was launched',2],
  [1994,'the Channel Tunnel opened',2],[1996,'Dolly the sheep was born',2],[1998,'the first part of the International Space Station was launched',2],
];

export const PEOPLE = [ // [name, known for, level]
  ['Marie Curie','pioneering research on radioactivity',1],['Florence Nightingale','transforming nursing during the Crimean War',1],['Ada Lovelace','writing about programming a computer in the 1840s',2],
  ['Isambard Kingdom Brunel','building the Great Western Railway',2],['Cleopatra','being the last active pharaoh of Egypt',1],['Genghis Khan','founding the Mongol Empire',2],
  ['Johannes Gutenberg','bringing movable-type printing to Europe',2],['Rosa Parks','refusing to give up her bus seat in Montgomery',1],['Amelia Earhart','flying solo across the Atlantic in 1932',1],
  ['Galileo Galilei',"spotting four of Jupiter's moons by telescope",2],['Mary Anning','finding fossils on the Dorset coast',2],['Edward Jenner','developing the smallpox vaccine',2],
  ['Ernest Shackleton','leading the Endurance expedition',2],['Hannibal','crossing the Alps with elephants',2],['Joan of Arc','leading French troops as a teenager',1],['Christopher Wren',"designing St Paul's Cathedral",2],
  ['Emmeline Pankhurst','leading the suffragettes',1],['James Watt','greatly improving the steam engine',2],['Marco Polo','writing about his travels to China',1],['Guy Fawkes','guarding the gunpowder under Parliament',1],
  ['Boudica','leading the Iceni against the Romans',1],['Tim Berners-Lee','inventing the World Wide Web',2],
];

export const ANIMALS = [ // name, class, typical adult weight kg, level
  ['blue whale','mammal',140000,1],['African elephant','mammal',6000,1],['white rhino','mammal',2300,1],['giraffe','mammal',1000,1],['polar bear','mammal',450,1],['horse','mammal',500,1],['tiger','mammal',200,1],['giant panda','mammal',105,1],
  ['red kangaroo','mammal',60,1],['badger','mammal',11,1],['red fox','mammal',6,1],['hedgehog','mammal',0.8,1],['house mouse','mammal',0.02,1],['common pipistrelle bat','mammal',0.005,2],['dolphin','mammal',250,1],['platypus','mammal',1.7,2],
  ['ostrich','bird',115,1],['emperor penguin','bird',30,1],['mute swan','bird',11,1],['golden eagle','bird',4.5,1],['barn owl','bird',0.33,1],['robin','bird',0.018,1],['kiwi','bird',2.5,2],
  ['saltwater crocodile','reptile',450,1],['Komodo dragon','reptile',80,1],['green sea turtle','reptile',150,1],['adder','reptile',0.1,2],['gecko','reptile',0.06,1],['slow worm','reptile',0.05,3],['chameleon','reptile',0.12,1],
  ['common frog','amphibian',0.03,1],['axolotl','amphibian',0.15,2],['fire salamander','amphibian',0.03,2],['great crested newt','amphibian',0.01,2],['cane toad','amphibian',0.7,2],
  ['whale shark','fish',15000,2],['great white shark','fish',900,1],['seahorse','fish',0.01,1],['salmon','fish',5,1],['clownfish','fish',0.1,1],['eel','fish',2,2],
  ['ladybird','insect',0.00003,1],['dragonfly','insect',0.0005,1],['honey bee','insect',0.0001,1],['stag beetle','insect',0.003,2],['praying mantis','insect',0.004,1],
];
export const GROUPS = [['owls','parliament',1],['lions','pride',1],['crows','murder',1],['geese','gaggle',1],['wolves','pack',1],['whales','pod',1],['bees','swarm',1],['flamingos','flamboyance',2],['rhinos','crash',2],['giraffes','tower',2],['jellyfish','smack',3],['starlings','murmuration',2],['meerkats','mob',2],['larks','exaltation',3],['hedgehogs','prickle',2],['elephants','herd',1],['ants','colony',1],['ravens','unkindness',3],['zebras','dazzle',2],['moles','labour',3]];
export const BABIES = [['kangaroo','joey',1],['swan','cygnet',1],['goose','gosling',1],['hare','leveret',2],['eel','elver',3],['goat','kid',1],['fox','cub',1],['deer','fawn',1],['owl','owlet',1],['frog','tadpole',1],['seal','pup',1],['horse','foal',1],['sheep','lamb',1],['pigeon','squab',3],['elephant','calf',1],['turkey','poult',3],['salmon','parr',3],['eagle','eaglet',1]];

export const ELEMENTS = [['Hydrogen','H',1,1],['Helium','He',2,1],['Lithium','Li',3,2],['Carbon','C',6,1],['Nitrogen','N',7,1],['Oxygen','O',8,1],['Fluorine','F',9,2],['Neon','Ne',10,1],['Sodium','Na',11,1],['Magnesium','Mg',12,2],['Aluminium','Al',13,1],['Silicon','Si',14,2],['Phosphorus','P',15,2],['Sulphur','S',16,1],['Chlorine','Cl',17,1],['Argon','Ar',18,2],['Potassium','K',19,2],['Calcium','Ca',20,1],['Titanium','Ti',22,2],['Iron','Fe',26,1],['Nickel','Ni',28,2],['Copper','Cu',29,1],['Zinc','Zn',30,1],['Silver','Ag',47,1],['Tin','Sn',50,2],['Iodine','I',53,2],['Tungsten','W',74,3],['Platinum','Pt',78,3],['Gold','Au',79,1],['Mercury','Hg',80,2],['Lead','Pb',82,2],['Uranium','U',92,2]];
export const PLANETS = [['Mercury',4879],['Venus',12104],['Earth',12756],['Mars',6792],['Jupiter',142984],['Saturn',120536],['Uranus',51118],['Neptune',49528]];

// [category, question, answer, [wrong, wrong, wrong], level, fact?]
export const TRIVIA = [
  ['science','Which planet is closest to the Sun?','Mercury',['Venus','Mars','Earth'],1],
  ['science','Roughly how long does light take to reach Earth from the Sun?','8 minutes',['8 seconds','8 hours','8 days'],2],
  ['science','What is the hardest natural material?','Diamond',['Granite','Iron','Quartz'],1],
  ['science','Which gas do plants take in to make food?','Carbon dioxide',['Oxygen','Helium','Nitrogen'],1],
  ['science','How many bones does an adult human usually have?','206',['106','306','186'],2,'Babies start with around 300, and some fuse together.'],
  ['science','What is the largest organ of the human body?','Skin',['Liver','Brain','Lungs'],1],
  ['science','What force keeps the Moon in orbit around Earth?','Gravity',['Magnetism','Friction','Wind'],1],
  ['science','What do you call an animal that eats only plants?','Herbivore',['Carnivore','Omnivore','Insectivore'],1],
  ['science','Which metal is liquid at room temperature?','Mercury',['Tin','Lead','Zinc'],2],
  ['science','What is the chemical name for table salt?','Sodium chloride',['Calcium carbonate','Potassium nitrate','Hydrogen peroxide'],2],
  ['science','What is measured in decibels?','Loudness',['Heat','Weight','Brightness'],1],
  ['science','How many sides does a dodecagon have?','12',['10','20','8'],2],
  ['science','Which scale runs up to pH 14?','Acidity',['Earthquakes','Wind','Hardness'],2],
  ['science','What is a group of stars that makes a picture called?','Constellation',['Galaxy','Orbit','Comet'],1],
  ['nature','How many hearts does an octopus have?','Three',['One','Two','Eight'],1],
  ['nature','Which bird can fly backwards?','Hummingbird',['Pigeon','Swift','Kestrel'],1],
  ['nature','What is the fastest land animal?','Cheetah',['Ostrich','Greyhound','Lion'],1],
  ['nature','Which mammals lay eggs?','Platypus and echidna',['Bat and shrew','Seal and otter','Koala and wombat'],2],
  ['nature','What do giant pandas mostly eat?','Bamboo',['Fish','Honey','Eucalyptus'],1],
  ['nature','What does a caterpillar turn into inside?','A chrysalis',['A web','A shell','A burrow'],1],
  ['nature','Which tree do conkers come from?','Horse chestnut',['Oak','Sycamore','Beech'],1],
  ['nature','How many legs does a spider have?','8',['6','10','12'],1],
  ['nature','What colour is a polar bear’s skin?','Black',['Pink','White','Grey'],2],
  ['nature','Which is the tallest type of tree?','Coast redwood',['English oak','Baobab','Scots pine'],2],
  ['nature','What do bees collect to make honey?','Nectar',['Sap','Dew','Seeds'],1],
  ['nature','Which big cat cannot truly roar?','Cheetah',['Lion','Tiger','Jaguar'],2],
  ['nature','Acorns grow on which tree?','Oak',['Ash','Elm','Willow'],1],
  ['history','What did Romans use to heat their floors?','Hypocaust',['Aqueduct','Forum','Amphora'],3],
  ['history','Which wonder of the ancient world is still standing?','Great Pyramid of Giza',['Colossus of Rhodes','Hanging Gardens','Lighthouse of Alexandria'],1],
  ['history','What was the writing of ancient Egypt called?','Hieroglyphs',['Runes','Cuneiform','Latin'],1],
  ['history','How many wives did Henry VIII have?','Six',['Four','Five','Eight'],1],
  ['history','What did Vikings call their long, narrow warships?','Longships',['Galleons','Triremes','Junks'],1],
  ['history','Which people built Machu Picchu?','The Inca',['The Aztecs','The Romans','The Maya'],2],
  ['history','What was London called by the Romans?','Londinium',['Eboracum','Aquae Sulis','Deva'],1],
  ['history','What travelled along the Silk Road besides silk?','Spices',['Steam trains','Potatoes','Kangaroos'],1],
  ['sound','Which of these is a brass instrument?','Trombone',['Clarinet','Cello','Flute'],1],
  ['sound','How many strings does a violin have?','4',['5','6','8'],1],
  ['sound','What does “piano” mean in written music?','Quietly',['Quickly','Loudly','Slowly'],2],
  ['sound','How many keys are on a standard piano?','88',['66','76','100'],2],
  ['sound','Which is the biggest of these instruments?','Double bass',['Viola','Violin','Cello'],1],
  ['sound','What does “allegro” tell a musician to do?','Play fast',['Play softly','Stop','Play sadly'],2],
  ['sound','Which instrument has pedals and pipes?','Organ',['Harp','Oboe','Banjo'],1],
  ['sound','How many musicians are in a quartet?','4',['3','5','6'],1],
  ['words','Which word means the opposite of “ancient”?','Modern',['Antique','Dusty','Distant'],1],
  ['words','What is a word that reads the same backwards called?','Palindrome',['Anagram','Acronym','Synonym'],1],
  ['words','How many syllables are in a haiku?','17',['12','14','21'],2],
  ['words','What is the first letter of the Greek alphabet?','Alpha',['Omega','Beta','Delta'],1],
  ['words','Which of these is a primary colour in painting?','Blue',['Green','Orange','Purple'],1],
  ['words','“Hello” in Japanese is…','Konnichiwa',['Annyeong','Merhaba','Sawubona'],1],
  ['words','“Thank you” in Welsh is…','Diolch',['Tapadh leat','Danke','Takk'],2],
];

export const BOOKS = [['Alice’s Adventures in Wonderland','Lewis Carroll',1],['Treasure Island','Robert Louis Stevenson',1],['A Christmas Carol','Charles Dickens',1],['Frankenstein','Mary Shelley',1],['Pride and Prejudice','Jane Austen',1],['The War of the Worlds','H. G. Wells',2],['Peter Pan','J. M. Barrie',1],['The Jungle Book','Rudyard Kipling',1],['Black Beauty','Anna Sewell',2],['Dracula','Bram Stoker',1],['Jane Eyre','Charlotte Brontë',2],['Wuthering Heights','Emily Brontë',2],['Little Women','Louisa May Alcott',1],['Moby-Dick','Herman Melville',2],['Journey to the Centre of the Earth','Jules Verne',2],['The Wind in the Willows','Kenneth Grahame',1],['The Tale of Peter Rabbit','Beatrix Potter',1],['The Secret Garden','Frances Hodgson Burnett',2],['Don Quixote','Miguel de Cervantes',3],['War and Peace','Leo Tolstoy',2],['Macbeth','William Shakespeare',1]];
export const ART = [['Mona Lisa','Leonardo da Vinci',1],['The Starry Night','Vincent van Gogh',1],['The Scream','Edvard Munch',1],['Girl with a Pearl Earring','Johannes Vermeer',1],['The Night Watch','Rembrandt',2],['The Birth of Venus','Sandro Botticelli',2],['Guernica','Pablo Picasso',2],['The Persistence of Memory','Salvador Dalí',2],['The Hay Wain','John Constable',2],['The Kiss','Gustav Klimt',2],['The Fighting Temeraire','J. M. W. Turner',3],['The Great Wave off Kanagawa','Hokusai',2]];

export const ANAGRAMS = { // [word, clue]
  1: [['PLANET','It goes round a star'],['CASTLE','It might have a moat'],['TIGER','Stripy cat'],['BRIDGE','It crosses a river'],['PIRATE','Sails for treasure'],['GARDEN','Things grow here'],['ROCKET','Fast way up'],['WINTER','A season'],['ORANGE','A fruit and a colour'],['PENGUIN','It swims but can’t fly'],['DRAGON','Breathes fire'],['MONKEY','Swings about'],['SILVER','Second place'],['ISLAND','Water all round']],
  2: [['VOLCANO','A mountain that erupts'],['DIAMOND','A very hard gem'],['PYRAMID','Pointy tomb'],['LANTERN','Carries a light'],['COMPASS','Finds north'],['PENDULUM','It swings in a clock'],['TREACLE','Sticky stuff'],['WINDMILL','Our host is one'],['GALAXY','Billions of stars'],['ECLIPSE','Moon blocks Sun'],['HARVEST','Autumn job']],
  3: [['LABYRINTH','Home of the Minotaur'],['ALCHEMY','Lead into gold'],['PENINSULA','Nearly an island'],['TELESCOPE','Brings stars closer'],['ARCHIPELAGO','A chain of islands'],['CHRYSALIS','Before the butterfly'],['ZEPPELIN','Giant airship']],
};
export const SPELLINGS = [['necessary',['neccessary','necesary','neccesary'],1],['definitely',['definately','definitly','definatly'],1],['separate',['seperate','seprate','separete'],1],['rhythm',['rythm','rhythym','rythym'],2],['accommodate',['accomodate','acommodate','accomadate'],2],['embarrass',['embarass','embarras','emmbarrass'],2],['February',['Febuary','Februrary','Febrary'],1],['Wednesday',['Wensday','Wednesdy','Wedensday'],1],['knowledge',['knowlege','nowledge','knowladge'],1],['parliament',['parliment','parlament','parliamant'],2],['conscience',['concience','consience','conscence'],2],['mischievous',['mischievious','mischevous','mischeivous'],3],['onomatopoeia',['onomatopeia','onomatapoeia','onomatopoiea'],3],['beautiful',['beutiful','beautifull','beatiful'],1],['chocolate',['choclate','chocolat','chocalate'],1],['restaurant',['restaraunt','resturant','restaurent'],2],['queue',['que','queu','quewe'],1]];
export const SYNONYMS = [['happy','cheerful',['gloomy','sleepy','hungry'],1],['enormous','gigantic',['tiny','round','ancient'],1],['quick','rapid',['quiet','sharp','heavy'],1],['brave','courageous',['careless','clumsy','polite'],1],['angry','furious',['curious','jealous','weary'],1],['shiny','gleaming',['grubby','brittle','hollow'],1],['talkative','garrulous',['gregarious','gullible','gaunt'],3],['stubborn','obstinate',['obedient','obscure','ornate'],2],['careful','meticulous',['malicious','monotonous','mysterious'],2],['short-lived','ephemeral',['eternal','eccentric','elaborate'],3],['hard-working','diligent',['diffident','dormant','devious'],2],['wealthy','affluent',['fluent','aloof','afraid'],2]];

// Melodies composed well over a century ago. note:beats, R = rest
export const TUNES = [
  ['Ode to Joy',1,120,'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:1.5 D4:.5 D4:2'],
  ['Twinkle, Twinkle, Little Star',1,120,'C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2'],
  ['Jingle Bells',1,170,'E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4:1.5 D4:.5 E4:4'],
  ['Frère Jacques',1,130,'C4 D4 E4 C4 C4 D4 E4 C4 E4 F4 G4:2 E4 F4 G4:2'],
  ['Für Elise',1,130,'E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4:1.5 C4:.5 E4:.5 A4:.5 B4:1.5'],
  ['Mary Had a Little Lamb',1,130,'E4 D4 C4 D4 E4 E4 E4:2 D4 D4 D4:2 E4 G4 G4:2'],
  ['London Bridge Is Falling Down',1,130,'G4:1.5 A4:.5 G4 F4 E4 F4 G4:2 D4 E4 F4:2 E4 F4 G4:2'],
  ['Old MacDonald Had a Farm',1,140,'G4 G4 G4 D4 E4 E4 D4:2 B4 B4 A4 A4 G4:3'],
  ['Row, Row, Row Your Boat',1,190,'C4:1.5 C4:1.5 C4 D4:.5 E4:1.5 E4 D4:.5 E4 F4:.5 G4:3'],
  ['Happy Birthday',1,120,'G4:.75 G4:.25 A4 G4 C5 B4:2 G4:.75 G4:.25 A4 G4 D5 C5:2'],
  ['Beethoven’s Fifth Symphony',1,150,'G4:.5 G4:.5 G4:.5 D#4:3 R:.5 F4:.5 F4:.5 F4:.5 D4:3'],
  ['In the Hall of the Mountain King',2,130,'B3:.5 C#4:.5 D4:.5 E4:.5 F#4:.5 D4:.5 F#4 F4:.5 C#4:.5 F4 E4:.5 C4:.5 E4'],
  ['The Can-Can',2,160,'C4:2 D4:.5 F4:.5 E4:.5 D4:.5 G4 G4 G4:.5 A4:.5 E4:.5 F4:.5 D4 D4 D4:.5 F4:.5 E4:.5 D4:.5 C4:.5 C5:.5 B4:.5 A4:.5 G4:.5 F4:.5 E4:.5 D4:.5'],
  ['The William Tell Overture',2,130,'G4:.25 G4:.25 G4:.5 G4:.25 G4:.25 G4:.5 G4:.25 G4:.25 C5:.5 D5:.5 E5:.5 G4:.25 G4:.25 G4:.5 G4:.25 G4:.25 C5:.5 E5:.25 E5:.25 D5:.5 B4:.5 G4:.5'],
  ['Auld Lang Syne',1,110,'C4 F4:1.5 F4:.5 F4 A4 G4:1.5 F4:.5 G4 A4 F4:1.5 F4:.5 A4 C5 D5:3'],
  ['Greensleeves',2,150,'A4 C5:2 D5 E5:1.5 F5:.5 E5 D5:2 B4 G4:1.5 A4:.5 B4 C5:2 A4 A4:1.5 G#4:.5 A4 B4:2 G#4 E4:2'],
  ['When the Saints Go Marching In',1,180,'C4 E4 F4 G4:4 R C4 E4 F4 G4:4 R C4 E4 F4 G4:2 E4:2 C4:2 E4:2 D4:4'],
  ['Deck the Halls',1,150,'G4:1.5 F4:.5 E4 D4 C4 D4 E4 C4 D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 C4 B3 C4:2'],
  ['Silent Night',1,110,'G4:1.5 A4:.5 G4 E4:3 G4:1.5 A4:.5 G4 E4:3 D5:2 D5 B4:3 C5:2 C5 G4:3'],
  ['We Wish You a Merry Christmas',1,160,'D4 G4 G4:.5 A4:.5 G4:.5 F#4:.5 E4 E4 E4 A4 A4:.5 B4:.5 A4:.5 G4:.5 F#4 D4 D4'],
  ['Yankee Doodle',2,170,'C4 C4 D4 E4 C4 E4 D4:2 C4 C4 D4 E4 C4:2 B3:2'],
  ['Swan Lake',3,110,'F#5:2 B4:.5 C#5:.5 D5:.5 E5:.5 F#5:1.5 D5:.5 F#5:1.5 D5:.5 F#5:1.5 B4:.5 D5:.5 B4:.5 G4:.5 D5:.5 B4:2'],
  ['Mozart’s Eine kleine Nachtmusik',2,140,'G4 R:.5 D4:.5 G4 R:.5 D4:.5 G4:.5 D4:.5 G4:.5 B4:.5 D5:2 C5 R:.5 A4:.5 C5 R:.5 A4:.5 C5:.5 A4:.5 F#4:.5 A4:.5 D4:2'],
  ['Vivaldi’s Spring',2,110,'C4:.5 E4:.5 E4:.5 E4:.5 D4:.25 C4:.25 G4:1.5 G4:.25 F4:.25 E4:.5 E4:.5 E4:.5 D4:.25 C4:.25 G4:1.5'],
  ['Here Comes the Bride',2,90,'G4 C5:.75 C5:.25 C5:2 G4 D5:.75 B4:.25 C5:2'],
];
export const RHYTHMS = { // beat gaps between taps
  1: [[1,1,1],[1,1,.5,.5,1],[.5,.5,1,1],[1,.5,.5,1]],
  2: [[.5,.5,1,.5,.5,1],[1,.5,.5,.5,.5,1],[1.5,.5,1,1],[1,1,.5,.5,.5,.5]],
  3: [[.75,.25,.5,.5,1,.5],[1.5,1.5,1,.5,.5,1],[.5,1,.5,1,.5,.5],[.75,.75,.5,.75,.75,.5]],
};
export const HUNTS = [
  'something older than anyone in the room','the most ridiculous hat you can make in 45 seconds','a statue: your team must pose as one','something that should not be blue, but is',
  'your best impression of a famous painting','the smallest useful thing in the house','a face made out of things that aren’t a face','something beginning with Q (creative spelling allowed)',
  'your team re-enacting a moment from history','the fanciest-looking boring object','a dramatic portrait of a vegetable or snack','an animal, played by a human',
];
export const DRAWINGS = ['a giraffe on a bicycle','your team captain as a vegetable','a very angry teapot','a castle for snails','the Loch Ness Monster at the dentist','a windmill having a bad day','a new flag for this house','an octopus playing the drums'];
export const NOISES = ['a donkey who has just heard good news','a steam train pulling out of a station','a haunted door','a seagull stealing chips','a very old car starting','a rocket launch, with countdown','a whale singing the blues','a trumpet fanfare for a king'];
export const COLOURS = [['tomato red','#D8402F'],['banana yellow','#F0CC3A'],['grass green','#4C9A3F'],['sky blue','#5AA6E0'],['flamingo pink','#F08CA8'],['chocolate brown','#5E3A26'],['pumpkin orange','#F08522'],['royal purple','#6B3FA0']];
