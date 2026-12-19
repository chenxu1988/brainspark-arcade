(function (global) {

    'use strict';

    global.ArcadeDB = global.ArcadeDB || {};

const SCIENCE_BANK = [
    // Solar System
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Mercury', interactive: true, prompt: 'Which planet is closest to the Sun?', choices: ['Mercury', 'Venus', 'Mars', 'Jupiter'], answer: 'Mercury', explain: 'Mercury is the innermost planet orbiting closest to the Sun.' },
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Earth rotation', prompt: 'What causes day and night on Earth?', choices: ['Earth spinning on its axis', 'The Moon blocking the Sun', 'Clouds covering the sky', 'Ocean tides'], answer: 'Earth spinning on its axis', explain: 'One full spin (rotation) of Earth takes 24 hours, creating day and night.' },
    { grade: 4, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Jupiter', prompt: 'Which is the largest planet in our Solar System?', choices: ['Jupiter', 'Saturn', 'Earth', 'Neptune'], answer: 'Jupiter', explain: 'Jupiter is a giant gas planet big enough to fit over 1,300 Earths.' },
    { grade: 5, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Gravity', prompt: 'What invisible force keeps all the planets orbiting around the Sun?', choices: ['Gravity', 'Friction', 'Magnetism', 'Evaporation'], answer: 'Gravity', explain: 'The Sun’s massive gravity pulls planets into steady elliptical orbits.' },

    // Food Chains
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Producer', prompt: 'In a food chain, green plants are called _____ because they make their own food.', choices: ['Producers', 'Predators', 'Decomposers', 'Minerals'], answer: 'Producers', explain: 'Plants produce their own food using sunlight, water, and air.' },
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Herbivore', prompt: 'An animal that eats ONLY plants is called a(n):', choices: ['Herbivore', 'Carnivore', 'Decomposer', 'Scavenger'], answer: 'Herbivore', explain: 'Herbivores like rabbits and deer get energy only from plants.' },
    { grade: 4, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Decomposer', prompt: 'Mushrooms and worms break down dead leaves into rich soil. They are:', choices: ['Decomposers', 'Producers', 'Apex predators', 'Pollinators'], answer: 'Decomposers', explain: 'Decomposers recycle nutrients back into the ecosystem.' },
    { grade: 5, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Photosynthesis', prompt: 'What gas do plants take in from the air during photosynthesis?', choices: ['Carbon dioxide', 'Nitrogen', 'Helium', 'Neon'], answer: 'Carbon dioxide', explain: 'Plants absorb carbon dioxide and release oxygen during photosynthesis.' },

    // Water Cycle
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Evaporation', prompt: 'When the Sun warms ocean water and turns it into invisible vapor rising up, that is:', choices: ['Evaporation', 'Precipitation', 'Freezing', 'Erosion'], answer: 'Evaporation', explain: 'Heat energy turns liquid water into water vapor (gas) during evaporation.' },
    { grade: 4, topic: 'watercycle', label: 'WATER CYCLE', key: 'Condensation', prompt: 'Water vapor cooling high in the sky to form clouds is called:', choices: ['Condensation', 'Collection', 'Runoff', 'Melting'], answer: 'Condensation', explain: 'Cooling gas condenses into tiny liquid droplets that form clouds.' },
    { grade: 4, topic: 'watercycle', label: 'WATER CYCLE', key: 'Precipitation', prompt: 'Rain, snow, sleet, and hail falling from clouds are all forms of:', choices: ['Precipitation', 'Evaporation', 'Condensation', 'Transpiration'], answer: 'Precipitation', explain: 'When cloud droplets grow heavy, gravity pulls them down as precipitation.' },
    { grade: 5, topic: 'watercycle', label: 'WATER CYCLE', key: 'Freshwater', prompt: 'Most of Earth’s water (about 97%) is found in:', choices: ['Salty oceans', 'Freshwater rivers', 'Underground caves', 'Rain clouds'], answer: 'Salty oceans', explain: 'Oceans hold ~97% of Earth’s water, so conserving freshwater is vital!' },

    // States of Matter
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Solid', prompt: 'Which state of matter keeps its own fixed shape and volume?', choices: ['Solid', 'Liquid', 'Gas', 'Plasma'], answer: 'Solid', explain: 'Particles in a solid are packed tightly and hold a fixed shape.' },
    { grade: 4, topic: 'matter', label: 'STATES OF MATTER', key: 'Liquid', prompt: 'Which state of matter takes the shape of its container and can flow?', choices: ['Liquid', 'Solid', 'Crystal', 'Rock'], answer: 'Liquid', explain: 'Liquid particles slide past each other, letting liquids flow and take container shape.' },
    { grade: 4, topic: 'matter', label: 'STATES OF MATTER', key: 'Gas', prompt: 'In which state of matter do particles spread far apart to fill any space?', choices: ['Gas', 'Solid', 'Liquid', 'Ice'], answer: 'Gas', explain: 'Gas particles move fast and spread out to fill their entire container.' },
    { grade: 5, topic: 'matter', label: 'STATES OF MATTER', key: 'Chemical change', prompt: 'Baking cake batter or rusting iron creates a new substance. This is a:', choices: ['Chemical change', 'Physical change', 'Freezing', 'Filtering'], answer: 'Chemical change', explain: 'A chemical change forms brand-new substances that cannot easily be reversed.' },

    // Circuits
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Closed circuit', prompt: 'For a lightbulb to turn ON, the electric circuit must be:', choices: ['Closed (complete loop)', 'Open (broken gap)', 'Made of wood', 'Disconnected'], answer: 'Closed (complete loop)', explain: 'Electricity flows only through a complete, closed loop.' },
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Battery', prompt: 'Which part of a simple flashlight circuit provides the electrical power?', choices: ['Battery', 'Glass lens', 'Plastic switch', 'Rubber grip'], answer: 'Battery', explain: 'A battery stores energy and pushes electricity through the circuit.' },
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Collection', prompt: 'When rainwater flows into rivers, lakes, and oceans, that stage is called:', choices: ['Collection', 'Evaporation', 'Condensation', 'Boiling'], answer: 'Collection', explain: 'Water gathers back into rivers, lakes, and oceans during collection.' },
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Melting', prompt: 'When warm sunshine turns a solid ice cube into liquid water, that is:', choices: ['Melting', 'Freezing', 'Evaporating', 'Condensing'], answer: 'Melting', explain: 'Adding heat melts a solid into a liquid.' },
    { grade: 4, topic: 'circuits', label: 'CIRCUITS', key: 'Conductor', prompt: 'Which material is a good CONDUCTOR that lets electricity flow easily?', choices: ['Copper wire', 'Rubber eraser', 'Plastic spoon', 'Wooden stick'], answer: 'Copper wire', explain: 'Metals like copper conduct electricity; rubber, plastic, and wood are insulators.' },
    { grade: 4, topic: 'circuits', label: 'CIRCUITS', key: 'Insulator', prompt: 'Why are electrical wires wrapped in plastic or rubber?', choices: ['They are insulators that keep us safe', 'To make wires heavier', 'To block sunlight', 'To create gravity'], answer: 'They are insulators that keep us safe', explain: 'Insulators stop electricity from flowing into our hands.' },
    { grade: 4, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Mars', prompt: 'Which planet is known as the Red Planet because of iron-rich dust?', choices: ['Mars', 'Saturn', 'Uranus', 'Mercury'], answer: 'Mars', explain: 'Iron oxide (rust) on Mars gives it a reddish color.' },
    { grade: 5, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Earth orbit', prompt: 'How long does it take Earth to complete one full orbit around the Sun?', choices: ['1 year (365 days)', '24 hours', '1 month', '10 years'], answer: '1 year (365 days)', explain: 'Earth takes one year to revolve around the Sun.' },
    { grade: 5, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Apex predator', prompt: 'An eagle at the top of a food chain with no natural predators is called an:', choices: ['Apex predator', 'Primary producer', 'Decomposer', 'Herbivore'], answer: 'Apex predator', explain: 'Apex predators sit at the top of their food web.' },
    { grade: 5, topic: 'watercycle', label: 'WATER CYCLE', key: 'Transpiration', prompt: 'When plant leaves release water vapor into the air, scientists call it:', choices: ['Transpiration', 'Precipitation', 'Freezing', 'Erosion'], answer: 'Transpiration', explain: 'Plants release water vapor through tiny pores in their leaves.' },
    { grade: 5, topic: 'matter', label: 'STATES OF MATTER', key: 'Mixture', prompt: 'Trail mix with peanuts, raisins, and pretzels is an example of a:', choices: ['Mixture', 'Chemical change', 'Gas', 'Element'], answer: 'Mixture', explain: 'Parts of a mixture keep their own properties and can be separated.' },
    { grade: 5, topic: 'circuits', label: 'CIRCUITS', key: 'Energy transfer', prompt: 'In a flashlight, chemical energy in the battery transforms into:', choices: ['Light and heat energy', 'Sound and gravity', 'Water vapor', 'Nuclear fission'], answer: 'Light and heat energy', explain: 'Batteries power the bulb, converting stored chemical energy into light and warmth.' },

    // Expanded Grade 3-5 STEM Bank (10+ per topic)
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Moon', prompt: 'What natural satellite orbits around Earth?', choices: ['The Moon', 'Mars', 'Comet Halley', 'Polaris'], answer: 'The Moon', explain: 'The Moon orbits Earth about once every 27 to 29 days.' },
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Sun star', prompt: 'What type of object is the Sun at the center of our Solar System?', choices: ['A star', 'A planet', 'A moon', 'An asteroid'], answer: 'A star', explain: 'The Sun is a medium-sized yellow star made of hot glowing gas.' },
    { grade: 4, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Saturn', prompt: 'Which gas giant is famous for its bright icy rings?', choices: ['Saturn', 'Mercury', 'Venus', 'Mars'], answer: 'Saturn', explain: 'Saturn has wide rings made of ice chunks, dust, and rock.' },
    { grade: 4, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Inner planets', prompt: 'Which four planets are small, rocky inner planets?', choices: ['Mercury, Venus, Earth, Mars', 'Jupiter, Saturn, Uranus, Neptune', 'Earth, Saturn, Mars, Pluto', 'Venus, Jupiter, Earth, Neptune'], answer: 'Mercury, Venus, Earth, Mars', explain: 'The four inner planets closest to the Sun have solid rocky surfaces.' },
    { grade: 5, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Seasons', prompt: 'What causes Earth to have four different seasons?', choices: ['Earth’s tilted axis as it orbits', 'Earth moving closer to Mars', 'The Moon changing shape', 'Ocean currents'], answer: 'Earth’s tilted axis as it orbits', explain: 'Earth’s 23.5° tilt changes how directly sunlight hits each hemisphere.' },
    { grade: 5, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Neptune', prompt: 'Which is the farthest major planet from the Sun?', choices: ['Neptune', 'Uranus', 'Saturn', 'Venus'], answer: 'Neptune', explain: 'Neptune is the eighth and farthest major planet from the Sun.' },

    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Carnivore', prompt: 'An animal that eats ONLY other animals is called a:', choices: ['Carnivore', 'Herbivore', 'Producer', 'Plant'], answer: 'Carnivore', explain: 'Carnivores like lions and hawks eat meat.' },
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Omnivore', prompt: 'An animal like a bear or human that eats both plants and animals is an:', choices: ['Omnivore', 'Herbivore', 'Carnivore', 'Decomposer'], answer: 'Omnivore', explain: 'Omnivores eat both plant and animal foods.' },
    { grade: 4, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Sun energy', prompt: 'Where does almost all energy in a food chain start?', choices: ['The Sun', 'The ocean', 'Soil rocks', 'Wind'], answer: 'The Sun', explain: 'Sunlight powers plants (producers) at the base of the food chain.' },
    { grade: 4, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Food web', prompt: 'Many overlapping food chains in an ecosystem form a:', choices: ['Food web', 'Water cycle', 'Solar orbit', 'Circuit'], answer: 'Food web', explain: 'A food web shows how different food chains connect.' },
    { grade: 5, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Chlorophyll', prompt: 'What green pigment in plant leaves captures sunlight?', choices: ['Chlorophyll', 'Oxygen', 'Glucose', 'Nitrogen'], answer: 'Chlorophyll', explain: 'Chlorophyll absorbs light energy and gives leaves their green color.' },
    { grade: 5, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Habitat', prompt: 'A place where a plant or animal gets food, water, and shelter is its:', choices: ['Habitat', 'Equator', 'Circuit', 'Mixture'], answer: 'Habitat', explain: 'Habitats provide everything an organism needs to survive.' },

    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Water vapor', prompt: 'What is water called when it becomes an invisible gas in the air?', choices: ['Water vapor', 'Iceberg', 'Sleet', 'Glacier'], answer: 'Water vapor', explain: 'Water vapor is the gas state of water.' },
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Runoff', prompt: 'Rainwater flowing downhill over land into streams is called:', choices: ['Runoff', 'Condensation', 'Freezing', 'Transpiration'], answer: 'Runoff', explain: 'Surface runoff carries rainwater back to streams, rivers, and oceans.' },
    { grade: 4, topic: 'watercycle', label: 'WATER CYCLE', key: 'Groundwater', prompt: 'Water that soaks deep into soil and underground rock layers is:', choices: ['Groundwater', 'Cloud mist', 'Salt spray', 'Hail'], answer: 'Groundwater', explain: 'Groundwater fills tiny spaces in soil and rock beneath our feet.' },
    { grade: 5, topic: 'watercycle', label: 'WATER CYCLE', key: 'Watershed', prompt: 'An area of land where all rain drains into the same river or bay is a:', choices: ['Watershed', 'Continent', 'Glacier', 'Tornado'], answer: 'Watershed', explain: 'A watershed collects precipitation and channels it to one body of water.' },
    { grade: 5, topic: 'watercycle', label: 'WATER CYCLE', key: 'Air pressure', prompt: 'Which weather tool measures air pressure to forecast storms?', choices: ['Barometer', 'Thermometer', 'Rain gauge', 'Compass'], answer: 'Barometer', explain: 'A barometer tracks rising or falling air pressure.' },

    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Freezing', prompt: 'When liquid water gets cold enough (0°C / 32°F) to turn into ice, that is:', choices: ['Freezing', 'Melting', 'Boiling', 'Evaporating'], answer: 'Freezing', explain: 'Removing heat freezes liquid water into solid ice.' },
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Mass', prompt: 'The amount of matter inside an object is called its:', choices: ['Mass', 'Color', 'Speed', 'Temperature'], answer: 'Mass', explain: 'Mass measures how much matter an object contains.' },
    { grade: 4, topic: 'matter', label: 'STATES OF MATTER', key: 'Boiling', prompt: 'At 100°C (212°F), liquid water bubbles rapidly and turns to steam. This is:', choices: ['Boiling', 'Freezing', 'Condensing', 'Melting'], answer: 'Boiling', explain: 'Boiling is rapid vaporization throughout a liquid.' },
    { grade: 4, topic: 'matter', label: 'STATES OF MATTER', key: 'Volume', prompt: 'The amount of space an object takes up is its:', choices: ['Volume', 'Weight', 'Magnetism', 'Texture'], answer: 'Volume', explain: 'Volume measures how much 3D space something occupies.' },
    { grade: 5, topic: 'matter', label: 'STATES OF MATTER', key: 'Solution', prompt: 'When salt dissolves completely in warm water, it forms a:', choices: ['Solution', 'Solid', 'Magnet', 'Circuit'], answer: 'Solution', explain: 'A solution is a special mixture where one substance dissolves evenly into another.' },
    { grade: 5, topic: 'matter', label: 'STATES OF MATTER', key: 'Physical change', prompt: 'Folding paper or cutting an apple into slices is a:', choices: ['Physical change', 'Chemical change', 'Rusting', 'Burning'], answer: 'Physical change', explain: 'Physical changes alter shape or size without making a new substance.' },

    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Open circuit', prompt: 'If a wire is cut or a switch is lifted, the circuit is _____ and the bulb stays off.', choices: ['Open', 'Closed', 'Charged', 'Bright'], answer: 'Open', explain: 'An open circuit has a gap so electricity cannot complete the loop.' },
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Switch', prompt: 'Which part of a circuit lets you easily open and close the path?', choices: ['Switch', 'Battery', 'Bulb', 'Magnet'], answer: 'Switch', explain: 'A switch opens or closes the loop to turn devices off and on.' },
    { grade: 4, topic: 'circuits', label: 'CIRCUITS', key: 'Static', prompt: 'Rubbing a balloon on your hair creates a buildup of charge called:', choices: ['Static electricity', 'Gravity', 'Frictionless motion', 'Magnetism'], answer: 'Static electricity', explain: 'Static electricity builds up charges on a surface until they jump.' },
    { grade: 5, topic: 'circuits', label: 'CIRCUITS', key: 'Electromagnet', prompt: 'Wrapping a current-carrying wire around an iron nail makes an:', choices: ['Electromagnet', 'Insulator', 'Eclipse', 'Aquifer'], answer: 'Electromagnet', explain: 'Electric current creates a magnetic field around the iron core.' },
    { grade: 5, topic: 'circuits', label: 'CIRCUITS', key: 'Parallel circuit', prompt: 'In a circuit with two separate loops, if one bulb breaks the other stays lit. That is a:', choices: ['Parallel circuit', 'Series circuit', 'Open switch', 'Short circuit'], answer: 'Parallel circuit', explain: 'Parallel circuits give electricity multiple independent paths.' },

    // Expanded Grade 3 Bank (T7.6a: 26 new per topic -> 30 Grade 3 per topic, 150 total)
    // Grade 3 — Solar System (26 new)
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Sun', interactive: true, prompt: 'Which object at the center of our Solar System gives Earth light and warmth?', choices: ['Sun', 'Mercury', 'Earth', 'Jupiter'], answer: 'Sun', explain: 'The Sun is the star at the center of our Solar System that warms and lights Earth.' },
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Earth', interactive: true, prompt: 'Which planet is our home and has liquid water on its surface?', choices: ['Earth', 'Mercury', 'Jupiter', 'Sun'], answer: 'Earth', explain: 'Earth is the only known planet with liquid surface water and living things.' },
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Jupiter', interactive: true, prompt: 'Which giant striped planet has a famous storm called the Great Red Spot?', choices: ['Jupiter', 'Mercury', 'Earth', 'Sun'], answer: 'Jupiter', explain: 'Jupiter is the largest planet and has a giant swirling storm called the Great Red Spot.' },
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Mercury', interactive: true, prompt: 'Which small, cratered planet is the smallest of the eight planets?', choices: ['Mercury', 'Earth', 'Jupiter', 'Sun'], answer: 'Mercury', explain: 'Mercury is the smallest major planet and sits closest to the Sun.' },
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Third planet', interactive: true, prompt: 'Which planet is the third planet from the Sun?', choices: ['Earth', 'Mercury', 'Jupiter', 'Sun'], answer: 'Earth', explain: 'Counting outward from the Sun: Mercury is first, Venus is second, and Earth is third.' },
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Daytime star', interactive: true, prompt: 'What bright star makes daytime skies light up on Earth?', choices: ['Sun', 'Mercury', 'Earth', 'Jupiter'], answer: 'Sun', explain: 'The Sun is the closest star to Earth, so its light fills our daytime sky.' },
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Eight planets', prompt: 'How many major planets orbit the Sun in our Solar System?', choices: ['8', '4', '12', '20'], answer: '8', explain: 'There are 8 major planets orbiting the Sun: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, and Neptune.' },
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Sunrise direction', prompt: 'In which direction does the Sun appear to rise each morning?', choices: ['East', 'West', 'North', 'South'], answer: 'East', explain: 'Because Earth spins from west to east, the Sun appears to rise in the east.' },
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Sunset direction', prompt: 'In which direction does the Sun appear to set each evening?', choices: ['West', 'East', 'North', 'South'], answer: 'West', explain: 'As Earth rotates, the Sun appears to move across the sky and set in the west.' },
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Shadows', prompt: 'How is a shadow made when you stand outside on a sunny day?', choices: ['Blocking light', 'Freezing air', 'Pulling gravity', 'Making sound'], answer: 'Blocking light', explain: 'A shadow forms when an opaque object blocks light from passing through.' },
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Noon shadow', prompt: 'When is your outdoor shadow usually the shortest during a sunny day?', choices: ['Around noon', 'At sunrise', 'At sunset', 'At midnight'], answer: 'Around noon', explain: 'Around noon, the Sun is highest in the sky, making shadows short.' },
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Moonlight', prompt: 'Why does the Moon look bright in the night sky?', choices: ['Reflects sunlight', 'Burns like fire', 'Glows with electricity', 'Shines from clouds'], answer: 'Reflects sunlight', explain: 'The Moon does not make its own light; it reflects light from the Sun.' },
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Full moon', prompt: 'When the entire lit side of the Moon faces Earth like a bright circle, it is called a:', choices: ['Full moon', 'New moon', 'Half star', 'Solar flare'], answer: 'Full moon', explain: 'During a full moon, the whole sunlit face of the Moon is visible from Earth.' },
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'New moon', prompt: 'Which Moon phase happens when the side facing Earth is completely dark?', choices: ['New moon', 'Full moon', 'Crescent star', 'Blue planet'], answer: 'New moon', explain: 'During a new moon, the sunlit side faces away from Earth.' },
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Moon craters', prompt: 'Bowl-shaped dents on the Moon made by space rocks hitting its surface are called:', choices: ['Craters', 'Rivers', 'Forests', 'Clouds'], answer: 'Craters', explain: 'Craters form when meteorites crash into the Moon’s rocky surface.' },
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Venus', prompt: 'Which planet is the hottest in our Solar System because of its thick, heat-trapping clouds?', choices: ['Venus', 'Mars', 'Neptune', 'Mercury'], answer: 'Venus', explain: 'Venus has a thick atmosphere that traps heat like a blanket, making it the hottest planet.' },
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Saturn rings', prompt: 'Which planet has the brightest, easiest-to-see rings around it?', choices: ['Saturn', 'Earth', 'Mars', 'Mercury'], answer: 'Saturn', explain: 'Saturn’s wide rings of ice and rock shine brightly through a telescope.' },
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Mars color', prompt: 'Which rocky planet is nicknamed the Red Planet?', choices: ['Mars', 'Venus', 'Jupiter', 'Neptune'], answer: 'Mars', explain: 'Mars looks reddish because rusty iron dust covers its surface.' },
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Orbit', prompt: 'The curved path a planet follows as it travels around the Sun is called its:', choices: ['Orbit', 'Shadow', 'Crater', 'Compass'], answer: 'Orbit', explain: 'Every planet travels around the Sun along its own curved orbit.' },
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Day length', prompt: 'About how long does it take Earth to spin around once on its axis?', choices: ['24 hours', '1 week', '1 month', '1 year'], answer: '24 hours', explain: 'One full rotation of Earth takes 24 hours, which is one full day and night.' },
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Telescope', prompt: 'Which tool do scientists use to see faraway stars and planets more clearly?', choices: ['Telescope', 'Thermometer', 'Microscope', 'Magnet'], answer: 'Telescope', explain: 'Telescopes gather light to magnify distant objects in outer space.' },
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Stars', prompt: 'Why do other stars look like tiny dots compared to our Sun?', choices: ['They are very far away', 'They are smaller than marbles', 'They are made of ice', 'They only shine for one hour'], answer: 'They are very far away', explain: 'Other stars are enormous, but they are trillions of miles away from Earth.' },
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Constellation', prompt: 'A group of stars in the night sky that appears to form a pattern or picture is a:', choices: ['Constellation', 'Meteor', 'Planet', 'Crater'], answer: 'Constellation', explain: 'People have named star patterns like Orion and the Big Dipper as constellations.' },
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Asteroid', prompt: 'A rocky object smaller than a planet that orbits the Sun is called an:', choices: ['Asteroid', 'Ocean', 'Cloud', 'Glacier'], answer: 'Asteroid', explain: 'Many rocky asteroids orbit the Sun in the asteroid belt between Mars and Jupiter.' },
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Comet', prompt: 'A ball of ice and dust that grows a glowing tail when it travels near the Sun is a:', choices: ['Comet', 'Moon', 'Continent', 'Volcano'], answer: 'Comet', explain: 'Sunlight warms a comet’s ice, creating a glowing coma and tail.' },
    { grade: 3, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Astronaut', prompt: 'What do we call a trained scientist or explorer who travels into outer space?', choices: ['Astronaut', 'Botanist', 'Geologist', 'Chef'], answer: 'Astronaut', explain: 'Astronauts train to live, work, and run experiments in space.' },

    // Grade 3 — Food Chains (26 new)
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Sun', interactive: true, prompt: 'What energy source starts almost every food chain on Earth?', choices: ['Sun', 'Producers', 'Herbivore', 'Apex predator'], answer: 'Sun', explain: 'Sunlight gives green plants the energy they need to make food.' },
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Producers', interactive: true, prompt: 'Grass, oak trees, and algae make their own food using sunlight, so they are:', choices: ['Producers', 'Herbivore', 'Apex predator', 'Sun'], answer: 'Producers', explain: 'Producers make their own food and form the base of a food chain.' },
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Herbivore', interactive: true, prompt: 'A rabbit that munches on clover and carrots is an example of a(n):', choices: ['Herbivore', 'Producers', 'Apex predator', 'Sun'], answer: 'Herbivore', explain: 'A rabbit eats only plants, making it an herbivore.' },
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Apex predator', interactive: true, prompt: 'Which animal sits at the very top of a food chain and is not hunted by other animals?', choices: ['Apex predator', 'Herbivore', 'Producers', 'Sun'], answer: 'Apex predator', explain: 'An apex predator like an eagle has no natural predators in its habitat.' },
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Consumer', prompt: 'Any animal that must eat plants or other animals to get energy is called a:', choices: ['Consumer', 'Producer', 'Mineral', 'Sunlight'], answer: 'Consumer', explain: 'Consumers cannot make their own food, so they eat other organisms.' },
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Predator', prompt: 'An animal that hunts and catches other animals for food is called a:', choices: ['Predator', 'Prey', 'Producer', 'Seed'], answer: 'Predator', explain: 'Predators like foxes, hawks, and sharks hunt prey for food.' },
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Prey', prompt: 'A mouse being hunted by an owl is an example of:', choices: ['Prey', 'Predator', 'Producer', 'Decomposer'], answer: 'Prey', explain: 'Prey are animals that are hunted and eaten by predators.' },
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Food chain arrow', prompt: 'In a food chain diagram, what do the arrows between living things show?', choices: ['The flow of energy', 'Which animal runs fastest', 'The direction of the wind', 'How tall each plant grows'], answer: 'The flow of energy', explain: 'Each arrow points from the organism being eaten to the one that gets its energy.' },
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Plant needs', prompt: 'What three things do green plants need to make their own food?', choices: ['Sunlight, water, and air', 'Rocks, sand, and metal', 'Meat, milk, and shade', 'Ice, salt, and darkness'], answer: 'Sunlight, water, and air', explain: 'Plants combine sunlight, water, and carbon dioxide from air to make food.' },
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Decomposer role', prompt: 'An earthworm that breaks down dead plants and returns nutrients to the soil is a:', choices: ['Decomposer', 'Carnivore', 'Herbivore', 'Predator'], answer: 'Decomposer', explain: 'Decomposers clean up dead material and enrich the soil for new plants.' },
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Scavenger', prompt: 'A vulture that eats animals that have already died is called a:', choices: ['Scavenger', 'Producer', 'Herbivore', 'Pollinator'], answer: 'Scavenger', explain: 'Scavengers help keep ecosystems clean by eating dead animals.' },
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Pollinator', prompt: 'Which animal helps flowers make seeds by carrying pollen from bloom to bloom?', choices: ['Bee', 'Shark', 'Earthworm', 'Turtle'], answer: 'Bee', explain: 'Bees are important pollinators that move pollen between flowers.' },
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Camouflage', prompt: 'A green katydid blending in with a leaf to hide from birds is using:', choices: ['Camouflage', 'Hibernation', 'Migration', 'Evaporation'], answer: 'Camouflage', explain: 'Camouflage helps animals blend into their surroundings for protection.' },
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Hibernation', prompt: 'When a bear enters a deep winter sleep to save energy while food is scarce, it is called:', choices: ['Hibernation', 'Camouflage', 'Pollination', 'Photosynthesis'], answer: 'Hibernation', explain: 'Hibernation helps animals survive cold winters when little food is available.' },
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Migration', prompt: 'When monarch butterflies or geese travel long distances to warmer places for winter, that is:', choices: ['Migration', 'Hibernation', 'Camouflage', 'Germination'], answer: 'Migration', explain: 'Animals migrate seasonally to find warmer weather, food, or safe nesting sites.' },
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Group survival', prompt: 'Why do many animals like wolves, fish, and elephants live in groups?', choices: ['To stay safe and find food', 'To turn into plants', 'To stop needing water', 'To make the Sun rise'], answer: 'To stay safe and find food', explain: 'Living in groups helps animals defend against predators, find food, and care for young.' },
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Herbivore teeth', prompt: 'What kind of teeth help plant-eating animals like cows and horses chew tough grass?', choices: ['Flat teeth for grinding plants', 'No teeth at all', 'Only long fangs', 'Metal teeth'], answer: 'Flat teeth for grinding plants', explain: 'Herbivores have broad, flat molars made for grinding leaves and stems.' },
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Carnivore teeth', prompt: 'What kind of teeth help meat-eating animals like lions catch and eat prey?', choices: ['Sharp teeth for tearing meat', 'Flat stones', 'Soft feathers', 'Leaf-shaped fins'], answer: 'Sharp teeth for tearing meat', explain: 'Carnivores have sharp, pointed teeth suited for gripping and tearing meat.' },
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Ecosystem', prompt: 'All the living things and nonliving things interacting together in one area make up an:', choices: ['Ecosystem', 'Orbit', 'Circuit', 'Asteroid'], answer: 'Ecosystem', explain: 'An ecosystem includes plants, animals, sunlight, water, air, and soil working together.' },
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Nonliving', prompt: 'Which pair lists only NONLIVING parts of an ecosystem?', choices: ['Sunlight and water', 'Frogs and lily pads', 'Hawks and rabbits', 'Trees and mushrooms'], answer: 'Sunlight and water', explain: 'Sunlight, water, air, and rocks are nonliving parts of an ecosystem.' },
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Frog food chain', prompt: 'Which food chain is in the correct order from producer to top consumer?', choices: ['Grass -> Grasshopper -> Frog -> Snake', 'Snake -> Frog -> Grasshopper -> Grass', 'Frog -> Grass -> Snake -> Grasshopper', 'Grasshopper -> Grass -> Snake -> Frog'], answer: 'Grass -> Grasshopper -> Frog -> Snake', explain: 'Energy flows from grass (producer) to grasshopper, then frog, then snake.' },
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Ocean producer', prompt: 'In an ocean food chain, which living things act as producers?', choices: ['Kelp and algae', 'Sharks and tuna', 'Crabs and octopuses', 'Dolphins and seals'], answer: 'Kelp and algae', explain: 'Kelp and algae use sunlight to make food in ocean ecosystems.' },
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Roots', prompt: 'What is the main job of a plant’s roots?', choices: ['Take in water and anchor the plant', 'Catch flying insects', 'Make seeds in the air', 'Produce loud sounds'], answer: 'Take in water and anchor the plant', explain: 'Roots absorb water and nutrients from soil and hold the plant firmly in place.' },
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Life cycle', prompt: 'In a butterfly’s life cycle, what hatches right out of the egg?', choices: ['Caterpillar', 'Adult butterfly', 'Chrysalis', 'Seed'], answer: 'Caterpillar', explain: 'A butterfly starts as an egg, hatches into a caterpillar (larva), forms a chrysalis, then becomes an adult.' },
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Fossil', prompt: 'The preserved remains or trace of a plant or animal from long ago found in rock is a:', choices: ['Fossil', 'Habitat', 'Predator', 'Circuit'], answer: 'Fossil', explain: 'Fossils give scientists clues about ancient living things and past environments.' },
    { grade: 3, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Missing link', prompt: 'What would likely happen in a meadow if a drought killed most of the grass?', choices: ['Animals that eat plants would have less food', 'Rabbits would turn into rocks', 'The Sun would stop shining', 'More grasshoppers would appear overnight'], answer: 'Animals that eat plants would have less food', explain: 'When producers shrink, herbivores and the predators that eat them have less food.' },

    // Grade 3 — Water Cycle (26 new)
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Puddle drying', interactive: true, prompt: 'When a sunny puddle on the sidewalk dries up and disappears into the air, that is:', choices: ['Evaporation', 'Condensation', 'Precipitation', 'Collection'], answer: 'Evaporation', explain: 'Warmth from the Sun turns liquid puddle water into invisible water vapor.' },
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Cloud forming', interactive: true, prompt: 'When cool air turns water vapor into tiny droplets that form clouds, that stage is:', choices: ['Condensation', 'Evaporation', 'Precipitation', 'Collection'], answer: 'Condensation', explain: 'Condensation happens when water vapor cools and turns back into tiny liquid droplets.' },
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Falling rain', interactive: true, prompt: 'When heavy water droplets or ice crystals fall from clouds to Earth, that stage is:', choices: ['Precipitation', 'Evaporation', 'Condensation', 'Collection'], answer: 'Precipitation', explain: 'Gravity pulls heavy droplets or ice from clouds down to Earth as precipitation.' },
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Gathering water', interactive: true, prompt: 'Which stage happens when water gathers in oceans, lakes, and rivers?', choices: ['Collection', 'Evaporation', 'Condensation', 'Precipitation'], answer: 'Collection', explain: 'During collection, fallen water gathers back into bodies of water on Earth.' },
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Dew on glass', interactive: true, prompt: 'Water drops forming on the outside of a cold glass of lemonade are an example of:', choices: ['Condensation', 'Evaporation', 'Precipitation', 'Collection'], answer: 'Condensation', explain: 'Warm water vapor in the air cools on the cold glass and condenses into drops.' },
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Snowfall', interactive: true, prompt: 'Rain, snow, and hail falling to the ground are all examples of:', choices: ['Precipitation', 'Evaporation', 'Condensation', 'Collection'], answer: 'Precipitation', explain: 'Any form of water falling from clouds to Earth is precipitation.' },
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Cycle energy', prompt: 'What heat source powers the water cycle by warming water on Earth?', choices: ['The Sun', 'The Moon', 'Tree roots', 'Streetlights'], answer: 'The Sun', explain: 'Heat energy from the Sun drives evaporation and keeps the water cycle moving.' },
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Clouds', prompt: 'What are clouds in the sky made of?', choices: ['Tiny water droplets or ice crystals', 'Cotton balls', 'Smoke from cars', 'White sand'], answer: 'Tiny water droplets or ice crystals', explain: 'Clouds form when billions of tiny condensed water droplets or ice crystals group together.' },
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Fog', prompt: 'What is fog on a chilly morning?', choices: ['A cloud that forms near the ground', 'Dry desert dust', 'Frozen ocean waves', 'Melted snow'], answer: 'A cloud that forms near the ground', explain: 'Fog is simply a low cloud made of tiny water droplets floating near the ground.' },
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Hail', prompt: 'Balls of ice that form inside strong thunderstorm clouds and fall to the ground are called:', choices: ['Hail', 'Dew', 'Mist', 'Steam'], answer: 'Hail', explain: 'Strong winds inside storm clouds toss raindrops up into freezing air to form hailstones.' },
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Snow', prompt: 'For snow to fall instead of rain, the air temperature from the cloud to the ground must be:', choices: ['Below freezing', 'Boiling hot', 'Completely dry', 'Above 100°F'], answer: 'Below freezing', explain: 'Ice crystals stay frozen as snowflakes when the air stays at or below 0°C (32°F).' },
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Sleet', prompt: 'Raindrops that freeze into tiny ice pellets before hitting the ground are called:', choices: ['Sleet', 'Fog', 'Steam', 'Dew'], answer: 'Sleet', explain: 'Sleet forms when falling rain passes through a cold layer of air and freezes.' },
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Dew', prompt: 'Tiny drops of water that form on cool grass early in the morning are called:', choices: ['Dew', 'Hail', 'Sleet', 'Glaciers'], answer: 'Dew', explain: 'Dew forms overnight when water vapor in the air condenses on cool leaves and grass.' },
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Thermometer', prompt: 'Which weather tool measures how hot or cold the air is?', choices: ['Thermometer', 'Rain gauge', 'Wind vane', 'Ruler'], answer: 'Thermometer', explain: 'A thermometer measures temperature in degrees Fahrenheit or Celsius.' },
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Rain gauge', prompt: 'Which weather tool measures how much rain fell during a storm?', choices: ['Rain gauge', 'Thermometer', 'Compass', 'Telescope'], answer: 'Rain gauge', explain: 'A rain gauge collects and measures the depth of rainfall.' },
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Wind vane', prompt: 'What does a wind vane on a rooftop tell you?', choices: ['Wind direction', 'Air temperature', 'Rainfall amount', 'Cloud weight'], answer: 'Wind direction', explain: 'A wind vane spins to point into the direction the wind is blowing from.' },
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Anemometer', prompt: 'What does a spinning weather tool called an anemometer measure?', choices: ['Wind speed', 'Soil depth', 'Moonlight', 'Water saltiness'], answer: 'Wind speed', explain: 'An anemometer’s cups spin faster when the wind blows harder, measuring wind speed.' },
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Weather', prompt: 'What is happening in the sky right now, such as sunny skies or a rainstorm today, is called:', choices: ['Weather', 'Climate', 'Gravity', 'Orbit'], answer: 'Weather', explain: 'Weather describes the day-to-day conditions of the atmosphere.' },
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Climate', prompt: 'The usual pattern of weather in a place over many years is called its:', choices: ['Climate', 'Puddle', 'Forecast', 'Breeze'], answer: 'Climate', explain: 'Climate is the long-term average weather of a region over decades.' },
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Freshwater source', prompt: 'Where can people find freshwater to drink and water crops?', choices: ['Rivers and lakes', 'Salty oceans', 'Dry lava rocks', 'Iron mines'], answer: 'Rivers and lakes', explain: 'Rivers, lakes, and underground aquifers hold freshwater that people and plants need.' },
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Glacier', prompt: 'A huge, slow-moving river of frozen ice on land is called a:', choices: ['Glacier', 'Geyser', 'Cloud', 'Puddle'], answer: 'Glacier', explain: 'Glaciers store a large share of Earth’s freshwater as thick ice.' },
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Water gravity', prompt: 'What force pulls rain down from clouds and makes rivers flow downhill?', choices: ['Gravity', 'Magnetism', 'Electricity', 'Sunlight'], answer: 'Gravity', explain: 'Earth’s gravity pulls precipitation downward and guides runoff toward the sea.' },
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Faster evaporation', prompt: 'Under which weather conditions will a wet towel dry the fastest outside?', choices: ['Warm, sunny, and windy', 'Cold, dark, and damp', 'Freezing and snowy', 'Foggy and still'], answer: 'Warm, sunny, and windy', explain: 'Heat and moving air speed up evaporation so water dries much faster.' },
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Water conservation', prompt: 'Which habit helps save freshwater at home?', choices: ['Turn off the faucet while brushing teeth', 'Leave the garden hose running all day', 'Take hour-long showers', 'Pour clean water onto the sidewalk'], answer: 'Turn off the faucet while brushing teeth', explain: 'Turning off the tap while brushing can save gallons of freshwater every day.' },
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Continuous cycle', prompt: 'Why is the movement of water on Earth called a water CYCLE?', choices: ['It keeps repeating over and over', 'It only happens in summer', 'Water disappears forever after rain', 'It only works on bicycles'], answer: 'It keeps repeating over and over', explain: 'Water moves continuously from Earth to the sky and back again without stopping.' },
    { grade: 3, topic: 'watercycle', label: 'WATER CYCLE', key: 'Drought', prompt: 'A long period of time with very little or no rainfall is called a:', choices: ['Drought', 'Flood', 'Blizzard', 'Hurricane'], answer: 'Drought', explain: 'A drought happens when a region goes a long time without enough precipitation.' },

    // Grade 3 — States of Matter (26 new)
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Liquid', interactive: true, prompt: 'Milk, orange juice, and rain are all examples of which state of matter?', choices: ['Liquid', 'Solid', 'Gas', 'Light'], answer: 'Liquid', explain: 'Milk, juice, and rain are liquids that can flow and be poured.' },
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Gas', interactive: true, prompt: 'Air inside a balloon and helium are examples of which state of matter?', choices: ['Gas', 'Solid', 'Liquid', 'Metal'], answer: 'Gas', explain: 'Air and helium are gases that spread out to fill the balloon.' },
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Solid example', interactive: true, prompt: 'A wooden block, a pencil, and a rock are all examples of which state of matter?', choices: ['Solid', 'Liquid', 'Gas', 'Shadow'], answer: 'Solid', explain: 'Solids keep their own shape unless pushed, cut, or broken.' },
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Liquid flow', interactive: true, prompt: 'Which state of matter pours easily and takes the shape of the cup it is in?', choices: ['Liquid', 'Solid', 'Gas', 'Wood'], answer: 'Liquid', explain: 'Liquids have a set volume, but they flow to match their container’s shape.' },
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Gas fill', interactive: true, prompt: 'Which state of matter spreads out to fill an entire room or balloon?', choices: ['Gas', 'Solid', 'Liquid', 'Ice'], answer: 'Gas', explain: 'Gas has no fixed shape or volume, so it expands to fill all available space.' },
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Solid particles', interactive: true, prompt: 'In which state of matter are the tiny particles packed closely in a neat, fixed pattern?', choices: ['Solid', 'Liquid', 'Gas', 'Steam'], answer: 'Solid', explain: 'Tightly packed particles give solids their firm, fixed shape.' },
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Matter definition', prompt: 'Scientists say matter is anything that:', choices: ['Takes up space and has mass', 'Makes loud music', 'Glows in the dark', 'Moves faster than light'], answer: 'Takes up space and has mass', explain: 'All solids, liquids, and gases are matter because they have mass and volume.' },
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Not matter', prompt: 'Which of these is NOT a kind of matter?', choices: ['Light', 'Water', 'Air', 'Sand'], answer: 'Light', explain: 'Light is a form of energy; it does not have mass or take up space like matter.' },
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Three states', prompt: 'What are the three main states of matter we see every day on Earth?', choices: ['Solid, liquid, and gas', 'Hot, warm, and cold', 'Big, medium, and small', 'Hard, soft, and bumpy'], answer: 'Solid, liquid, and gas', explain: 'Everyday matter around us exists mainly as solids, liquids, or gases.' },
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Water as solid', prompt: 'What do we call water when it is in its solid state?', choices: ['Ice', 'Steam', 'Mist', 'Juice'], answer: 'Ice', explain: 'Frozen water is solid ice.' },
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Water as gas', prompt: 'When liquid water heats up and evaporates, it turns into an invisible gas called:', choices: ['Water vapor', 'Ice cube', 'Frost', 'Hail'], answer: 'Water vapor', explain: 'Water vapor is water in its gas state.' },
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Heating butter', prompt: 'What happens to a stick of solid butter when you heat it in a warm pan?', choices: ['It melts into a liquid', 'It freezes harder', 'It turns into rock', 'It becomes magnetic'], answer: 'It melts into a liquid', explain: 'Adding heat causes solid butter to melt into a liquid.' },
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Cooling juice', prompt: 'What happens to liquid juice when you put it in a freezer overnight?', choices: ['It freezes into a solid', 'It boils into gas', 'It disappears into air', 'It turns into sand'], answer: 'It freezes into a solid', explain: 'Removing heat cools liquid juice until it freezes into a solid.' },
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Reversible change', prompt: 'Which change can be reversed just by cooling it back down?', choices: ['Melting an ice cube', 'Burning a piece of wood', 'Baking a cake', 'Toasting bread'], answer: 'Melting an ice cube', explain: 'Melted ice can be refrozen into solid ice again, making it a reversible change.' },
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Property', prompt: 'Which list shows observable properties of a solid object?', choices: ['Color, texture, and hardness', 'Tuesday, Friday, and Sunday', 'North, south, and east', 'Orbit, comet, and star'], answer: 'Color, texture, and hardness', explain: 'We observe and sort matter by properties like color, texture, hardness, and size.' },
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Texture', prompt: 'How an object feels when you touch it—like smooth, rough, or bumpy—is its:', choices: ['Texture', 'Mass', 'Volume', 'Temperature'], answer: 'Texture', explain: 'Texture describes the surface feel of an object.' },
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Balance scale', prompt: 'Which science tool is best for comparing the mass of two rocks?', choices: ['Balance scale', 'Thermometer', 'Telescope', 'Wind vane'], answer: 'Balance scale', explain: 'A pan balance compares mass by showing which side holds more matter.' },
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Graduated cylinder', prompt: 'What does a measuring cup or graduated cylinder measure?', choices: ['Volume of a liquid', 'Temperature of air', 'Speed of wind', 'Brightness of light'], answer: 'Volume of a liquid', explain: 'Measuring cups and graduated cylinders measure how much space a liquid takes up.' },
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Magnetism', prompt: 'Which object will be pulled toward a bar magnet?', choices: ['Iron paperclip', 'Wooden pencil', 'Plastic eraser', 'Glass marble'], answer: 'Iron paperclip', explain: 'Magnets attract metals that contain iron, nickel, or cobalt, such as iron paperclips.' },
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Non-magnetic', prompt: 'Which object will NOT stick to a magnet?', choices: ['Rubber ball', 'Steel nail', 'Iron screw', 'Metal paperclip'], answer: 'Rubber ball', explain: 'Rubber is not magnetic, while iron and steel objects are attracted to magnets.' },
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Buoyancy float', prompt: 'Which object is most likely to float on top of water?', choices: ['Cork stopper', 'Heavy iron bolt', 'Solid rock', 'Metal coin'], answer: 'Cork stopper', explain: 'Cork is less dense than water, so it floats on the surface.' },
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Buoyancy sink', prompt: 'Which object is most likely to sink to the bottom of a bucket of water?', choices: ['Metal key', 'Inflated beach ball', 'Foam block', 'Dry leaf'], answer: 'Metal key', explain: 'A solid metal key is denser than water, so it sinks.' },
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Dissolving', prompt: 'Which solid dissolves when you stir it into a cup of warm water?', choices: ['Sugar', 'Pebbles', 'Sand', 'Plastic beads'], answer: 'Sugar', explain: 'Sugar breaks into tiny invisible particles and mixes evenly into water.' },
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Separating mixture', prompt: 'What is the fastest way to separate iron paperclips from a bowl of dry sand?', choices: ['Use a magnet', 'Freeze the bowl', 'Add more sand', 'Shine a flashlight on it'], answer: 'Use a magnet', explain: 'A magnet pulls out the magnetic iron paperclips while leaving the sand behind.' },
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Air has mass', prompt: 'What happens to the mass of a deflated soccer ball when you pump air into it?', choices: ['It weighs slightly more', 'It has zero mass', 'It turns into a liquid', 'It shrinks in size'], answer: 'It weighs slightly more', explain: 'Even though air is invisible, it is matter and has mass.' },
    { grade: 3, topic: 'matter', label: 'STATES OF MATTER', key: 'Flexible material', prompt: 'Which material is flexible and can stretch without breaking easily?', choices: ['Rubber band', 'Brick', 'Glass plate', 'Wooden ruler'], answer: 'Rubber band', explain: 'Rubber is flexible and elastic, allowing it to bend and stretch.' },

    // Grade 3 — Circuits (26 new)
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Battery power', interactive: true, prompt: 'Which part of a circuit pushes electric energy through the wires?', choices: ['Battery', 'Closed (complete loop)', 'Wooden block', 'Paper cup'], answer: 'Battery', explain: 'A battery is the power source that pushes electric current around a circuit.' },
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Closed loop', interactive: true, prompt: 'What kind of path must electricity have so a bulb can light up?', choices: ['Closed (complete loop)', 'Battery', 'Broken wire', 'Open gap'], answer: 'Closed (complete loop)', explain: 'Electric current can only flow around a complete, unbroken closed loop.' },
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Power source', interactive: true, prompt: 'If a flashlight stops glowing because its power source is dead, what part should you replace?', choices: ['Battery', 'Closed (complete loop)', 'Plastic handle', 'Glass cover'], answer: 'Battery', explain: 'Replacing a drained battery restores electrical energy to the flashlight.' },
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Complete path', interactive: true, prompt: 'When you flip a light switch ON, you create a:', choices: ['Closed (complete loop)', 'Battery', 'Magnet pole', 'Static shock'], answer: 'Closed (complete loop)', explain: 'Flipping a switch ON closes the gap so electricity flows in a complete loop.' },
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Wire job', prompt: 'What is the job of the metal wire in a simple electric circuit?', choices: ['Carry electricity around the loop', 'Store food for the bulb', 'Cool down the battery', 'Block all energy'], answer: 'Carry electricity around the loop', explain: 'Metal wires act as pathways that carry electric current from the battery to the bulb and back.' },
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Lightbulb', prompt: 'When electricity flows through a working lightbulb, it mainly produces:', choices: ['Light energy', 'Water vapor', 'Gravity', 'Sound waves'], answer: 'Light energy', explain: 'A lightbulb transforms electrical energy into bright light energy (and some heat).' },
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Battery poles', prompt: 'What are the two ends of a battery called?', choices: ['Positive (+) and negative (-)', 'North and south', 'Hot and cold', 'Top and bottom'], answer: 'Positive (+) and negative (-)', explain: 'Every battery has a positive (+) terminal and a negative (-) terminal.' },
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Two terminals', prompt: 'To make a simple circuit work, wires must connect the bulb to:', choices: ['Both ends of the battery', 'Only the positive end', 'Only the plastic wrapper', 'A wooden desk'], answer: 'Both ends of the battery', explain: 'Electricity must leave one end of the battery, pass through the bulb, and return to the other end.' },
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Broken bulb', prompt: 'What happens in a single-loop circuit if the wire comes loose from the battery?', choices: ['The circuit becomes open and stops flowing', 'The bulb glows twice as bright', 'The battery turns into ice', 'The wire melts into water'], answer: 'The circuit becomes open and stops flowing', explain: 'A loose wire creates a gap, opening the circuit and turning off the bulb.' },
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Metal conductor', prompt: 'Which household item can let electricity pass through it easily?', choices: ['Aluminum foil', 'Plastic straw', 'Rubber glove', 'Cotton sock'], answer: 'Aluminum foil', explain: 'Metals like aluminum are good conductors that let electricity flow.' },
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Insulator material', prompt: 'Which material blocks electricity and is used to cover wire cords safely?', choices: ['Rubber', 'Copper', 'Silver', 'Iron'], answer: 'Rubber', explain: 'Rubber is an insulator that stops electricity from shocking your hand.' },
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Wood insulator', prompt: 'What happens if you place a dry wooden craft stick in the middle of a circuit gap?', choices: ['The bulb will NOT light up', 'The bulb will shine brighter', 'The wood will turn into copper', 'The battery will recharge'], answer: 'The bulb will NOT light up', explain: 'Dry wood is an insulator, so electricity cannot travel across it to complete the loop.' },
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Electrical safety water', prompt: 'Why should you NEVER touch a plugged-in toaster or light switch with wet hands?', choices: ['Water can conduct electricity and cause a shock', 'Water makes the toaster float', 'Water turns off the Sun', 'Water freezes the wires'], answer: 'Water can conduct electricity and cause a shock', explain: 'Tap water conducts electricity, making wet hands near outlets very dangerous.' },
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Wall outlet safety', prompt: 'What is the safest rule to follow around electrical wall outlets?', choices: ['Only plug in approved electrical plugs', 'Test outlets with metal forks', 'Pull cords by yanking the wire', 'Splash water near outlets'], answer: 'Only plug in approved electrical plugs', explain: 'Wall outlets carry strong electricity; never put fingers or metal objects into them.' },
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Buzzer', prompt: 'When electricity flows through a doorbell buzzer, it turns into:', choices: ['Sound energy', 'Ice crystals', 'Plant food', 'Sunlight'], answer: 'Sound energy', explain: 'A buzzer transforms electrical energy into vibrations we hear as sound.' },
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Motor', prompt: 'An electric fan uses a motor to turn electricity into:', choices: ['Motion energy', 'Light only', 'Water vapor', 'Gravity'], answer: 'Motion energy', explain: 'Electric motors convert electrical energy into spinning motion.' },
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Magnet poles', prompt: 'What are the two poles on every bar magnet called?', choices: ['North and south', 'East and west', 'Up and down', 'Fast and slow'], answer: 'North and south', explain: 'Every magnet has a north pole and a south pole where magnetic pull is strongest.' },
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Opposite poles', prompt: 'What happens when the north pole of one magnet is brought close to the south pole of another magnet?', choices: ['Attract (pull together)', 'Repel (push apart)', 'Melt into liquid', 'Stop being magnetic'], answer: 'Attract (pull together)', explain: 'Opposite magnetic poles attract and pull toward each other.' },
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Same poles', prompt: 'What happens when you push two north poles of bar magnets toward each other?', choices: ['Repel (push apart)', 'Attract (pull together)', 'Snap into one magnet', 'Turn into plastic'], answer: 'Repel (push apart)', explain: 'Like magnetic poles (north-north or south-south) repel and push away.' },
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Magnetic force', prompt: 'How is magnetic force special compared to pushing a box with your hands?', choices: ['Without touching', 'It only works underwater', 'It only works in the dark', 'It needs a battery'], answer: 'Without touching', explain: 'Magnets can push or pull magnetic objects across a distance without touching them.' },
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Static balloon', prompt: 'Why can a balloon stick to a wall after you rub it on a wool sweater?', choices: ['Static electricity', 'Glue on the wall', 'Gravity pulling sideways', 'Water vapor'], answer: 'Static electricity', explain: 'Rubbing transfers electric charges, creating static electricity that attracts the balloon to the wall.' },
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Lightning', prompt: 'What causes a bright bolt of lightning during a thunderstorm?', choices: ['Static electricity in storm clouds', 'Planets bumping together', 'Giant batteries underground', 'Hot lava in the sky'], answer: 'Static electricity in storm clouds', explain: 'Lightning is a giant spark of static electricity jumping between clouds or to the ground.' },
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Compass', prompt: 'What is inside a magnetic compass that helps its needle point north?', choices: ['A tiny magnet', 'A small battery', 'A lightbulb', 'A drop of rain'], answer: 'A tiny magnet', explain: 'A compass needle is a lightweight magnet that lines up with Earth’s magnetic field.' },
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Solar panel', prompt: 'Where does a solar-powered calculator get the energy to run?', choices: ['Sunlight', 'Wind', 'Gasoline', 'Ice'], answer: 'Sunlight', explain: 'Solar cells turn light energy into electrical energy to power the calculator.' },
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'Switch off', prompt: 'What does turning a classroom light switch OFF do?', choices: ['Opens the circuit to save energy', 'Closes the circuit tighter', 'Adds another battery', 'Breaks the lightbulb'], answer: 'Opens the circuit to save energy', explain: 'Turning a switch OFF opens the circuit so electricity stops flowing.' },
    { grade: 3, topic: 'circuits', label: 'CIRCUITS', key: 'More batteries', prompt: 'If you safely add a second battery in line with the first in a flashlight circuit, what happens to the bulb?', choices: ['The bulb glows brighter', 'The bulb turns into ice', 'The circuit opens', 'The wire turns to rubber'], answer: 'The bulb glows brighter', explain: 'Adding another battery in series provides more electrical push, making the bulb shine brighter.' },

    // Expanded Grade 4 Bank (T7.6b: 83 new -> 20 Grade 4 per topic, 100 total)
    // Grade 4 — Solar System & Light/Earth Patterns (16 new -> 20 total)
    { grade: 4, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Sun light energy', interactive: true, prompt: 'Which object transfers light and heat energy across space to power weather and life on Earth?', choices: ['Sun', 'Mercury', 'Earth', 'Jupiter'], answer: 'Sun', explain: 'The Sun radiates light and thermal energy through space to Earth.' },
    { grade: 4, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Earth oceans', interactive: true, prompt: 'Which planet has tectonic plates, shifting continents, and vast liquid oceans?', choices: ['Earth', 'Mercury', 'Jupiter', 'Sun'], answer: 'Earth', explain: 'Earth’s active crust and liquid water make it unique among the planets.' },
    { grade: 4, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Jupiter moons', interactive: true, prompt: 'Which massive gas planet has dozens of moons, including volcanic Io and icy Europa?', choices: ['Jupiter', 'Mercury', 'Earth', 'Sun'], answer: 'Jupiter', explain: 'Jupiter’s strong gravity holds a huge family of moons in orbit.' },
    { grade: 4, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Mercury fast orbit', interactive: true, prompt: 'Which planet races around the Sun fastest, completing one orbit in just 88 Earth days?', choices: ['Mercury', 'Earth', 'Jupiter', 'Sun'], answer: 'Mercury', explain: 'Because Mercury is closest to the Sun, it travels along the shortest, fastest orbit.' },
    { grade: 4, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Light reflection vision', prompt: 'How are our eyes able to see the Moon or a desk in a lit room?', choices: ['Light reflects off the object into our eyes', 'Our eyes shoot beams of light at the object', 'Sound waves bounce into our eyes', 'Gravity pulls pictures to our eyes'], answer: 'Light reflects off the object into our eyes', explain: 'Objects become visible when light reflects off their surfaces and enters our eyes.' },
    { grade: 4, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Light straight line', prompt: 'How does light travel from the Sun or a flashlight through empty space?', choices: ['In straight lines as waves', 'In zigzag spirals', 'Only around corners', 'By riding on wind currents'], answer: 'In straight lines as waves', explain: 'Light travels in straight-line electromagnetic waves until it hits a surface or new medium.' },
    { grade: 4, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Refraction', prompt: 'Why does a straw look bent when you place it in a clear glass of water?', choices: ['Light bends (refracts) as it enters water', 'The water melts the plastic straw', 'Gravity snaps the straw in half', 'Air bubbles erase part of the straw'], answer: 'Light bends (refracts) as it enters water', explain: 'Refraction happens when light changes speed and bends as it moves between air and water.' },
    { grade: 4, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Outer gas giants', prompt: 'Which four planets are the large outer planets made mostly of gas and ice?', choices: ['Jupiter, Saturn, Uranus, Neptune', 'Mercury, Venus, Earth, Mars', 'Earth, Mars, Jupiter, Saturn', 'Mercury, Uranus, Neptune, Venus'], answer: 'Jupiter, Saturn, Uranus, Neptune', explain: 'The four outer planets beyond the asteroid belt are gas and ice giants.' },
    { grade: 4, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Asteroid belt', prompt: 'Where is the main asteroid belt located in our Solar System?', choices: ['Between Mars and Jupiter', 'Between Earth and the Moon', 'Inside the Sun’s core', 'Beyond Neptune’s orbit'], answer: 'Between Mars and Jupiter', explain: 'Millions of rocky asteroids orbit the Sun in a wide belt between Mars and Jupiter.' },
    { grade: 4, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Uranus tilt', prompt: 'Which ice giant spins almost completely on its side like a rolling ball?', choices: ['Uranus', 'Mercury', 'Mars', 'Venus'], answer: 'Uranus', explain: 'Uranus has an extreme axial tilt of about 98 degrees, making it roll along its orbit.' },
    { grade: 4, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Rock layers age', prompt: 'In undisturbed sedimentary rock layers on Earth, where are the OLDEST fossils usually found?', choices: ['In the bottom layers', 'In the very top layer', 'Only inside clouds', 'Floating on the ocean'], answer: 'In the bottom layers', explain: 'New sediment piles on top of older sediment, so deeper undisturbed layers are older.' },
    { grade: 4, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Marine fossil on mountain', prompt: 'If geologists find ancient seashell fossils high on a desert mountain, what does that prove?', choices: ['The area was once covered by water', 'Seashells can fly up mountains', 'Mountains always grow underwater today', 'Wind carried modern oceans to the peak'], answer: 'The area was once covered by water', explain: 'Rock layers and fossils record how Earth’s landscapes changed over millions of years.' },
    { grade: 4, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Ring of Fire', prompt: 'Where do most of Earth’s earthquakes and volcanoes happen?', choices: ['Along boundaries where crustal plates meet', 'Only at the North and South Poles', 'Strictly in the middle of flat plains', 'Randomly with no geographic pattern'], answer: 'Along boundaries where crustal plates meet', explain: 'Mapping earthquakes and volcanoes reveals they cluster along tectonic plate boundaries.' },
    { grade: 4, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Earthquake hazard', prompt: 'How can engineers design buildings to better survive earthquakes?', choices: ['Use flexible frames and strong foundations', 'Build only on loose wet sand', 'Make roofs as heavy as possible', 'Remove all support beams'], answer: 'Use flexible frames and strong foundations', explain: 'Earthquake-resistant buildings absorb shaking with braced, flexible structures.' },
    { grade: 4, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Solar energy transfer', prompt: 'When sunlight hits a dark rock on Mars or Earth, what energy transfer occurs?', choices: ['Light energy transforms into thermal (heat) energy', 'Sound energy turns into magnetism', 'Gravity turns into liquid water', 'Electricity turns into rock'], answer: 'Light energy transforms into thermal (heat) energy', explain: 'Dark surfaces absorb light energy and convert it into heat.' },
    { grade: 4, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Digitized space signal', prompt: 'How do Mars rovers send photos millions of miles back to scientists on Earth?', choices: ['As digitized patterns of radio waves', 'By dropping paper letters in space', 'Through long copper wires', 'Using underwater sound pulses'], answer: 'As digitized patterns of radio waves', explain: 'Rovers encode images into digital 1s and 0s and transmit them via radio waves.' },

    // Grade 4 — Food Chains & Structures for Survival (17 new -> 20 total)
    { grade: 4, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Sun food web', interactive: true, prompt: 'Which energy source powers the producers that support an entire forest food web?', choices: ['Sun', 'Producers', 'Herbivore', 'Apex predator'], answer: 'Sun', explain: 'Sunlight provides the original energy that producers capture for the whole food web.' },
    { grade: 4, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Producers leaves', interactive: true, prompt: 'Which organisms use leaf structures and sunlight to convert energy into food?', choices: ['Producers', 'Herbivore', 'Apex predator', 'Sun'], answer: 'Producers', explain: 'Producers like trees and grasses have specialized leaves to capture light energy.' },
    { grade: 4, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Herbivore survival', interactive: true, prompt: 'A deer with wide-set eyes to spot danger and flat molars for chewing leaves is a(n):', choices: ['Herbivore', 'Producers', 'Apex predator', 'Sun'], answer: 'Herbivore', explain: 'Deer have external structures suited for eating plants and watching for predators.' },
    { grade: 4, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Apex predator talons', interactive: true, prompt: 'A hawk with sharp talons, hooked beak, and keen eyesight at the top of a meadow web is an:', choices: ['Apex predator', 'Herbivore', 'Producers', 'Sun'], answer: 'Apex predator', explain: 'Sharp talons and forward-facing eyes help apex predators hunt prey effectively.' },
    { grade: 4, topic: 'foodchain', label: 'FOOD CHAINS', key: 'External structure', prompt: 'Which of these is an EXTERNAL structure that helps a cactus survive in a dry desert?', choices: ['Sharp spines and waxy skin', 'A beating heart', 'Lungs for breathing air', 'A wooden skeleton'], answer: 'Sharp spines and waxy skin', explain: 'Spines protect cacti from thirsty animals, and waxy skin reduces water loss.' },
    { grade: 4, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Internal structure heart', prompt: 'What is the main function of an animal’s heart, an internal structure?', choices: ['Pump blood carrying oxygen and nutrients', 'Digest solid food into mush', 'Hold the body upright like bones', 'Store sunlight in the skin'], answer: 'Pump blood carrying oxygen and nutrients', explain: 'The heart pumps blood throughout the body to deliver oxygen and nutrients to cells.' },
    { grade: 4, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Internal structure lungs', prompt: 'Which internal organs take in oxygen from the air and release carbon dioxide?', choices: ['Lungs', 'Stomach', 'Kidneys', 'Bones'], answer: 'Lungs', explain: 'Lungs allow land animals to exchange oxygen and carbon dioxide with the air.' },
    { grade: 4, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Plant stem xylem', prompt: 'How does water absorbed by a plant’s roots reach its highest leaves?', choices: ['Through tiny tube-like vessels inside the stem', 'By falling downward from the flowers', 'Through the plant’s shadow', 'By jumping through the air'], answer: 'Through tiny tube-like vessels inside the stem', explain: 'Internal stem tubes (xylem) transport water and minerals upward from roots to leaves.' },
    { grade: 4, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Plant bark', prompt: 'How does tough outer bark help a tree survive in its environment?', choices: ['Protects inner tissues from insects and weather', 'Absorbs sunlight instead of leaves', 'Pumps rainwater out of clouds', 'Hunts small animals for food'], answer: 'Protects inner tissues from insects and weather', explain: 'Bark is an external protective layer shielding the tree’s living inner stem.' },
    { grade: 4, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Sensory receptors', prompt: 'When a mouse smells a nearby fox and darts into its burrow, which body part processes that information?', choices: ['The brain', 'The tail', 'The claws', 'The ribs'], answer: 'The brain', explain: 'Sensory receptors send signals to the brain, which interprets danger and triggers a response.' },
    { grade: 4, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Animal whiskers', prompt: 'How do a cat’s sensitive whiskers help it survive, especially at night?', choices: ['Detect nearby objects and tight spaces by touch', 'Make food using moonlight', 'Pump blood to the paws', 'Help the cat fly short distances'], answer: 'Detect nearby objects and tight spaces by touch', explain: 'Whiskers are specialized sensory structures that send touch signals to the brain.' },
    { grade: 4, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Echolocation', prompt: 'How do bats find flying insects in pitch-dark night skies?', choices: ['Listening to echoes of high-pitched sound waves', 'Using bright flashlights on their wings', 'Tasting the dirt below them', 'Following magnetic compasses'], answer: 'Listening to echoes of high-pitched sound waves', explain: 'Bats use echolocation, sending sound waves and listening to echoes bouncing off prey.' },
    { grade: 4, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Instinct', prompt: 'A spider spinning a complex web without ever being taught is an example of an:', choices: ['Instinct', 'Learned behavior', 'Fossil', 'Chemical change'], answer: 'Instinct', explain: 'Instincts are inherited behaviors animals are born knowing how to do.' },
    { grade: 4, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Learned behavior', prompt: 'A young sea otter watching its mother use a rock to crack open clams is developing a:', choices: ['Learned behavior', 'External bone', 'Gravity pull', 'Weather pattern'], answer: 'Learned behavior', explain: 'Learned behaviors come from experience, practice, or observing other animals.' },
    { grade: 4, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Seed dispersal', prompt: 'Why do maple trees grow winged seeds that spin like tiny helicopters in the wind?', choices: ['To carry seeds away to new ground with space and light', 'To scare away birds from nests', 'To dig deep underground tunnels', 'To collect rain in the winter'], answer: 'To carry seeds away to new ground with space and light', explain: 'Seed dispersal helps young plants grow where they do not compete with the parent tree.' },
    { grade: 4, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Nocturnal eyes', prompt: 'Why do nocturnal predators like owls have very large eyes?', choices: ['To gather as much dim night light as possible', 'To block out all sunlight forever', 'To hear quiet footsteps better', 'To store extra drinking water'], answer: 'To gather as much dim night light as possible', explain: 'Large eyes let more light enter, helping nocturnal animals see prey in low light.' },
    { grade: 4, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Secondary consumer', prompt: 'In the chain Algae -> Minnow -> Heron, what role does the minnow play?', choices: ['Primary consumer (eats producers)', 'Decomposer', 'Producer', 'Apex predator'], answer: 'Primary consumer (eats producers)', explain: 'Minnows eat algae (producers), making them primary consumers that pass energy to herons.' },

    // Grade 4 — Water Cycle, Weathering & Erosion (17 new -> 20 total)
    { grade: 4, topic: 'watercycle', label: 'WATER CYCLE', key: 'Solar evaporation', interactive: true, prompt: 'Which water cycle process transfers solar heat energy into rising water vapor?', choices: ['Evaporation', 'Condensation', 'Precipitation', 'Collection'], answer: 'Evaporation', explain: 'Heat energy from the Sun drives evaporation, lifting liquid water into the atmosphere as gas.' },
    { grade: 4, topic: 'watercycle', label: 'WATER CYCLE', key: 'High altitude clouds', interactive: true, prompt: 'As warm moist air rises over a mountain and cools, which process forms clouds?', choices: ['Condensation', 'Evaporation', 'Precipitation', 'Collection'], answer: 'Condensation', explain: 'Cooling water vapor condenses around tiny dust particles to form clouds.' },
    { grade: 4, topic: 'watercycle', label: 'WATER CYCLE', key: 'Mountain rainfall', interactive: true, prompt: 'Which stage delivers water from clouds onto mountains, starting rivers and erosion?', choices: ['Precipitation', 'Evaporation', 'Condensation', 'Collection'], answer: 'Precipitation', explain: 'Precipitation falls onto high land and feeds streams and rivers that shape valleys.' },
    { grade: 4, topic: 'watercycle', label: 'WATER CYCLE', key: 'Basin collection', interactive: true, prompt: 'After flowing down rivers and carving canyons, water gathers in oceans during:', choices: ['Collection', 'Evaporation', 'Condensation', 'Precipitation'], answer: 'Collection', explain: 'Oceans, lakes, and basins store water during collection until it evaporates again.' },
    { grade: 4, topic: 'watercycle', label: 'WATER CYCLE', key: 'Weathering definition', prompt: 'The slow breaking down of solid rock into smaller pieces by water, wind, ice, or roots is called:', choices: ['Weathering', 'Deposition', 'Condensation', 'Magnetism'], answer: 'Weathering', explain: 'Weathering breaks rock in place into smaller fragments called sediment.' },
    { grade: 4, topic: 'watercycle', label: 'WATER CYCLE', key: 'Erosion definition', prompt: 'When flowing rivers, wind, or glaciers carry broken rock and soil to a new place, that is:', choices: ['Erosion', 'Weathering', 'Freezing', 'Evaporation'], answer: 'Erosion', explain: 'Erosion is the movement of weathered sediment from one location to another.' },
    { grade: 4, topic: 'watercycle', label: 'WATER CYCLE', key: 'Deposition definition', prompt: 'When a slowing river drops its load of sand and mud at its mouth, that process is called:', choices: ['Deposition', 'Weathering', 'Evaporation', 'Melting'], answer: 'Deposition', explain: 'Deposition happens when moving water or wind slows down and drops sediment.' },
    { grade: 4, topic: 'watercycle', label: 'WATER CYCLE', key: 'Ice wedging', prompt: 'How does water freezing inside a crack in a boulder break the rock apart?', choices: ['Water expands when it freezes and pushes the crack wider', 'Ice melts the rock into lava', 'Frozen water shrinks and glues the rock', 'Ice pulls the rock with magnetism'], answer: 'Water expands when it freezes and pushes the crack wider', explain: 'Frost wedging happens because water expands as it freezes, prying rock cracks apart.' },
    { grade: 4, topic: 'watercycle', label: 'WATER CYCLE', key: 'Root wedging', prompt: 'How can a growing tree cause physical weathering to a sidewalk or rocky cliff?', choices: ['Expanding roots push into cracks and split the rock', 'Leaves evaporate the concrete', 'Tree shadows freeze the ground', 'Flowers dissolve metal pipes'], answer: 'Expanding roots push into cracks and split the rock', explain: 'As plant roots grow thicker inside tiny cracks, they exert force that breaks rock.' },
    { grade: 4, topic: 'watercycle', label: 'WATER CYCLE', key: 'River canyon', prompt: 'How did the Colorado River help carve the deep Grand Canyon over millions of years?', choices: ['Moving water eroded rock layer by layer', 'A single rainstorm washed it away in one day', 'Earthquakes filled it with ice', 'Ocean tides pushed sand uphill'], answer: 'Moving water eroded rock layer by layer', explain: 'Fast-flowing river water carrying sand and pebbles steadily eroded the canyon rock.' },
    { grade: 4, topic: 'watercycle', label: 'WATER CYCLE', key: 'River delta', prompt: 'What fan-shaped landform builds up where a river slows down and deposits sediment into the sea?', choices: ['Delta', 'Volcano', 'Glacier', 'Crater'], answer: 'Delta', explain: 'A delta forms by deposition when a river slows as it enters a lake or ocean.' },
    { grade: 4, topic: 'watercycle', label: 'WATER CYCLE', key: 'Plants prevent erosion', prompt: 'Why do hillsides covered with grass and tree roots experience much less soil erosion during rainstorms?', choices: ['Roots hold the soil firmly in place', 'Grass blocks gravity from working', 'Leaves turn mud into solid granite', 'Trees stop rain from falling anywhere'], answer: 'Roots hold the soil firmly in place', explain: 'Plant roots weave through soil and slow runoff, dramatically reducing erosion.' },
    { grade: 4, topic: 'watercycle', label: 'WATER CYCLE', key: 'Wind erosion dunes', prompt: 'In dry deserts and on beaches, wind erodes and deposits loose sand to build:', choices: ['Sand dunes', 'Coral reefs', 'Icebergs', 'Canyons'], answer: 'Sand dunes', explain: 'Wind blows loose sand grains and piles them into shifting ridges called dunes.' },
    { grade: 4, topic: 'watercycle', label: 'WATER CYCLE', key: 'Glacier valley', prompt: 'What distinctive shape does a giant moving glacier carve as it scrapes through a mountain valley?', choices: ['U-shaped valley', 'Flat ocean trench', 'Sharp pyramid peak', 'Circular crater'], answer: 'U-shaped valley', explain: 'Heavy glacial ice scours both the floor and sides of a valley into a broad U-shape.' },
    { grade: 4, topic: 'watercycle', label: 'WATER CYCLE', key: 'Fast vs slow change', prompt: 'Which event changes Earth’s surface RAPIDLY rather than over millions of years?', choices: ['A landslide after heavy rain', 'A river slowly carving a canyon', 'A glacier grinding a mountain', 'Wind smoothing a desert arch'], answer: 'A landslide after heavy rain', explain: 'Landslides, floods, earthquakes, and volcanic eruptions reshape land rapidly.' },
    { grade: 4, topic: 'watercycle', label: 'WATER CYCLE', key: 'Slope and erosion', prompt: 'In a stream-table experiment, how does making the sandy slope steeper affect water erosion?', choices: ['Water flows faster and erodes more soil', 'Water stops moving downhill', 'Less soil washes away', 'The sand turns into ice'], answer: 'Water flows faster and erodes more soil', explain: 'A steeper slope increases water speed and energy, carrying away more sediment.' },
    { grade: 4, topic: 'watercycle', label: 'WATER CYCLE', key: 'Chemical weathering', prompt: 'When slightly acidic rainwater slowly dissolves limestone rock underground, it can form:', choices: ['Caves and sinkholes', 'Sand dunes', 'Volcanic cones', 'Glaciers'], answer: 'Caves and sinkholes', explain: 'Chemical weathering dissolves soluble rocks like limestone, hollowing out caverns.' },

    // Grade 4 — States of Matter, Energy Transfer & Waves (16 new -> 20 total)
    { grade: 4, topic: 'matter', label: 'STATES OF MATTER', key: 'Sound in solid', interactive: true, prompt: 'Through which state of matter do sound waves generally travel the FASTEST because particles are closest?', choices: ['Solid', 'Liquid', 'Gas', 'Vacuum'], answer: 'Solid', explain: 'Tightly packed particles in a solid bump into each other quickly, carrying sound fastest.' },
    { grade: 4, topic: 'matter', label: 'STATES OF MATTER', key: 'Liquid waves', interactive: true, prompt: 'Ripples spreading across a pond move across the surface of which state of matter?', choices: ['Liquid', 'Solid', 'Gas', 'Plasma'], answer: 'Liquid', explain: 'Water waves move up and down across a liquid surface, transferring energy outward.' },
    { grade: 4, topic: 'matter', label: 'STATES OF MATTER', key: 'Gas sound air', interactive: true, prompt: 'When a drum vibrates and pushes air molecules to your ears, sound is traveling through a:', choices: ['Gas', 'Solid', 'Liquid', 'Crystal'], answer: 'Gas', explain: 'Air is a mixture of gases that carries sound vibrations from a source to your ears.' },
    { grade: 4, topic: 'matter', label: 'STATES OF MATTER', key: 'Speed and energy', prompt: 'Two identical bowling balls roll down a lane. Which ball has MORE motion energy?', choices: ['The ball rolling faster', 'The ball rolling slower', 'The ball standing still', 'Both have zero energy'], answer: 'The ball rolling faster', explain: 'The faster an object moves, the more kinetic (motion) energy it possesses.' },
    { grade: 4, topic: 'matter', label: 'STATES OF MATTER', key: 'Collision energy transfer', prompt: 'When a fast-moving marble hits a resting marble, what happens to the energy?', choices: ['Energy transfers to the resting marble, making it move', 'All energy disappears forever', 'Both marbles freeze into ice', 'The resting marble turns into gas'], answer: 'Energy transfers to the resting marble, making it move', explain: 'In a collision, motion energy transfers from one object to another, plus some heat and sound.' },
    { grade: 4, topic: 'matter', label: 'STATES OF MATTER', key: 'Sound vibration', prompt: 'What must happen to a guitar string or tuning fork for it to produce sound?', choices: ['It must vibrate back and forth', 'It must be completely frozen', 'It must glow in the dark', 'It must float in water'], answer: 'It must vibrate back and forth', explain: 'All sounds are caused by vibrating matter sending waves through a medium.' },
    { grade: 4, topic: 'matter', label: 'STATES OF MATTER', key: 'Wave amplitude', prompt: 'On a wave diagram, what does the height (amplitude) of a sound wave tell you?', choices: ['How loud the sound is', 'What color the sound is', 'How cold the air is', 'How heavy the speaker is'], answer: 'How loud the sound is', explain: 'Greater wave amplitude carries more energy and produces a louder sound.' },
    { grade: 4, topic: 'matter', label: 'STATES OF MATTER', key: 'Wavelength', prompt: 'What is the distance from the crest (peak) of one wave to the crest of the next wave called?', choices: ['Wavelength', 'Volume', 'Mass', 'Friction'], answer: 'Wavelength', explain: 'Wavelength is the horizontal distance between two matching points on neighboring waves.' },
    { grade: 4, topic: 'matter', label: 'STATES OF MATTER', key: 'Sound pitch', prompt: 'A tight, short violin string vibrates very rapidly. What kind of pitch does it make?', choices: ['High pitch', 'Low pitch', 'Silent pitch', 'Liquid pitch'], answer: 'High pitch', explain: 'Faster vibrations (higher frequency) produce higher-pitched sounds.' },
    { grade: 4, topic: 'matter', label: 'STATES OF MATTER', key: 'Water wave motion', prompt: 'If a cork floats on deep pond water as a gentle wave passes underneath, how does the cork move?', choices: ['Mostly up and down in place', 'Straight to the bottom', 'Along with the wave forever', 'In a giant square'], answer: 'Mostly up and down in place', explain: 'Waves transfer energy across the water while floating objects bob mostly up and down.' },
    { grade: 4, topic: 'matter', label: 'STATES OF MATTER', key: 'Heat conduction', prompt: 'Why does a metal spoon left in a cup of hot cocoa quickly feel warm at the handle?', choices: ['Heat conducts easily through metal particles', 'Cold air pushes cocoa up the spoon', 'Gravity heats the top of the spoon', 'Plastic covers the inside of the spoon'], answer: 'Heat conducts easily through metal particles', explain: 'Metals are good thermal conductors, transferring heat energy from particle to particle.' },
    { grade: 4, topic: 'matter', label: 'STATES OF MATTER', key: 'Thermal insulator', prompt: 'Why are winter jackets stuffed with fluffy feathers or fleece?', choices: ['They trap air and act as thermal insulators', 'They create electricity in the snow', 'They conduct body heat away faster', 'They pull sunlight from underground'], answer: 'They trap air and act as thermal insulators', explain: 'Thermal insulators slow down heat transfer, keeping warm body heat inside.' },
    { grade: 4, topic: 'matter', label: 'STATES OF MATTER', key: 'Friction heat', prompt: 'When you rub your hands briskly together on a cold day, why do they warm up?', choices: ['Friction converts motion energy into heat energy', 'Your hands absorb ice from the air', 'Magnetism warms your skin', 'Sound waves melt your gloves'], answer: 'Friction converts motion energy into heat energy', explain: 'Friction resists sliding motion and transforms kinetic energy into thermal energy.' },
    { grade: 4, topic: 'matter', label: 'STATES OF MATTER', key: 'Potential energy ramp', prompt: 'A toy car held at the top of a tall ramp has stored energy due to its height. This is:', choices: ['Potential energy', 'Sound energy', 'Light energy', 'Static charge'], answer: 'Potential energy', explain: 'Stored energy based on position or height is potential energy, ready to become motion.' },
    { grade: 4, topic: 'matter', label: 'STATES OF MATTER', key: 'Heat direction', prompt: 'When you drop an ice cube into warm lemonade, which way does heat energy flow?', choices: ['From the warm lemonade into the cold ice', 'From the cold ice into the warm lemonade', 'Heat does not move at all', 'From the table into the sky'], answer: 'From the warm lemonade into the cold ice', explain: 'Thermal energy always flows naturally from warmer objects to cooler objects.' },
    { grade: 4, topic: 'matter', label: 'STATES OF MATTER', key: 'Morse code wave', prompt: 'Sending messages using patterns of short and long flashes of light or beeps is an example of:', choices: ['Using patterns to transfer information', 'Chemical weathering', 'Thermal conduction', 'Erosion by wind'], answer: 'Using patterns to transfer information', explain: 'Morse code and binary digits use repeating wave patterns to communicate information.' },

    // Grade 4 — Circuits & Energy Resources (17 new -> 20 total)
    { grade: 4, topic: 'circuits', label: 'CIRCUITS', key: 'Battery energy source', interactive: true, prompt: 'Which component stores chemical energy and transfers electrical energy into a circuit?', choices: ['Battery', 'Closed (complete loop)', 'Plastic tape', 'Wooden ruler'], answer: 'Battery', explain: 'A battery converts stored chemical energy into electrical energy for the circuit.' },
    { grade: 4, topic: 'circuits', label: 'CIRCUITS', key: 'Closed energy transfer', interactive: true, prompt: 'For electrical energy to transfer from a battery to a motor or bulb, the wires must form a:', choices: ['Closed (complete loop)', 'Battery', 'Broken path', 'Rubber barrier'], answer: 'Closed (complete loop)', explain: 'Electrical currents only transfer energy continuously around a closed loop.' },
    { grade: 4, topic: 'circuits', label: 'CIRCUITS', key: 'Electrical to heat', prompt: 'When you plug in a toaster to brown bread, electrical energy transforms mostly into:', choices: ['Thermal (heat) energy', 'Gravity energy', 'Sound energy only', 'Magnetic ice'], answer: 'Thermal (heat) energy', explain: 'The glowing coils inside a toaster convert electrical energy into heat to toast bread.' },
    { grade: 4, topic: 'circuits', label: 'CIRCUITS', key: 'Electrical to motion', prompt: 'A classroom blender uses electrical energy to spin its blades, turning electricity into:', choices: ['Motion energy', 'Light energy only', 'Chemical frost', 'Water vapor'], answer: 'Motion energy', explain: 'The blender’s electric motor converts electrical energy into kinetic (motion) energy.' },
    { grade: 4, topic: 'circuits', label: 'CIRCUITS', key: 'Electrical to sound', prompt: 'When an electric speaker plays music, electrical energy is converted into:', choices: ['Sound energy', 'Fossil fuel', 'Sunlight', 'Ice crystals'], answer: 'Sound energy', explain: 'Speakers vibrate back and forth using electrical signals to create sound waves.' },
    { grade: 4, topic: 'circuits', label: 'CIRCUITS', key: 'Solar panel conversion', prompt: 'What energy conversion happens inside a rooftop solar panel on a sunny afternoon?', choices: ['Light energy into electrical energy', 'Sound energy into water', 'Wind energy into rocks', 'Gravity into heat'], answer: 'Light energy into electrical energy', explain: 'Photovoltaic solar panels convert sunlight directly into electricity.' },
    { grade: 4, topic: 'circuits', label: 'CIRCUITS', key: 'Wind turbine', prompt: 'How does a giant wind turbine generate electricity for a town?', choices: ['Moving air spins blades connected to a generator', 'It burns coal inside the blades', 'It traps lightning bolts in jars', 'It boils rainwater on top'], answer: 'Moving air spins blades connected to a generator', explain: 'Wind’s motion energy turns the turbine’s generator to produce electrical energy.' },
    { grade: 4, topic: 'circuits', label: 'CIRCUITS', key: 'Hydroelectric dam', prompt: 'What natural energy source powers a hydroelectric power plant at a river dam?', choices: ['Flowing water', 'Burning oil', 'Moonlight', 'Dry desert wind'], answer: 'Flowing water', explain: 'Falling, flowing river water spins turbines to generate hydroelectric power.' },
    { grade: 4, topic: 'circuits', label: 'CIRCUITS', key: 'Renewable resource', prompt: 'Which of these is a RENEWABLE energy resource that nature replaces continuously?', choices: ['Sunlight', 'Coal', 'Natural gas', 'Crude oil'], answer: 'Sunlight', explain: 'Sunlight, wind, and flowing water are renewable resources that do not run out.' },
    { grade: 4, topic: 'circuits', label: 'CIRCUITS', key: 'Nonrenewable fossil fuel', prompt: 'Coal, oil, and natural gas are called NONRENEWABLE resources because they:', choices: ['Take millions of years to form and can run out', 'Regrow every single week', 'Fall from clouds as rain', 'Are made from fresh wind'], answer: 'Take millions of years to form and can run out', explain: 'Fossil fuels formed from ancient organisms over millions of years and cannot be quickly replaced.' },
    { grade: 4, topic: 'circuits', label: 'CIRCUITS', key: 'Fossil fuel impact', prompt: 'What is one major environmental concern with burning fossil fuels for electricity?', choices: ['It releases greenhouse gases and air pollution', 'It stops the wind from blowing', 'It turns oceans into freshwater', 'It makes the Moon disappear'], answer: 'It releases greenhouse gases and air pollution', explain: 'Burning coal, oil, and gas releases carbon dioxide and pollutants into the air.' },
    { grade: 4, topic: 'circuits', label: 'CIRCUITS', key: 'Test conductor', prompt: 'You test four items in a circuit gap: steel paperclip, plastic comb, wooden toothpick, glass bead. Which lights the bulb?', choices: ['Steel paperclip', 'Plastic comb', 'Wooden toothpick', 'Glass bead'], answer: 'Steel paperclip', explain: 'Steel is a metal conductor, while plastic, wood, and glass are electrical insulators.' },
    { grade: 4, topic: 'circuits', label: 'CIRCUITS', key: 'Why copper wires', prompt: 'Why do electricians prefer copper over iron or plastic for house wiring?', choices: ['Copper conducts electricity well and bends easily', 'Copper is an insulator that stops current', 'Copper glows in the dark without power', 'Copper is lighter than air'], answer: 'Copper conducts electricity well and bends easily', explain: 'Copper has low electrical resistance and is flexible enough to run through walls.' },
    { grade: 4, topic: 'circuits', label: 'CIRCUITS', key: 'Series circuit break', prompt: 'In a single-loop (series) circuit with two bulbs, what happens if you unscrew one bulb?', choices: ['Both bulbs go out because the loop is broken', 'The second bulb shines twice as bright', 'The battery turns into a magnet', 'Only the unscrewed bulb stays lit'], answer: 'Both bulbs go out because the loop is broken', explain: 'A series circuit has only one path, so removing one bulb opens the entire circuit.' },
    { grade: 4, topic: 'circuits', label: 'CIRCUITS', key: 'Circuit switch job', prompt: 'Why is a switch included in almost every household electrical device?', choices: ['To safely open and close the circuit on demand', 'To make the battery twice as big', 'To turn copper into rubber', 'To measure the room temperature'], answer: 'To safely open and close the circuit on demand', explain: 'Switches control when current flows so devices only use power when needed.' },
    { grade: 4, topic: 'circuits', label: 'CIRCUITS', key: 'LED efficiency', prompt: 'Why do modern LED lightbulbs save more energy than older incandescent bulbs?', choices: ['They waste much less electrical energy as heat', 'They do not need a closed circuit', 'They run on plain tap water', 'They block light from escaping'], answer: 'They waste much less electrical energy as heat', explain: 'LEDs turn a much higher share of electrical energy into light instead of wasted heat.' },
    { grade: 4, topic: 'circuits', label: 'CIRCUITS', key: 'Circuit troubleshooting', prompt: 'A student builds a battery-wire-bulb circuit, but the bulb will not light. What is the BEST first check?', choices: ['Check for loose wire connections or a dead battery', 'Paint the lightbulb yellow', 'Put the battery in the freezer', 'Wrap the metal wire tips in tape'], answer: 'Check for loose wire connections or a dead battery', explain: 'Troubleshooting starts by verifying a closed path and a working power source.' },

    // Expanded Grade 5 Bank (T7.6b: 81 new -> 20 Grade 5 per topic, 100 total)
    // Grade 5 — Solar System, Gravity, Stars & Sky Patterns (16 new -> 20 total)
    { grade: 5, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Sun apparent brightness', interactive: true, prompt: 'Which average-sized star appears far brighter than giant distant stars simply because it is closest to Earth?', choices: ['Sun', 'Mercury', 'Earth', 'Jupiter'], answer: 'Sun', explain: 'A star’s apparent brightness depends heavily on its distance from Earth; the Sun is vastly closer.' },
    { grade: 5, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Earth gravity direction', interactive: true, prompt: 'On which planet does gravity pull every falling object straight toward the planet’s spherical center?', choices: ['Earth', 'Mercury', 'Jupiter', 'Sun'], answer: 'Earth', explain: 'Earth’s gravitational force pulls objects down toward the center of the Earth from everywhere on the globe.' },
    { grade: 5, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Jupiter strong gravity', interactive: true, prompt: 'Which planet has the strongest surface gravity in our Solar System because it has the greatest mass?', choices: ['Jupiter', 'Mercury', 'Earth', 'Sun'], answer: 'Jupiter', explain: 'More mass creates stronger gravity, so massive Jupiter has the strongest planetary gravity.' },
    { grade: 5, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Mercury temperature swings', interactive: true, prompt: 'Which airless inner planet has extreme hot days and freezing nights because it has almost no atmosphere?', choices: ['Mercury', 'Earth', 'Jupiter', 'Sun'], answer: 'Mercury', explain: 'Without a thick atmosphere to trap heat, Mercury’s night side plunges to freezing temperatures.' },
    { grade: 5, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Gravity toward center', prompt: 'If a child drops a ball in Australia on the opposite side of Earth from California, which way does it fall?', choices: ['Toward the center of Earth', 'Out into deep space', 'Sideways toward the North Pole', 'Upward toward the Moon'], answer: 'Toward the center of Earth', explain: 'Gravity always pulls toward the center of a spherical Earth, so "down" is toward Earth’s center everywhere.' },
    { grade: 5, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Star distance brightness', prompt: 'Star A and Star B give off the exact same amount of light, but Star A looks dimmer from Earth. Why?', choices: ['Star A is farther away from Earth', 'Star A is made of cold rocks', 'Star A orbits inside Earth’s clouds', 'Star A is blocked by Jupiter'], answer: 'Star A is farther away from Earth', explain: 'Light spreads out over distance, so farther stars appear dimmer in our sky.' },
    { grade: 5, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Shadow direction morning', prompt: 'Early in the morning when the Sun is low in the east, which direction does a flagpole’s shadow point?', choices: ['Long and pointing west', 'Short and pointing east', 'Straight up into the sky', 'There is no shadow in the morning'], answer: 'Long and pointing west', explain: 'Shadows always fall opposite the light source and are longest when the Sun is low.' },
    { grade: 5, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Seasonal constellations', prompt: 'Why are constellations like Orion visible in winter night skies but not in summer night skies?', choices: ['Earth’s orbit places different stars on our night side each season', 'Orion melts away during warm weather', 'The Sun moves behind the Moon in summer', 'Stars stop shining for six months'], answer: 'Earth’s orbit places different stars on our night side each season', explain: 'As Earth revolves around the Sun, our nighttime view faces different parts of the galaxy.' },
    { grade: 5, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Daylight hours summer', prompt: 'Why does the Northern Hemisphere have longer daylight hours in June than in December?', choices: ['The Northern Hemisphere tilts toward the Sun in June', 'Earth spins twice as slowly in June', 'The Sun grows twice as large in summer', 'The Moon reflects extra daylight in June'], answer: 'The Northern Hemisphere tilts toward the Sun in June', explain: 'When a hemisphere tilts toward the Sun, the Sun traces a higher, longer arc across the sky.' },
    { grade: 5, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Moon phase cycle', prompt: 'Why does the Moon appear to change shape from crescent to full and back over about a month?', choices: ['We see different amounts of its sunlit half as it orbits Earth', 'Earth’s shadow covers it every night', 'Clouds constantly reshape the Moon', 'The Moon physically shrinks and grows'], answer: 'We see different amounts of its sunlit half as it orbits Earth', explain: 'Half the Moon is always lit by the Sun; its orbit changes how much of that lit half faces Earth.' },
    { grade: 5, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Solar eclipse', prompt: 'What alignment causes a solar eclipse on Earth?', choices: ['The Moon moves directly between the Sun and Earth', 'Earth moves between the Sun and Mars', 'Jupiter blocks the Sun from view', 'The Sun moves between Earth and the Moon'], answer: 'The Moon moves directly between the Sun and Earth', explain: 'During a solar eclipse, the Moon casts its shadow onto a portion of Earth.' },
    { grade: 5, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Lunar eclipse', prompt: 'What happens during a lunar eclipse?', choices: ['Earth moves between the Sun and Moon, casting a shadow on the Moon', 'The Moon blocks the Sun during daytime', 'The Moon crashes into an asteroid', 'The Sun turns off for an hour'], answer: 'Earth moves between the Sun and Moon, casting a shadow on the Moon', explain: 'A lunar eclipse occurs at full moon when Earth blocks direct sunlight from reaching the Moon.' },
    { grade: 5, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Ocean tides', prompt: 'What force is the main cause of daily rising and falling ocean tides on Earth?', choices: ['The Moon’s gravitational pull on Earth’s oceans', 'Underground earthquakes every six hours', 'Whales swimming near shorelines', 'Wind blowing from the North Pole'], answer: 'The Moon’s gravitational pull on Earth’s oceans', explain: 'The Moon’s gravity pulls ocean water into tidal bulges as Earth rotates.' },
    { grade: 5, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Light year', prompt: 'Astronomers measure huge distances between stars in light-years. What is a light-year?', choices: ['The distance light travels in one year', 'The age of a bright yellow star', 'How long it takes Earth to orbit', 'The weight of sunlight on Earth'], answer: 'The distance light travels in one year', explain: 'A light-year is a unit of distance—nearly 6 trillion miles—not a unit of time.' },
    { grade: 5, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Milky Way', prompt: 'What is the name of the spiral galaxy of billions of stars that contains our Solar System?', choices: ['The Milky Way', 'Andromeda', 'Orion’s Belt', 'Halley’s Comet'], answer: 'The Milky Way', explain: 'Our Sun is one of hundreds of billions of stars in the Milky Way galaxy.' },
    { grade: 5, topic: 'solar', label: 'SOLAR SYSTEM', key: 'Why planets stay in orbit', prompt: 'What keeps Earth orbiting the Sun instead of flying off in a straight line into space?', choices: ['A balance of Earth’s forward motion and the Sun’s gravity', 'Magnetic rails hidden in space', 'Air pressure pushing Earth inward', 'Strings of ice connecting planets'], answer: 'A balance of Earth’s forward motion and the Sun’s gravity', explain: 'Forward inertia combined with the Sun’s inward gravitational pull keeps planets in orbit.' },

    // Grade 5 — Food Chains, Photosynthesis & Matter Cycling (16 new -> 20 total)
    { grade: 5, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Sun original energy', interactive: true, prompt: 'The chemical energy in an eagle’s food originally entered the ecosystem from which source?', choices: ['Sun', 'Producers', 'Herbivore', 'Apex predator'], answer: 'Sun', explain: 'All food energy in animals can be traced back to sunlight captured by plants.' },
    { grade: 5, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Producers matter', interactive: true, prompt: 'Which group converts carbon dioxide and water into glucose sugar using light energy?', choices: ['Producers', 'Herbivore', 'Apex predator', 'Sun'], answer: 'Producers', explain: 'Producers perform photosynthesis, building food molecules from air and water.' },
    { grade: 5, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Herbivore energy transfer', interactive: true, prompt: 'Which consumer transfers plant matter directly from producers to meat-eating predators?', choices: ['Herbivore', 'Producers', 'Apex predator', 'Sun'], answer: 'Herbivore', explain: 'Herbivores (primary consumers) eat producers and pass stored energy up the food web.' },
    { grade: 5, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Apex predator balance', interactive: true, prompt: 'Which organism helps keep prey populations from overgrazing plants in an ecosystem?', choices: ['Apex predator', 'Herbivore', 'Producers', 'Sun'], answer: 'Apex predator', explain: 'Apex predators regulate herbivore numbers, helping maintain a healthy ecosystem balance.' },
    { grade: 5, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Plant mass source', prompt: 'Where does a growing tree get MOST of the matter that builds its heavy wood and leaves?', choices: ['From air (carbon dioxide) and water', 'Almost entirely from eating dirt', 'From underground rocks', 'From animal fur'], answer: 'From air (carbon dioxide) and water', explain: 'Plants build most of their mass by combining carbon dioxide from air with water during photosynthesis.' },
    { grade: 5, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Photosynthesis products', prompt: 'What two substances do green plants produce during photosynthesis?', choices: ['Glucose (sugar) and oxygen', 'Carbon dioxide and salt', 'Iron and nitrogen gas', 'Mud and steam'], answer: 'Glucose (sugar) and oxygen', explain: 'Photosynthesis converts water and carbon dioxide into food (glucose) and releases oxygen.' },
    { grade: 5, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Hydroponics proof', prompt: 'Plants can grow healthy in water with air and light—even without soil. What does this demonstrate?', choices: ['Plants get their main growth materials from air and water', 'Plants do not need water to grow', 'Soil is the only food plants eat', 'Sunlight turns water into soil'], answer: 'Plants get their main growth materials from air and water', explain: 'Hydroponic growth proves soil provides support and trace minerals, not the bulk of plant mass.' },
    { grade: 5, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Decomposers cycle matter', prompt: 'What would happen to a forest ecosystem if all bacteria and fungi decomposers suddenly vanished?', choices: ['Dead waste would pile up and soil nutrients would run out', 'Trees would grow ten times faster', 'Herbivores would start making sunlight', 'Rain would stop falling on the forest'], answer: 'Dead waste would pile up and soil nutrients would run out', explain: 'Decomposers break down dead matter and recycle essential nutrients back to producers.' },
    { grade: 5, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Energy pyramid', prompt: 'Why are there usually many more blades of grass than hawks in a prairie ecosystem?', choices: ['Energy is lost as heat at each step up the food chain', 'Hawks eat grass every morning', 'Grass grows only at night', 'Hawks have no predators so they cannot reproduce'], answer: 'Energy is lost as heat at each step up the food chain', explain: 'Organisms use most of their energy for living and warmth, leaving less energy for higher levels.' },
    { grade: 5, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Matter vs energy cycle', prompt: 'How is the movement of MATTER different from the movement of ENERGY in an ecosystem?', choices: ['Matter recycles continuously, while energy flows one way from the Sun', 'Energy recycles forever, while matter disappears', 'Neither matter nor energy moves between organisms', 'Both only exist inside rocks'], answer: 'Matter recycles continuously, while energy flows one way from the Sun', explain: 'Decomposers recycle matter back into soil and air, whereas ecosystems need constant new sunlight.' },
    { grade: 5, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Invasive species', prompt: 'What often happens when a new invasive species with no local predators enters a lake food web?', choices: ['It can crowd out native species and disrupt the food web', 'It immediately turns into a decomposer', 'All native fish double in population', 'The lake water turns into solid ice'], answer: 'It can crowd out native species and disrupt the food web', explain: 'Without natural predators, invasive species can rapidly consume food and harm native wildlife.' },
    { grade: 5, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Animal food uses', prompt: 'Besides getting energy for motion, why do animals need food molecules?', choices: ['Body growth, cell repair, and keeping warm', 'To turn their skin green like leaves', 'To stop gravity from pulling them', 'To generate static lightning'], answer: 'Body growth, cell repair, and keeping warm', explain: 'Animals use food both for energy and as building blocks for growth and body repair.' },
    { grade: 5, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Stomata', prompt: 'Through what microscopic pores on the underside of leaves do plants take in carbon dioxide?', choices: ['Stomata', 'Roots', 'Petals', 'Thorns'], answer: 'Stomata', explain: 'Stomata are tiny leaf openings that let carbon dioxide in and oxygen and water vapor out.' },
    { grade: 5, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Compost pile', prompt: 'Why does a compost bin of kitchen scraps and dead leaves gradually turn into rich dark soil?', choices: ['Decomposers like bacteria, fungi, and worms break down the matter', 'Sunlight melts the leaves into mud', 'Rain washes away all the atoms', 'Magnets pull soil up from below'], answer: 'Decomposers like bacteria, fungi, and worms break down the matter', explain: 'Composting relies on decomposers to recycle organic matter into nutrient-rich humus.' },
    { grade: 5, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Remove predators', prompt: 'If all wolves are removed from a park, what often happens to the deer population and young trees?', choices: ['Deer overpopulate and overgraze young trees', 'Young trees grow twice as tall immediately', 'Deer vanish the next day', 'Wolves are replaced by mushrooms'], answer: 'Deer overpopulate and overgraze young trees', explain: 'Removing a top predator can trigger a trophic cascade that reduces plant life.' },
    { grade: 5, topic: 'foodchain', label: 'FOOD CHAINS', key: 'Microscopic phytoplankton', prompt: 'Why are microscopic ocean phytoplankton vital to life on Earth?', choices: ['They are key ocean producers and release huge amounts of oxygen', 'They eat sharks and whales', 'They freeze ocean water in summer', 'They block sunlight from reaching land'], answer: 'They are key ocean producers and release huge amounts of oxygen', explain: 'Phytoplankton form the base of marine food webs and produce a large share of Earth’s oxygen.' },

    // Grade 5 — Water Cycle, Earth’s Spheres & Water Distribution (16 new -> 20 total)
    { grade: 5, topic: 'watercycle', label: 'WATER CYCLE', key: 'Hydrosphere collection', interactive: true, prompt: 'Which stage represents water stored in Earth’s hydrosphere reservoirs like oceans, lakes, and rivers?', choices: ['Collection', 'Evaporation', 'Condensation', 'Precipitation'], answer: 'Collection', explain: 'Collection stores liquid water across Earth’s hydrosphere in oceans, lakes, and rivers.' },
    { grade: 5, topic: 'watercycle', label: 'WATER CYCLE', key: 'Hydrosphere to atmosphere', interactive: true, prompt: 'Which process transfers water from the hydrosphere into the atmosphere as invisible gas?', choices: ['Evaporation', 'Condensation', 'Precipitation', 'Collection'], answer: 'Evaporation', explain: 'Evaporation moves water from oceans and lakes into Earth’s atmosphere.' },
    { grade: 5, topic: 'watercycle', label: 'WATER CYCLE', key: 'Atmosphere clouds', interactive: true, prompt: 'Inside Earth’s atmosphere, cooling water vapor forms cloud droplets through:', choices: ['Condensation', 'Evaporation', 'Precipitation', 'Collection'], answer: 'Condensation', explain: 'Condensation in the atmosphere turns water vapor back into visible cloud droplets.' },
    { grade: 5, topic: 'watercycle', label: 'WATER CYCLE', key: 'Atmosphere to geosphere', interactive: true, prompt: 'Which process transfers water from the atmosphere down onto the geosphere and biosphere?', choices: ['Precipitation', 'Evaporation', 'Condensation', 'Collection'], answer: 'Precipitation', explain: 'Precipitation delivers freshwater from the atmosphere to land and living things.' },
    { grade: 5, topic: 'watercycle', label: 'WATER CYCLE', key: 'Four Earth spheres', prompt: 'What are Earth’s four major interacting systems (spheres)?', choices: ['Geosphere, hydrosphere, atmosphere, biosphere', 'Solid, liquid, gas, plasma', 'Sun, Moon, Mars, Venus', 'North, south, east, west'], answer: 'Geosphere, hydrosphere, atmosphere, biosphere', explain: 'Earth operates through constant interactions among rock, water, air, and living things.' },
    { grade: 5, topic: 'watercycle', label: 'WATER CYCLE', key: 'Geosphere definition', prompt: 'Which of Earth’s spheres includes all rocks, soil, mountains, and the solid interior?', choices: ['Geosphere', 'Atmosphere', 'Hydrosphere', 'Biosphere'], answer: 'Geosphere', explain: 'Geo means Earth; the geosphere consists of all solid rock, landforms, and Earth’s layers.' },
    { grade: 5, topic: 'watercycle', label: 'WATER CYCLE', key: 'Biosphere definition', prompt: 'All living organisms on Earth—from ocean whales to forest bacteria—belong to the:', choices: ['Biosphere', 'Geosphere', 'Atmosphere', 'Lithosphere'], answer: 'Biosphere', explain: 'Bio means life; the biosphere encompasses every living thing on Earth.' },
    { grade: 5, topic: 'watercycle', label: 'WATER CYCLE', key: 'Freshwater percentage', prompt: 'About what percentage of ALL water on Earth is freshwater?', choices: ['About 3%', 'About 50%', 'About 75%', 'About 97%'], answer: 'About 3%', explain: 'Roughly 97% of Earth’s water is salty ocean water, leaving only about 3% as freshwater.' },
    { grade: 5, topic: 'watercycle', label: 'WATER CYCLE', key: 'Freshwater in ice', prompt: 'Where is MOST of Earth’s 3% freshwater currently locked up?', choices: ['In glaciers and polar ice caps', 'In backyard swimming pools', 'In rain clouds', 'In desert rivers'], answer: 'In glaciers and polar ice caps', explain: 'Over two-thirds of Earth’s freshwater is frozen in glaciers and ice sheets.' },
    { grade: 5, topic: 'watercycle', label: 'WATER CYCLE', key: 'Accessible freshwater', prompt: 'Less than 1% of Earth’s total water is easily accessible liquid freshwater in lakes, rivers, and shallow groundwater. Why does this matter?', choices: ['Communities must protect and conserve freshwater carefully', 'We have unlimited freshwater to waste', 'Oceans can be drunk without treatment', 'Freshwater never evaporates'], answer: 'Communities must protect and conserve freshwater carefully', explain: 'Because usable liquid freshwater is such a tiny fraction of Earth’s water, conservation is critical.' },
    { grade: 5, topic: 'watercycle', label: 'WATER CYCLE', key: 'Rain shadow', prompt: 'When moist ocean wind hits a tall mountain range (geosphere), one side gets heavy rain while the far side stays dry. This is a:', choices: ['Rain shadow', 'Solar eclipse', 'Watershed flood', 'Tidal wave'], answer: 'Rain shadow', explain: 'Mountains force moist air upward to cool and rain out, leaving dry air on the downwind side.' },
    { grade: 5, topic: 'watercycle', label: 'WATER CYCLE', key: 'Sphere interaction volcano', prompt: 'When a volcano erupts ash high into the sky, which two Earth spheres are interacting directly?', choices: ['Geosphere and atmosphere', 'Biosphere and solar system', 'Magnetosphere and circuits', 'Oceans and moons'], answer: 'Geosphere and atmosphere', explain: 'Volcanic eruptions send rock ash and gases from the geosphere into the atmosphere.' },
    { grade: 5, topic: 'watercycle', label: 'WATER CYCLE', key: 'Ocean moderates climate', prompt: 'Why do coastal cities near the ocean usually have milder temperatures than inland desert cities?', choices: ['Ocean water absorbs and releases heat slowly, moderating air temperatures', 'Oceans block the Sun from shining on coasts', 'Inland cities have no atmosphere', 'Saltwater freezes at 80°F'], answer: 'Ocean water absorbs and releases heat slowly, moderating air temperatures', explain: 'Hydrosphere-atmosphere interaction keeps coastal climates cooler in summer and warmer in winter.' },
    { grade: 5, topic: 'watercycle', label: 'WATER CYCLE', key: 'Aquifer', prompt: 'An underground layer of permeable rock or sand that holds usable groundwater is called an:', choices: ['Aquifer', 'Atmosphere', 'Asteroid', 'Anemometer'], answer: 'Aquifer', explain: 'Wells pump freshwater from underground aquifers replenished by soaking rainwater.' },
    { grade: 5, topic: 'watercycle', label: 'WATER CYCLE', key: 'Runoff pollution', prompt: 'How can litter, motor oil, or excess lawn fertilizer on city streets harm ocean ecosystems?', choices: ['Stormwater runoff carries pollutants through drains into rivers and oceans', 'Sunlight turns oil into clean freshwater', 'Runoff evaporates plastic into clouds', 'Streets absorb all chemicals permanently'], answer: 'Stormwater runoff carries pollutants through drains into rivers and oceans', explain: 'Storm drains connect city watersheds directly to creeks, rivers, and coastal waters.' },
    { grade: 5, topic: 'watercycle', label: 'WATER CYCLE', key: 'Water conservation farming', prompt: 'Which community practice best helps protect Earth’s freshwater and ecosystems?', choices: ['Using drip irrigation and recycling wastewater for landscaping', 'Dumping paint down storm drains', 'Paving over all wetlands and marshes', 'Leaving sprinklers running during rainstorms'], answer: 'Using drip irrigation and recycling wastewater for landscaping', explain: 'Drip irrigation delivers water straight to plant roots, reducing evaporation and waste.' },

    // Grade 5 — Matter Conservation, Particles & Chemical/Physical Changes (16 new -> 20 total)
    { grade: 5, topic: 'matter', label: 'STATES OF MATTER', key: 'Solid particle model', interactive: true, prompt: 'In the particle model of matter, which state has particles vibrating in fixed positions?', choices: ['Solid', 'Liquid', 'Gas', 'Solution'], answer: 'Solid', explain: 'Solid particles are tightly locked in place and vibrate rather than sliding around.' },
    { grade: 5, topic: 'matter', label: 'STATES OF MATTER', key: 'Liquid particle model', interactive: true, prompt: 'In which state of matter are particles close together yet free to slide past one another?', choices: ['Liquid', 'Solid', 'Gas', 'Crystal'], answer: 'Liquid', explain: 'Liquid particles stay close but move past each other, allowing liquids to flow.' },
    { grade: 5, topic: 'matter', label: 'STATES OF MATTER', key: 'Gas particle model', interactive: true, prompt: 'Pumping air into a tire compresses fast-moving particles that are far apart. This state is a:', choices: ['Gas', 'Solid', 'Liquid', 'Metal'], answer: 'Gas', explain: 'Gas particles have wide empty spaces between them, so gases expand and compress easily.' },
    { grade: 5, topic: 'matter', label: 'STATES OF MATTER', key: 'Conservation melting', prompt: 'If you seal a 100-gram ice cube in a closed bag and let it melt completely, what is the mass of the water?', choices: ['100 grams', '50 grams', '200 grams', '0 grams'], answer: '100 grams', explain: 'By the conservation of matter, changing state does not create or destroy matter.' },
    { grade: 5, topic: 'matter', label: 'STATES OF MATTER', key: 'Conservation dissolving', prompt: 'You dissolve 15 grams of sugar into 100 grams of water. What is the total mass of the sugar-water solution?', choices: ['115 grams', '100 grams', '85 grams', '15 grams'], answer: '115 grams', explain: 'Dissolved sugar particles are still present in the water, so total mass equals 100 g + 15 g = 115 g.' },
    { grade: 5, topic: 'matter', label: 'STATES OF MATTER', key: 'Particles too small', prompt: 'Why can you still taste salt in clear saltwater even though the salt crystals disappeared?', choices: ['Salt broke into particles too small to see', 'The salt evaporated into outer space', 'The water turned into plastic', 'The salt was destroyed forever'], answer: 'Salt broke into particles too small to see', explain: 'Matter is made of tiny invisible particles that spread evenly through the water when dissolved.' },
    { grade: 5, topic: 'matter', label: 'STATES OF MATTER', key: 'Sign of chemical change', prompt: 'Mixing baking soda and vinegar creates vigorous fizzing bubbles of a new gas. This is strong evidence of a:', choices: ['Chemical change', 'Physical change', 'Simple mixture', 'Freezing point'], answer: 'Chemical change', explain: 'Unexpected gas bubbles, new odors, or color changes signal a chemical reaction forming new substances.' },
    { grade: 5, topic: 'matter', label: 'STATES OF MATTER', key: 'Chemical vs physical', prompt: 'Which of these is a PHYSICAL change rather than a chemical change?', choices: ['Dissolving drink mix in water', 'Burning a campfire log into ash', 'An iron bike chain rusting', 'Frying an egg in a hot skillet'], answer: 'Dissolving drink mix in water', explain: 'Dissolving is a physical change because no new substance is formed and evaporation recovers the powder.' },
    { grade: 5, topic: 'matter', label: 'STATES OF MATTER', key: 'Separate salt solution', prompt: 'How can you separate dissolved salt back out of a cup of saltwater?', choices: ['Evaporate the water to leave salt crystals behind', 'Pour it through a wide pasta strainer', 'Use a bar magnet', 'Pick out salt grains with tweezers'], answer: 'Evaporate the water to leave salt crystals behind', explain: 'Evaporating the liquid water leaves the solid salt behind.' },
    { grade: 5, topic: 'matter', label: 'STATES OF MATTER', key: 'Filtration', prompt: 'Which separation method works best to separate muddy sand from water?', choices: ['Filtration using filter paper', 'Using a bar magnet', 'Freezing the beaker', 'Shining a bright lamp'], answer: 'Filtration using filter paper', explain: 'Filter paper traps larger solid sand particles while letting liquid water pass through.' },
    { grade: 5, topic: 'matter', label: 'STATES OF MATTER', key: 'Identify powder', prompt: 'You have two white powders—sugar and baking soda. How can you identify them safely using their properties?', choices: ['Test solubility and how each reacts with vinegar', 'Guess by looking at their white color alone', 'Weigh the plastic cups only', 'Put both in a dark closet'], answer: 'Test solubility and how each reacts with vinegar', explain: 'Materials have characteristic properties: baking soda fizzes in vinegar, while sugar does not.' },
    { grade: 5, topic: 'matter', label: 'STATES OF MATTER', key: 'Solubility', prompt: 'The ability of a substance like salt or sugar to dissolve in a liquid is called its:', choices: ['Solubility', 'Magnetism', 'Reflectivity', 'Conductivity'], answer: 'Solubility', explain: 'Solubility is a physical property describing how well one substance dissolves in another.' },
    { grade: 5, topic: 'matter', label: 'STATES OF MATTER', key: 'Density', prompt: 'A small steel ball sinks in water while a much larger wooden log floats. Which property explains this?', choices: ['Density', 'Color', 'Texture', 'Odor'], answer: 'Density', explain: 'Density compares mass to volume; steel is denser than water, while wood is less dense.' },
    { grade: 5, topic: 'matter', label: 'STATES OF MATTER', key: 'Closed reaction mass', prompt: 'Baking soda and vinegar react inside a tightly sealed plastic bottle. What happens to the total mass on a scale?', choices: ['It stays the same because gas cannot escape', 'It drops to zero immediately', 'It doubles in weight', 'It becomes lighter than air'], answer: 'It stays the same because gas cannot escape', explain: 'Even in a chemical reaction, total mass is conserved when no matter enters or leaves the closed system.' },
    { grade: 5, topic: 'matter', label: 'STATES OF MATTER', key: 'Air is matter proof', prompt: 'What experiment best proves that invisible air is made of matter particles?', choices: ['Inflating a balloon expands its shape and increases its mass', 'Looking at an empty clear jar', 'Shining a flashlight through a window', 'Listening to a song on the radio'], answer: 'Inflating a balloon expands its shape and increases its mass', explain: 'Pumping air into a balloon proves air takes up space (volume) and has mass.' },
    { grade: 5, topic: 'matter', label: 'STATES OF MATTER', key: 'Thermal expansion', prompt: 'When a metal lid on a glass jar is heated under warm water, why does it become easier to open?', choices: ['Warming makes particles move faster and expand slightly', 'Warm water dissolves the steel lid', 'Heat shrinks the metal tightly', 'Water turns the glass into gas'], answer: 'Warming makes particles move faster and expand slightly', explain: 'Heating increases particle motion, causing metals to expand slightly more than glass.' },

    // Grade 5 — Circuits, Electromagnets & Energy Transformation (17 new -> 20 total)
    { grade: 5, topic: 'circuits', label: 'CIRCUITS', key: 'Battery voltage push', interactive: true, prompt: 'Which circuit part provides the voltage (electrical push) that drives current through an electromagnet?', choices: ['Battery', 'Closed (complete loop)', 'Glass rod', 'Plastic switch'], answer: 'Battery', explain: 'A battery supplies the voltage needed to push electric current through the wire coils.' },
    { grade: 5, topic: 'circuits', label: 'CIRCUITS', key: 'Closed electromagnet', interactive: true, prompt: 'An electromagnet only attracts steel paperclips when its wire and battery form a:', choices: ['Closed (complete loop)', 'Battery', 'Broken gap', 'Insulated block'], answer: 'Closed (complete loop)', explain: 'Magnetic fields around an electromagnet exist only while current flows in a closed loop.' },
    { grade: 5, topic: 'circuits', label: 'CIRCUITS', key: 'Stronger electromagnet coils', prompt: 'How can you make a homemade nail electromagnet pick up MORE iron paperclips?', choices: ['Wrap more coils of wire tightly around the iron nail', 'Replace the iron nail with a wooden pencil', 'Disconnect the battery', 'Cut the wire in half'], answer: 'Wrap more coils of wire tightly around the iron nail', explain: 'More wire coils concentrate the magnetic field, increasing the electromagnet’s strength.' },
    { grade: 5, topic: 'circuits', label: 'CIRCUITS', key: 'Electromagnet advantage', prompt: 'Why do junkyard cranes use giant electromagnets instead of permanent magnets to move scrap steel?', choices: ['Electromagnets can be switched ON to lift and OFF to drop steel', 'Electromagnets work without electricity', 'Permanent magnets cannot attract steel', 'Electromagnets attract plastic and wood too'], answer: 'Electromagnets can be switched ON to lift and OFF to drop steel', explain: 'Opening the circuit turns off an electromagnet’s magnetic field so it releases its load.' },
    { grade: 5, topic: 'circuits', label: 'CIRCUITS', key: 'Electromagnet core', prompt: 'Why is an iron nail placed inside the wire coil of an electromagnet?', choices: ['Iron becomes temporarily magnetized and boosts the magnetic field', 'Iron stops electricity from flowing', 'Iron cools the battery down', 'Iron creates sunlight inside the coil'], answer: 'Iron becomes temporarily magnetized and boosts the magnetic field', explain: 'An iron core strongly amplifies the magnetic field produced by current in the wire.' },
    { grade: 5, topic: 'circuits', label: 'CIRCUITS', key: 'Series vs parallel brightness', prompt: 'You add a second identical bulb in a SINGLE series loop with one battery. What happens to the bulbs?', choices: ['Both bulbs glow dimmer because they share the voltage', 'Both bulbs glow ten times brighter', 'Only the first bulb works', 'The circuit turns into a parallel circuit'], answer: 'Both bulbs glow dimmer because they share the voltage', explain: 'In a series circuit, added bulbs share the battery’s voltage and increase total resistance.' },
    { grade: 5, topic: 'circuits', label: 'CIRCUITS', key: 'Home parallel wiring', prompt: 'Why are electrical outlets and lights in a house wired in PARALLEL instead of in series?', choices: ['So turning off one light does not turn off everything else', 'So all appliances share one tiny dim loop', 'Because parallel circuits do not use copper wires', 'To prevent switches from working'], answer: 'So turning off one light does not turn off everything else', explain: 'Parallel branches let each appliance operate independently at full voltage.' },
    { grade: 5, topic: 'circuits', label: 'CIRCUITS', key: 'Electric current unit', prompt: 'What is the steady flow of tiny charged particles (electrons) moving through a wire called?', choices: ['Electric current', 'Static friction', 'Thermal radiation', 'Magnetic mass'], answer: 'Electric current', explain: 'Electric current is the continuous flow of electric charge around a closed circuit.' },
    { grade: 5, topic: 'circuits', label: 'CIRCUITS', key: 'Electrical resistance', prompt: 'What property of a thin bulb filament slows electric current and makes the filament heat up and glow?', choices: ['Resistance', 'Gravity', 'Solubility', 'Buoyancy'], answer: 'Resistance', explain: 'Resistance opposes current flow, converting electrical energy into heat and light in a filament.' },
    { grade: 5, topic: 'circuits', label: 'CIRCUITS', key: 'Generator principle', prompt: 'How does an electric generator inside a power plant produce electricity?', choices: ['Spinning a magnet inside coils of wire pushes electric current', 'Melting copper wires into liquid', 'Freezing batteries in ice water', 'Rubbing wooden sticks together'], answer: 'Spinning a magnet inside coils of wire pushes electric current', explain: 'Generators use electromagnetic induction—moving magnets near wire coils—to produce current.' },
    { grade: 5, topic: 'circuits', label: 'CIRCUITS', key: 'Motor vs generator', prompt: 'How is an electric motor related to an electric generator?', choices: ['A motor turns electricity into motion; a generator turns motion into electricity', 'Both only make light energy', 'Neither uses magnets or coils of wire', 'A motor only works in outer space'], answer: 'A motor turns electricity into motion; a generator turns motion into electricity', explain: 'Motors and generators perform opposite energy transformations using magnets and wire coils.' },
    { grade: 5, topic: 'circuits', label: 'CIRCUITS', key: 'Short circuit', prompt: 'What happens if a wire connects the positive and negative battery ends directly with NO bulb or load?', choices: ['A dangerous short circuit makes the wire and battery very hot', 'The battery charges up to 100%', 'The wire turns into an insulator', 'The room cools down rapidly'], answer: 'A dangerous short circuit makes the wire and battery very hot', explain: 'With almost no resistance, huge current rushes through a short circuit and causes overheating.' },
    { grade: 5, topic: 'circuits', label: 'CIRCUITS', key: 'Circuit breaker', prompt: 'What is the safety job of a circuit breaker or fuse in a building’s electrical panel?', choices: ['Open the circuit automatically if too much current flows', 'Increase voltage during a storm', 'Store extra rainwater for generators', 'Keep lights on forever'], answer: 'Open the circuit automatically if too much current flows', explain: 'Circuit breakers trip open to prevent overheated wires and electrical fires.' },
    { grade: 5, topic: 'circuits', label: 'CIRCUITS', key: 'Energy chain hydro', prompt: 'Which sequence shows the energy transformations in a hydroelectric dam powering a lamp?', choices: ['Moving water -> Mechanical turbine -> Electrical -> Light', 'Light -> Ice -> Sound -> Moving water', 'Chemical food -> Gravity -> Magnetism -> Rock', 'Static shock -> Wind -> Coal -> Water'], answer: 'Moving water -> Mechanical turbine -> Electrical -> Light', explain: 'Flowing water spins a turbine and generator to produce electricity that lights the lamp.' },
    { grade: 5, topic: 'circuits', label: 'CIRCUITS', key: 'Voltage definition', prompt: 'What does a battery’s voltage rating (such as 1.5V or 9V) measure?', choices: ['How strongly the battery pushes electric charges through a circuit', 'How heavy the metal case weighs', 'How long the copper wire must be', 'How cold the battery gets'], answer: 'How strongly the battery pushes electric charges through a circuit', explain: 'Higher voltage provides a stronger electrical push per unit of charge.' },
    { grade: 5, topic: 'circuits', label: 'CIRCUITS', key: 'Electromagnet battery test', prompt: 'In a fair experiment testing whether adding a second battery strengthens an electromagnet, what should stay the SAME?', choices: ['The nail size and number of wire coils', 'The number of batteries', 'The number of paperclips picked up', 'The weather outside'], answer: 'The nail size and number of wire coils', explain: 'A controlled experiment changes only one variable (batteries) while keeping coils and core constant.' },
    { grade: 5, topic: 'circuits', label: 'CIRCUITS', key: 'Energy conservation circuit', prompt: 'When a battery runs a toy car until the battery dies, what happened to the battery’s energy?', choices: ['It transformed into motion, sound, and heat in the surroundings', 'It was completely destroyed into nothing', 'It vanished out of the universe', 'It turned into solid plastic'], answer: 'It transformed into motion, sound, and heat in the surroundings', explain: 'Energy is conserved—it is not destroyed, but transforms into motion, sound, and thermal energy.' }
];

    function createSciRng(seed) {
        let s = (Number(seed) >>> 0) || 1;
        return function nextRand() {
            s = (s + 0x6D2B79F5) >>> 0;
            let t = Math.imul(s ^ (s >>> 15), 1 | s);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function pickSci(arr, rng) {
        return arr[Math.floor(rng() * arr.length) % arr.length];
    }

    function shuffleSci(arr, rng) {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            const tmp = copy[i];
            copy[i] = copy[j];
            copy[j] = tmp;
        }
        return copy;
    }

    const SCIENCE_TEMPLATES = [
        {
            id: 'sci_g3_forces_motion',
            grade: 3,
            topic: 'forces',
            label: 'FORCES & MOTION',
            standard: '3-PS2-1',
            source: 'arcade-original',
            skillId: 'science_physical',
            slots: {
                pairs: [
                    { object: 'wooden wagon', leftN: 12, rightN: 12, outcome: 'Stays still because the forces are balanced', distractors: ['Accelerates rapidly to the right', 'Lifts straight up into the air', 'Spins in a tight circle'] },
                    { object: 'soccer ball', leftN: 5, rightN: 14, outcome: 'Moves right because the forces are unbalanced', distractors: ['Stays motionless in the middle', 'Moves left toward the weaker push', 'Drops through the flat ground'] },
                    { object: 'toy sled', leftN: 18, rightN: 6, outcome: 'Moves left because the forces are unbalanced', distractors: ['Stays completely still on the snow', 'Moves right with zero friction', 'Stops before any push begins'] },
                    { object: 'book crate', leftN: 20, rightN: 20, outcome: 'Does not move because opposite pushes balance', distractors: ['Slides quickly toward the right wall', 'Slides quickly toward the left wall', 'Floats gently above the floor'] }
                ]
            },
            expand(rng) {
                const p = pickSci(this.slots.pairs, rng);
                const choices = shuffleSci([p.outcome, ...p.distractors], rng);
                const explain = `Compare ${p.leftN} units left vs ${p.rightN} units right: equal opposite forces balance, while unequal forces change motion.`;
                return {
                    id: `${this.id}:${p.object.replace(/\s+/g, '_')}_${p.leftN}_${p.rightN}`,
                    templateId: this.id,
                    grade: this.grade,
                    topic: this.topic,
                    label: this.label,
                    key: `force_${p.object.replace(/\s+/g, '_')}`,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `A ${p.object} is pushed with ${p.leftN} units to the left and ${p.rightN} units to the right. What happens?`,
                    choices,
                    answer: p.outcome,
                    explain,
                    explanation: explain
                };
            }
        },
        {
            id: 'sci_g3_life_cycles_traits',
            grade: 3,
            topic: 'foodchain',
            label: 'LIFE SCIENCE',
            standard: '3-LS1-1',
            source: 'arcade-original',
            skillId: 'science_life',
            slots: {
                organisms: [
                    { name: 'monarch butterfly', stage: 'chrysalis (pupa)', answer: 'Adult butterfly', distractors: ['Tiny seed', 'Tadpole with gills', 'Pine cone'] },
                    { name: 'frog', stage: 'tadpole', answer: 'Adult frog with legs', distractors: ['Caterpillar', 'Flowering sprout', 'Adult beetle'] },
                    { name: 'sunflower plant', stage: 'seedling', answer: 'Mature flowering plant', distractors: ['Insect cocoon', 'Baby reptile', 'Salty mineral'] },
                    { name: 'ladybug', stage: 'larva', answer: 'Pupa then adult beetle', distractors: ['Nestling songbird', 'Green fern spore', 'Young river minnow'] }
                ]
            },
            expand(rng) {
                const o = pickSci(this.slots.organisms, rng);
                const choices = shuffleSci([o.answer, ...o.distractors], rng);
                const explain = `In the ${o.name} life cycle, the ${o.stage} stage develops next into ${o.answer.toLowerCase()}.`;
                return {
                    id: `${this.id}:${o.name.replace(/\s+/g, '_')}`,
                    templateId: this.id,
                    grade: this.grade,
                    topic: this.topic,
                    label: this.label,
                    key: `lifecycle_${o.name.replace(/\s+/g, '_')}`,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `In the life cycle of a ${o.name}, what stage follows the ${o.stage} stage?`,
                    choices,
                    answer: o.answer,
                    explain,
                    explanation: explain
                };
            }
        },
        {
            id: 'sci_g3_weather_data',
            grade: 3,
            topic: 'watercycle',
            label: 'WEATHER & CLIMATE',
            standard: '3-ESS2-1',
            source: 'arcade-original',
            skillId: 'science_earth_space',
            slots: {
                tools: [
                    { tool: 'rain gauge', measures: 'Amount of rainfall', distractors: ['Wind direction', 'Air temperature', 'Cloud altitude'] },
                    { tool: 'thermometer', measures: 'Air temperature', distractors: ['Wind speed', 'Rainfall depth', 'Soil weight'] },
                    { tool: 'wind vane', measures: 'Wind direction', distractors: ['Ocean tide height', 'Air temperature', 'Daily rainfall'] },
                    { tool: 'anemometer', measures: 'Wind speed', distractors: ['Rock hardness', 'Air temperature', 'Snow color'] }
                ]
            },
            expand(rng) {
                const t = pickSci(this.slots.tools, rng);
                const choices = shuffleSci([t.measures, ...t.distractors], rng);
                const explain = `Meteorologists use a ${t.tool} to record ${t.measures.toLowerCase()}.`;
                return {
                    id: `${this.id}:${t.tool.replace(/\s+/g, '_')}`,
                    templateId: this.id,
                    grade: this.grade,
                    topic: this.topic,
                    label: this.label,
                    key: `weather_${t.tool.replace(/\s+/g, '_')}`,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `Which weather measurement does a ${t.tool} record?`,
                    choices,
                    answer: t.measures,
                    explain,
                    explanation: explain
                };
            }
        },
        {
            id: 'sci_g4_energy_transfer',
            grade: 4,
            topic: 'circuits',
            label: 'ENERGY TRANSFER',
            standard: '4-PS3-2',
            source: 'arcade-original',
            skillId: 'science_physical',
            slots: {
                devices: [
                    { device: 'solar-powered calculator', from: 'Light energy', to: 'Electrical energy', distractors: ['Sound energy', 'Magnetic rocks', 'Fossil fuel'] },
                    { device: 'electric toaster', from: 'Electrical energy', to: 'Thermal (heat) energy', distractors: ['Nuclear energy', 'Gravitational pull', 'Sound waves only'] },
                    { device: 'hand-crank flashlight', from: 'Motion energy', to: 'Electrical and light energy', distractors: ['Chemical food energy', 'Frozen water energy', 'Wind erosion only'] },
                    { device: 'battery-powered speaker', from: 'Electrical energy', to: 'Sound energy', distractors: ['Solar radiation', 'Plant nutrients', 'Tectonic pressure'] }
                ]
            },
            expand(rng) {
                const d = pickSci(this.slots.devices, rng);
                const choices = shuffleSci([d.to, ...d.distractors], rng);
                const explain = `A ${d.device} converts ${d.from.toLowerCase()} into ${d.to.toLowerCase()}.`;
                return {
                    id: `${this.id}:${d.device.replace(/\s+/g, '_')}`,
                    templateId: this.id,
                    grade: this.grade,
                    topic: this.topic,
                    label: this.label,
                    key: `energy_${d.device.replace(/\s+/g, '_')}`,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `A ${d.device} converts ${d.from} primarily into which form of energy?`,
                    choices,
                    answer: d.to,
                    explain,
                    explanation: explain
                };
            }
        },
        {
            id: 'sci_g4_structures_survival',
            grade: 4,
            topic: 'foodchain',
            label: 'ADAPTATIONS',
            standard: '4-LS1-1',
            source: 'arcade-original',
            skillId: 'science_life',
            slots: {
                traits: [
                    { organism: 'desert cactus', structure: 'thick waxy stem', function: 'Stores water and reduces evaporation', distractors: ['Attracts deep ocean currents', 'Helps the plant swim upstream', 'Produces loud warning calls'] },
                    { organism: 'great horned owl', structure: 'fringed wing feathers', function: 'Allows nearly silent flight when hunting', distractors: ['Stores rainwater for dry months', 'Reflects sunlight to grow leaves', 'Digs deep tunnels under rocks'] },
                    { organism: 'sea otter', structure: 'dense waterproof fur', function: 'Traps warmth in cold Pacific Ocean water', distractors: ['Captures sunlight for photosynthesis', 'Helps the otter glide through desert air', 'Grinds hard granite boulders'] },
                    { organism: 'hummingbird', structure: 'long slender beak', function: 'Reaches nectar deep inside tubular flowers', distractors: ['Cracks thick tree bark for shelter', 'Filters mud from ocean trenches', 'Stores snow for winter hibernation'] }
                ]
            },
            expand(rng) {
                const t = pickSci(this.slots.traits, rng);
                const choices = shuffleSci([t.function, ...t.distractors], rng);
                const explain = `A ${t.organism}'s ${t.structure} helps it survive because it ${t.function.toLowerCase()}.`;
                return {
                    id: `${this.id}:${t.organism.replace(/\s+/g, '_')}`,
                    templateId: this.id,
                    grade: this.grade,
                    topic: this.topic,
                    label: this.label,
                    key: `struct_${t.organism.replace(/\s+/g, '_')}`,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `How does a ${t.organism}'s ${t.structure} support its survival?`,
                    choices,
                    answer: t.function,
                    explain,
                    explanation: explain
                };
            }
        },
        {
            id: 'sci_g4_weathering_erosion',
            grade: 4,
            topic: 'watercycle',
            label: 'EARTH PROCESSES',
            standard: '4-ESS2-1',
            source: 'arcade-original',
            skillId: 'science_earth_space',
            slots: {
                events: [
                    { event: 'Water freezes inside a rock crack and splits the rock apart', process: 'Weathering', distractors: ['Condensation', 'Photosynthesis', 'Magnetism'] },
                    { event: 'A fast-moving river carries pebbles and sand downstream', process: 'Erosion', distractors: ['Evaporation', 'Reflection', 'Pollination'] },
                    { event: 'Slow river water drops silt at a delta near the ocean', process: 'Deposition', distractors: ['Melting', 'Combustion', 'Orbiting'] },
                    { event: 'Strong desert wind blows fine sand across a canyon', process: 'Erosion', distractors: ['Freezing', 'Germination', 'Circuit flow'] }
                ]
            },
            expand(rng) {
                const e = pickSci(this.slots.events, rng);
                const choices = shuffleSci([e.process, ...e.distractors], rng);
                const explain = `Weathering breaks rock down, erosion moves sediment, and deposition drops it in a new place.`;
                return {
                    id: `${this.id}:${e.process.toLowerCase()}_${e.event.slice(0, 12).replace(/\s+/g, '_')}`,
                    templateId: this.id,
                    grade: this.grade,
                    topic: this.topic,
                    label: this.label,
                    key: `earth_${e.process.toLowerCase()}`,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `Which Earth process is shown when: "${e.event}"?`,
                    choices,
                    answer: e.process,
                    explain,
                    explanation: explain
                };
            }
        },
        {
            id: 'sci_g5_conservation_matter',
            grade: 5,
            topic: 'matter',
            label: 'MATTER & MASS',
            standard: '5-PS1-2',
            source: 'arcade-original',
            skillId: 'science_physical',
            slots: {
                mixes: [
                    { a: '150 g of warm water', b: '25 g of salt', total: '175 g', distractors: ['150 g', '125 g', '200 g'] },
                    { a: '200 g of iced tea', b: '30 g of sugar', total: '230 g', distractors: ['200 g', '170 g', '260 g'] },
                    { a: '120 g of solid ice in a sealed jar', b: 'melts completely into liquid water', total: '120 g', distractors: ['60 g', '180 g', '240 g'] },
                    { a: '85 g of baking soda and vinegar in a sealed flask', b: 'fizzes into gas inside the sealed flask', total: '85 g', distractors: ['40 g', '120 g', '170 g'] }
                ]
            },
            expand(rng) {
                const m = pickSci(this.slots.mixes, rng);
                const choices = shuffleSci([m.total, ...m.distractors], rng);
                const prompt = m.b.includes('g of')
                    ? `A student dissolves ${m.b} completely into ${m.a}. What is the total mass of the mixture?`
                    : `When ${m.a} ${m.b}, what is the total mass of the matter inside?`;
                const explain = `Matter is conserved during dissolving, melting, or sealed reactions, so total mass stays ${m.total}.`;
                return {
                    id: `${this.id}:${m.total.replace(/\s+/g, '')}`,
                    templateId: this.id,
                    grade: this.grade,
                    topic: this.topic,
                    label: this.label,
                    key: `mass_${m.total.replace(/\s+/g, '')}`,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt,
                    choices,
                    answer: m.total,
                    explain,
                    explanation: explain
                };
            }
        },
        {
            id: 'sci_g5_earth_systems',
            grade: 5,
            topic: 'watercycle',
            label: 'EARTH SYSTEMS',
            standard: '5-ESS2-1',
            source: 'arcade-original',
            skillId: 'science_earth_space',
            slots: {
                interactions: [
                    { desc: 'Ocean waves carving sea cliffs along the California coast', pair: 'Hydrosphere and Geosphere', distractors: ['Atmosphere and Magnetosphere', 'Biosphere and Core', 'Stars and Hydrosphere'] },
                    { desc: 'Rain falling from storm clouds to water redwood forest trees', pair: 'Atmosphere, Hydrosphere, and Biosphere', distractors: ['Geosphere and Solar Corona', 'Only the Geosphere', 'Magnetism and Gravity'] },
                    { desc: 'Strong winds carrying volcanic ash high across the sky', pair: 'Geosphere and Atmosphere', distractors: ['Hydrosphere and Biosphere', 'Biosphere and Moon', 'Only the Hydrosphere'] },
                    { desc: 'Tree roots breaking apart rocky soil on a hillside', pair: 'Biosphere and Geosphere', distractors: ['Atmosphere and Hydrosphere', 'Only the Atmosphere', 'Solar Wind and Core'] }
                ]
            },
            expand(rng) {
                const it = pickSci(this.slots.interactions, rng);
                const choices = shuffleSci([it.pair, ...it.distractors], rng);
                const explain = `This example shows direct interaction between the ${it.pair.toLowerCase()}.`;
                return {
                    id: `${this.id}:${it.pair.slice(0, 16).replace(/[\s,]+/g, '_')}`,
                    templateId: this.id,
                    grade: this.grade,
                    topic: this.topic,
                    label: this.label,
                    key: `spheres_${it.pair.slice(0, 12)}`,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `Which Earth spheres are interacting in this example: "${it.desc}"?`,
                    choices,
                    answer: it.pair,
                    explain,
                    explanation: explain
                };
            }
        },
        {
            id: 'sci_g5_ecosystem_matter',
            grade: 5,
            topic: 'foodchain',
            label: 'ECOSYSTEMS',
            standard: '5-LS2-1',
            source: 'arcade-original',
            skillId: 'science_life',
            slots: {
                roles: [
                    { organism: 'kelp forest algae', role: 'Producer', explain: 'Algae use sunlight, water, and carbon dioxide to produce food.' },
                    { organism: 'sea urchin eating kelp', role: 'Primary consumer', explain: 'Sea urchins eat producers, making them primary consumers.' },
                    { organism: 'mushroom on a fallen log', role: 'Decomposer', explain: 'Fungi break down dead matter and return nutrients to soil.' },
                    { organism: 'red-tailed hawk hunting mice', role: 'Secondary consumer', explain: 'Hawks eat plant-eating animals, transferring matter up the food web.' }
                ]
            },
            expand(rng) {
                const r = pickSci(this.slots.roles, rng);
                const choices = shuffleSci(['Producer', 'Primary consumer', 'Decomposer', 'Secondary consumer'], rng);
                return {
                    id: `${this.id}:${r.organism.slice(0, 14).replace(/\s+/g, '_')}`,
                    templateId: this.id,
                    grade: this.grade,
                    topic: this.topic,
                    label: this.label,
                    key: `eco_${r.role.slice(0, 10)}`,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `What role does a "${r.organism}" play in moving matter through an ecosystem?`,
                    choices,
                    answer: r.role,
                    explain: r.explain,
                    explanation: r.explain
                };
            }
        }
    ];

    function expandScienceTemplates(grade, count = 10, seed = 303) {
        const g = Number(grade);
        const matching = SCIENCE_TEMPLATES.filter((t) => t.grade === g);
        if (matching.length === 0) return [];
        const rng = createSciRng(seed + g * 89);
        const out = [];
        const seen = new Set();
        let guard = 0;
        while (out.length < count && guard < count * 12) {
            const tpl = matching[guard % matching.length];
            const item = tpl.expand(rng);
            guard++;
            if (item && !seen.has(item.prompt)) {
                seen.add(item.prompt);
                out.push(item);
            }
        }
        return out;
    }

    global.ArcadeDB.scienceBank = SCIENCE_BANK;
    global.ArcadeDB.scienceTemplates = SCIENCE_TEMPLATES;
    global.ArcadeDB.expandScienceTemplates = expandScienceTemplates;

})(window);