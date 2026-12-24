(function (global) {
    'use strict';
    global.ArcadeDB = global.ArcadeDB || {};

    global.ArcadeDB.historyBank = [
        // --- GRADE 3: Continents, Oceans, Maps, Community & Landmarks ---
        {
            grade: 3, topic: 'geo',
            prompt: 'Which is the largest continent on Earth?',
            choices: ['Asia', 'Africa', 'Europe', 'South America'],
            answer: 'Asia',
            explain: 'Asia is the largest continent by both land area and population.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'Which ocean borders the coast of California?',
            choices: ['Pacific Ocean', 'Atlantic Ocean', 'Indian Ocean', 'Arctic Ocean'],
            answer: 'Pacific Ocean',
            explain: 'The Pacific Ocean lies along the entire western coast of California.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'What tool on a map shows North, South, East, and West?',
            choices: ['Compass rose', 'Map scale', 'Equator', 'Time zone'],
            answer: 'Compass rose',
            explain: 'A compass rose displays cardinal directions (N, S, E, W) on a map.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'Which imaginary line divides Earth into Northern and Southern Hemispheres?',
            choices: ['Equator', 'Prime Meridian', 'Tropic line', 'Coastline'],
            answer: 'Equator',
            explain: 'The Equator wraps around the middle of Earth at 0 degrees latitude.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'Which continent is covered mostly by ice and has no countries?',
            choices: ['Antarctica', 'Australia', 'Europe', 'North America'],
            answer: 'Antarctica',
            explain: 'Antarctica is the icy southernmost continent used mainly for science.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'What part of a map explains what the symbols and colors mean?',
            choices: ['Map key (legend)', 'Compass rose', 'Latitude grid', 'Border line'],
            answer: 'Map key (legend)',
            explain: 'A map key or legend decodes icons, roads, and colors on a map.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'How many continents are there on Earth?',
            choices: ['7', '5', '6', '9'],
            answer: '7',
            explain: 'Earth has 7 continents: Africa, Antarctica, Asia, Australia, Europe, North America, and South America.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'Who is the elected leader of a city or town government?',
            choices: ['Mayor', 'Governor', 'President', 'Principal'],
            answer: 'Mayor',
            explain: 'A mayor leads city government, while a governor leads a state.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'Why do communities have laws and rules?',
            choices: ['To keep people safe and fair', 'To stop all games', 'To make traffic slower', 'To replace schools'],
            answer: 'To keep people safe and fair',
            explain: 'Laws protect citizens, solve conflicts fairly, and keep communities safe.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'What is a good way for citizens to choose local leaders?',
            choices: ['Voting in an election', 'Drawing straws', 'Guessing ages', 'Flipping a coin'],
            answer: 'Voting in an election',
            explain: 'In a democracy, citizens vote to choose leaders and decide local issues.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'Which community worker puts out fires and rescues people?',
            choices: ['Firefighter', 'Librarian', 'Architect', 'Botanist'],
            answer: 'Firefighter',
            explain: 'Firefighters respond to fires, medical emergencies, and rescues.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'Who lived in North America for thousands of years before European settlers arrived?',
            choices: ['Native Americans', 'Roman soldiers', 'Vikings only', 'Space explorers'],
            answer: 'Native Americans',
            explain: 'Indigenous Native American nations lived across North America long before Europeans.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'Which famous red bridge spans the bay in San Francisco, California?',
            choices: ['Golden Gate Bridge', 'Brooklyn Bridge', 'London Bridge', 'Hoover Bridge'],
            answer: 'Golden Gate Bridge',
            explain: 'The Golden Gate Bridge opened in 1937 as an iconic California landmark.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'Which national holiday honors Dr. Martin Luther King Jr. for equal rights?',
            choices: ['MLK Jr. Day', 'Labor Day', 'Flag Day', 'Arbor Day'],
            answer: 'MLK Jr. Day',
            explain: 'Martin Luther King Jr. Day honors his peaceful leadership for civil rights.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'Which bird is the national symbol of the United States?',
            choices: ['Bald eagle', 'Peregrine falcon', 'California condor', 'Great horned owl'],
            answer: 'Bald eagle',
            explain: 'The bald eagle was chosen as the national emblem of the United States in 1782.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },

        // --- GRADE 4: California Regions, Gold Rush, Missions & Statehood ---
        {
            grade: 4, topic: 'geo',
            prompt: 'What is the capital city of California?',
            choices: ['Sacramento', 'Los Angeles', 'San Diego', 'San Jose'],
            answer: 'Sacramento',
            explain: 'Sacramento has been the capital of California since 1854.',
            standard: 'HSS.4.1',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'geo',
            prompt: 'Which mountain range runs along eastern California?',
            choices: ['Sierra Nevada', 'Appalachian Mountains', 'Rocky Mountains', 'Andes Mountains'],
            answer: 'Sierra Nevada',
            explain: 'The Sierra Nevada stretches along eastern California and holds Lake Tahoe and Yosemite.',
            standard: 'HSS.4.1',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'geo',
            prompt: 'Which California region is famous for growing much of the nation’s fruits and vegetables?',
            choices: ['Central Valley', 'Mojave Desert', 'Cascade Range', 'Channel Islands'],
            answer: 'Central Valley',
            explain: 'California’s Central Valley has rich soil and warm weather ideal for farming.',
            standard: 'HSS.4.1',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'geo',
            prompt: 'Which desert in southeastern California is the hottest and lowest point in North America?',
            choices: ['Death Valley', 'Gobi Desert', 'Sahara Desert', 'Sonoran Plateau'],
            answer: 'Death Valley',
            explain: 'Death Valley’s Badwater Basin sits 282 feet below sea level.',
            standard: 'HSS.4.1',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'history',
            prompt: 'In what year was gold discovered at Sutter’s Mill, sparking the California Gold Rush?',
            choices: ['1848', '1776', '1906', '1812'],
            answer: '1848',
            explain: 'James Marshall found gold at Sutter’s Mill in January 1848.',
            standard: 'HSS.4.3',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'history',
            prompt: 'Why were Gold Rush miners who arrived in 1849 called "Forty-Niners"?',
            choices: ['They arrived in 1849', 'They dug 49 feet deep', 'They carried 49 pans', 'They stayed 49 days'],
            answer: 'They arrived in 1849',
            explain: 'Over 80,000 prospectors traveled to California in 1849 seeking gold.',
            standard: 'HSS.4.3',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'history',
            prompt: 'In what year did California officially become the 31st U.S. state?',
            choices: ['1850', '1789', '1865', '1914'],
            answer: '1850',
            explain: 'California joined the United States on September 9, 1850.',
            standard: 'HSS.4.3',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'history',
            prompt: 'How many Spanish missions were built along California’s coast between 1769 and 1823?',
            choices: ['21', '13', '50', '10'],
            answer: '21',
            explain: 'Spanish missionaries established 21 missions from San Diego to Sonoma.',
            standard: 'HSS.4.3',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'history',
            prompt: 'Which 1869 engineering project connected California to the eastern United States by rail?',
            choices: ['Transcontinental Railroad', 'Erie Canal waterway', 'Route 66 highway', 'Panama Canal lock'],
            answer: 'Transcontinental Railroad',
            explain: 'The Transcontinental Railroad cut coast-to-coast travel from months to under a week.',
            standard: 'HSS.4.3',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'history',
            prompt: 'Which large group of immigrant workers built much of the rugged Sierra Nevada railroad tunnels?',
            choices: ['Chinese workers', 'French sailors', 'Russian pilots', 'Egyptian masons'],
            answer: 'Chinese workers',
            explain: 'Thousands of Chinese laborers carved tunnels and laid track through the Sierra Nevada.',
            standard: 'HSS.4.3',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'history',
            prompt: 'What fast mail service used horse riders in relays between Missouri and California in 1860?',
            choices: ['Pony Express', 'Wells Telegraph', 'Stagecoach Line', 'Pacific Clipper'],
            answer: 'Pony Express',
            explain: 'The Pony Express carried mail across the West in about 10 days before the telegraph.',
            standard: 'HSS.4.3',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'civics',
            prompt: 'Who leads the executive branch of California’s state government?',
            choices: ['Governor', 'Mayor', 'Senator', 'Sheriff'],
            answer: 'Governor',
            explain: 'The Governor is the chief executive of California’s state government.',
            standard: 'HSS.4.5',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'civics',
            prompt: 'Where does the California State Legislature meet to pass state laws?',
            choices: ['State Capitol in Sacramento', 'City Hall in Fresno', 'Golden Gate Park', 'Port of Long Beach'],
            answer: 'State Capitol in Sacramento',
            explain: 'California’s Assembly and Senate meet inside the State Capitol in Sacramento.',
            standard: 'HSS.4.5',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'civics',
            prompt: 'Which animal appears on the California state flag?',
            choices: ['Grizzly bear', 'Mountain lion', 'Sea otter', 'Golden trout'],
            answer: 'Grizzly bear',
            explain: 'The California Bear Flag features a grizzly bear and a single red star.',
            standard: 'HSS.4.5',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'geo',
            prompt: 'Which major harbor in Southern California is one of the busiest container ports in the world?',
            choices: ['Port of Los Angeles', 'Port of Sacramento', 'Lake Tahoe', 'Mono Lake'],
            answer: 'Port of Los Angeles',
            explain: 'The Port of Los Angeles handles massive international shipping trade.',
            standard: 'HSS.4.1',
            source: 'arcade-original'
        },

        // --- GRADE 5: US Geography, 3 Branches, Revolutionary War & Constitution ---
        {
            grade: 5, topic: 'geo',
            prompt: 'What is the capital city of the United States?',
            choices: ['Washington, D.C.', 'New York City', 'Philadelphia', 'Boston'],
            answer: 'Washington, D.C.',
            explain: 'Washington, D.C. is the federal capital, home to the White House and Congress.',
            standard: 'HSS.5.9',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'geo',
            prompt: 'Which river is the longest river system in the United States, flowing south to the Gulf of Mexico?',
            choices: ['Mississippi River', 'Colorado River', 'Hudson River', 'Columbia River'],
            answer: 'Mississippi River',
            explain: 'Together with the Missouri, the Mississippi forms North America’s largest river system.',
            standard: 'HSS.5.9',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'geo',
            prompt: 'How many states make up the United States of America?',
            choices: ['50', '48', '52', '13'],
            answer: '50',
            explain: 'There are 50 states, with Alaska and Hawaii added in 1959.',
            standard: 'HSS.5.9',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'geo',
            prompt: 'Which mountain range stretches along the eastern United States?',
            choices: ['Appalachian Mountains', 'Rocky Mountains', 'Sierra Nevada', 'Cascade Range'],
            answer: 'Appalachian Mountains',
            explain: 'The Appalachian Mountains run from Alabama northward into Canada.',
            standard: 'HSS.5.9',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'history',
            prompt: 'How many original colonies declared independence from Great Britain in 1776?',
            choices: ['13', '10', '21', '50'],
            answer: '13',
            explain: 'The 13 American colonies along the Atlantic coast formed the first United States.',
            standard: 'HSS.5.5',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'history',
            prompt: 'Who was the primary author of the Declaration of Independence?',
            choices: ['Thomas Jefferson', 'George Washington', 'Benjamin Franklin', 'Paul Revere'],
            answer: 'Thomas Jefferson',
            explain: 'Thomas Jefferson drafted the Declaration of Independence in June 1776.',
            standard: 'HSS.5.5',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'history',
            prompt: 'Who commanded the Continental Army during the Revolutionary War and became the first U.S. President?',
            choices: ['George Washington', 'John Adams', 'Abraham Lincoln', 'Alexander Hamilton'],
            answer: 'George Washington',
            explain: 'George Washington led the Continental Army to victory and served as first President.',
            standard: 'HSS.5.5',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'history',
            prompt: 'Why did American colonists protest British taxes like the Stamp Act and Tea Act?',
            choices: ['Taxation without representation', 'Too many holidays', 'Cold winter weather', 'New ocean maps'],
            answer: 'Taxation without representation',
            explain: 'Colonists had no elected representatives in the British Parliament that taxed them.',
            standard: 'HSS.5.5',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'history',
            prompt: 'What 1773 protest in Boston Harbor saw colonists dump British tea into the water?',
            choices: ['Boston Tea Party', 'Battle of Yorktown', 'Constitutional Dinner', 'Mayflower Compact'],
            answer: 'Boston Tea Party',
            explain: 'During the Boston Tea Party, protesters dumped 342 chests of tea to oppose the Tea Act.',
            standard: 'HSS.5.5',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'history',
            prompt: 'Which 1803 land deal doubled the size of the United States?',
            choices: ['Louisiana Purchase', 'Oregon Trail', 'Treaty of Ghent', 'Alaska Purchase'],
            answer: 'Louisiana Purchase',
            explain: 'President Thomas Jefferson bought the Louisiana Territory from France in 1803.',
            standard: 'HSS.5.5',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'civics',
            prompt: 'What is the supreme law of the United States?',
            choices: ['U.S. Constitution', 'Declaration of Rights', 'Federal Almanac', 'Mayflower Compact'],
            answer: 'U.S. Constitution',
            explain: 'Written in 1787, the U.S. Constitution establishes the rules and branches of government.',
            standard: 'HSS.5.7',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'civics',
            prompt: 'Which branch of the U.S. government makes federal laws?',
            choices: ['Legislative Branch (Congress)', 'Executive Branch', 'Judicial Branch', 'Postal Service'],
            answer: 'Legislative Branch (Congress)',
            explain: 'Congress (the Senate and House of Representatives) writes and passes federal laws.',
            standard: 'HSS.5.7',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'civics',
            prompt: 'Which branch of the U.S. government includes the Supreme Court and interprets laws?',
            choices: ['Judicial Branch', 'Executive Branch', 'Legislative Branch', 'Treasury Department'],
            answer: 'Judicial Branch',
            explain: 'The Judicial Branch interprets the Constitution and reviews whether laws are fair.',
            standard: 'HSS.5.7',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'civics',
            prompt: 'What are the first ten amendments to the U.S. Constitution called?',
            choices: ['Bill of Rights', 'Articles of Peace', 'Federalist Papers', 'Emancipation Act'],
            answer: 'Bill of Rights',
            explain: 'The Bill of Rights protects freedoms like speech, religion, and trial by jury.',
            standard: 'HSS.5.7',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'civics',
            prompt: 'Why does the U.S. government use a system of "checks and balances"?',
            choices: ['So no single branch gets too powerful', 'To count paper money faster', 'To shorten winter breaks', 'To elect mayors daily'],
            answer: 'So no single branch gets too powerful',
            explain: 'Checks and balances let each branch limit the others so power stays shared.',
            standard: 'HSS.5.7',
            source: 'arcade-original'
        },

        // --- EXPANDED GRADE 3 (10 more -> 25 total) ---
        {
            grade: 3, topic: 'geo',
            prompt: 'Which continent is both a country and an island?',
            choices: ['Australia', 'Europe', 'South America', 'Africa'],
            answer: 'Australia',
            explain: 'Australia is the only continent that is also a single country.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'What document lists a community’s or nation’s basic rules and rights?',
            choices: ['Constitution', 'Dictionary', 'Calendar', 'Receipt'],
            answer: 'Constitution',
            explain: 'A constitution sets out the core laws and rights of a government.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'How do cities pay for public parks, libraries, and roads?',
            choices: ['Taxes', 'Raffles', 'Library fines only', 'Treasure hunts'],
            answer: 'Taxes',
            explain: 'Citizens pay taxes so local governments can fund schools, parks, and roads.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'What is a volunteer?',
            choices: ['Someone who helps without pay', 'A paid mayor', 'A movie actor', 'A bus driver'],
            answer: 'Someone who helps without pay',
            explain: 'Volunteers freely give their time to improve their school or neighborhood.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'Which local place lets everyone borrow books and use computers for free?',
            choices: ['Public library', 'Grocery store', 'Post office', 'Train station'],
            answer: 'Public library',
            explain: 'Public libraries are community hubs funded by taxes for everyone to learn.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'What holiday in July celebrates the birthday of the United States?',
            choices: ['Independence Day (July 4)', 'Thanksgiving', 'Memorial Day', 'Veterans Day'],
            answer: 'Independence Day (July 4)',
            explain: 'July 4, 1776 is when the Declaration of Independence was adopted.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'Which famous statue in New York Harbor welcomes newcomers as a symbol of freedom?',
            choices: ['Statue of Liberty', 'Liberty Bell', 'Lincoln Memorial', 'Mount Rushmore'],
            answer: 'Statue of Liberty',
            explain: 'France gifted the Statue of Liberty to the United States in 1886.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'What monument in Washington, D.C. is a tall white obelisk honoring our first President?',
            choices: ['Washington Monument', 'Space Needle', 'Alamo', 'Gateway Arch'],
            answer: 'Washington Monument',
            explain: 'The Washington Monument honors George Washington, the first U.S. President.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'Why did early Native American groups build different kinds of homes like pueblos or plank houses?',
            choices: ['They used materials from their local environment', 'They copied modern skyscrapers', 'They only lived on boats', 'They ordered bricks online'],
            answer: 'They used materials from their local environment',
            explain: 'Desert tribes used adobe clay, while forest tribes used cedar wood and bark.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'Which California landmark in Los Angeles is famous for giant tar-pit fossils of mammoths and saber-toothed cats?',
            choices: ['La Brea Tar Pits', 'Yosemite Valley', 'Alcatraz Island', 'Hearst Castle'],
            answer: 'La Brea Tar Pits',
            explain: 'The La Brea Tar Pits preserved Ice Age animal fossils right in Los Angeles.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },

        // --- EXPANDED GRADE 4 (10 more -> 25 total) ---
        {
            grade: 4, topic: 'geo',
            prompt: 'Which California national park is famous for giant granite cliffs like El Capitan and Half Dome?',
            choices: ['Yosemite National Park', 'Joshua Tree', 'Redwood Park', 'Channel Islands'],
            answer: 'Yosemite National Park',
            explain: 'Yosemite Valley in the Sierra Nevada was carved by ancient glaciers.',
            standard: 'HSS.4.1',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'geo',
            prompt: 'Which tall trees along Northern California’s misty coast are the tallest living trees on Earth?',
            choices: ['Coast redwoods', 'Joshua trees', 'Palm trees', 'Saguaro cactuses'],
            answer: 'Coast redwoods',
            explain: 'Coast redwoods in Northern California can grow over 350 feet tall.',
            standard: 'HSS.4.1',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'geo',
            prompt: 'Which river forms much of California’s southeastern border with Arizona?',
            choices: ['Colorado River', 'Sacramento River', 'Mississippi River', 'Rio Grande'],
            answer: 'Colorado River',
            explain: 'The Colorado River supplies water to Southern California farms and cities.',
            standard: 'HSS.4.1',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'geo',
            prompt: 'What natural hazard happens when rock plates shift along California’s San Andreas Fault?',
            choices: ['Earthquakes', 'Hurricanes', 'Blizzards', 'Tornadoes'],
            answer: 'Earthquakes',
            explain: 'California sits along tectonic plate boundaries where faults cause earthquakes.',
            standard: 'HSS.4.1',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'history',
            prompt: 'What were the large cattle ranches in Mexican-era California called?',
            choices: ['Ranchos', 'Plantations', 'Factories', 'Subways'],
            answer: 'Ranchos',
            explain: 'Californio families raised cattle for hides and tallow on huge ranchos.',
            standard: 'HSS.4.3',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'history',
            prompt: 'Who became famous during the Gold Rush for selling durable canvas pants to miners?',
            choices: ['Levi Strauss', 'John Sutter', 'James Marshall', 'Juan Cabrillo'],
            answer: 'Levi Strauss',
            explain: 'Levi Strauss partnered with Jacob Davis to invent riveted blue jeans in California.',
            standard: 'HSS.4.3',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'history',
            prompt: 'What 1913 engineering project brought mountain water over 200 miles to help Los Angeles grow?',
            choices: ['Los Angeles Aqueduct', 'Golden Gate Bridge', 'Hoover Dam', 'BART Tunnel'],
            answer: 'Los Angeles Aqueduct',
            explain: 'The Los Angeles Aqueduct carried water from the Owens Valley into Los Angeles.',
            standard: 'HSS.4.3',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'civics',
            prompt: 'How many houses make up the California State Legislature?',
            choices: ['Two (Assembly and Senate)', 'One (Council)', 'Three (Courts)', 'Four (Districts)'],
            answer: 'Two (Assembly and Senate)',
            explain: 'California’s Legislature has an 80-member Assembly and a 40-member Senate.',
            standard: 'HSS.4.5',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'civics',
            prompt: 'What is the highest court in California’s state judicial branch?',
            choices: ['California Supreme Court', 'County Traffic Court', 'City Council', 'School Board'],
            answer: 'California Supreme Court',
            explain: 'The California Supreme Court makes final decisions on California state laws.',
            standard: 'HSS.4.5',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'civics',
            prompt: 'What official motto of California means "I have found it!" in Greek?',
            choices: ['Eureka', 'Excelsior', 'Liberty', 'Aloha'],
            answer: 'Eureka',
            explain: 'California adopted "Eureka" after the 1848 Gold Rush discovery.',
            standard: 'HSS.4.5',
            source: 'arcade-original'
        },

        // --- EXPANDED GRADE 5 (10 more -> 25 total) ---
        {
            grade: 5, topic: 'geo',
            prompt: 'Which five huge freshwater lakes lie along the northern border of the United States?',
            choices: ['Great Lakes', 'Finger Lakes', 'Salt Lakes', 'Ozark Lakes'],
            answer: 'Great Lakes',
            explain: 'HOMES: Huron, Ontario, Michigan, Erie, and Superior form the Great Lakes.',
            standard: 'HSS.5.9',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'geo',
            prompt: 'Which U.S. state is a chain of volcanic islands in the Pacific Ocean?',
            choices: ['Hawaii', 'Alaska', 'Florida', 'Maine'],
            answer: 'Hawaii',
            explain: 'Hawaii became the 50th state in 1959 and lies in the central Pacific Ocean.',
            standard: 'HSS.5.9',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'geo',
            prompt: 'Which U.S. state is the largest by land area, located northwest of Canada?',
            choices: ['Alaska', 'Texas', 'California', 'Montana'],
            answer: 'Alaska',
            explain: 'Alaska is more than twice the size of Texas.',
            standard: 'HSS.5.9',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'geo',
            prompt: 'Which line of longitude at 0 degrees passes through Greenwich, England?',
            choices: ['Prime Meridian', 'Equator', 'Tropic of Cancer', 'Arctic Circle'],
            answer: 'Prime Meridian',
            explain: 'The Prime Meridian divides Earth into Eastern and Western Hemispheres.',
            standard: 'HSS.5.9',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'history',
            prompt: 'Which 1775 battles in Massachusetts marked the first shots of the American Revolution?',
            choices: ['Lexington and Concord', 'Gettysburg and Vicksburg', 'Yorktown and Saratoga', 'Bunker Hill and Trenton'],
            answer: 'Lexington and Concord',
            explain: 'Fighting at Lexington and Concord began the Revolutionary War in April 1775.',
            standard: 'HSS.5.5',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'history',
            prompt: 'Which 1620 agreement signed aboard a ship set up self-government for the Pilgrims?',
            choices: ['Mayflower Compact', 'Magna Carta', 'Treaty of Paris', 'Olive Branch Petition'],
            answer: 'Mayflower Compact',
            explain: 'Pilgrims signed the Mayflower Compact to agree on fair laws for Plymouth Colony.',
            standard: 'HSS.5.5',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'history',
            prompt: 'Which 1781 battle ended major fighting in the American Revolutionary War?',
            choices: ['Battle of Yorktown', 'Battle of Bunker Hill', 'Battle of Valley Forge', 'Battle of Fort Sumter'],
            answer: 'Battle of Yorktown',
            explain: 'With French help, Washington surrounded British forces at Yorktown in 1781.',
            standard: 'HSS.5.5',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'civics',
            prompt: 'Who leads the Executive Branch of the United States government?',
            choices: ['The President', 'The Chief Justice', 'The Speaker of the House', 'A State Governor'],
            answer: 'The President',
            explain: 'The President enforces federal laws and serves as Commander in Chief.',
            standard: 'HSS.5.7',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'civics',
            prompt: 'How many U.S. Senators represent each state regardless of population?',
            choices: ['2', '4', '10', '50'],
            answer: '2',
            explain: 'Every state elects 2 Senators, making 100 total Senators in the U.S. Senate.',
            standard: 'HSS.5.7',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'civics',
            prompt: 'What power lets the President reject a bill passed by Congress?',
            choices: ['Veto', 'Pardon', 'Audit', 'Census'],
            answer: 'Veto',
            explain: 'A presidential veto sends a bill back to Congress, which can override it with a 2/3 vote.',
            standard: 'HSS.5.7',
            source: 'arcade-original'
        },

        // --- EXPANDED GRADE 3 BANK (95 more -> 120 total: 40 geo, 40 civics, 40 history) ---
        // Grade 3 Geo (+32)
        {
            grade: 3, topic: 'geo',
            prompt: 'How many oceans cover most of Earth?',
            choices: ['5', '3', '7', '10'],
            answer: '5',
            explain: 'Earth has 5 named oceans: Pacific, Atlantic, Indian, Southern, and Arctic.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'Which ocean is the largest and deepest on Earth?',
            choices: ['Pacific Ocean', 'Atlantic Ocean', 'Indian Ocean', 'Southern Ocean'],
            answer: 'Pacific Ocean',
            explain: 'The Pacific Ocean covers about one-third of Earth’s surface and holds the Mariana Trench.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'Which ocean lies along the east coast of the United States?',
            choices: ['Atlantic Ocean', 'Pacific Ocean', 'Indian Ocean', 'Arctic Ocean'],
            answer: 'Atlantic Ocean',
            explain: 'The Atlantic Ocean separates North America from Europe and Africa.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'Which ocean is the smallest and coldest, surrounding the North Pole?',
            choices: ['Arctic Ocean', 'Indian Ocean', 'Atlantic Ocean', 'Pacific Ocean'],
            answer: 'Arctic Ocean',
            explain: 'The Arctic Ocean surrounds the North Pole and is covered with sea ice much of the year.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'Which continent is the United States located on?',
            choices: ['North America', 'South America', 'Europe', 'Asia'],
            answer: 'North America',
            explain: 'The United States, Canada, and Mexico are the largest countries in North America.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'Which continent is famous for the Amazon Rainforest and Andes Mountains?',
            choices: ['South America', 'Africa', 'Europe', 'Australia'],
            answer: 'South America',
            explain: 'South America holds the Amazon Rainforest and the long Andes mountain range.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'Which continent is home to the Sahara Desert and the Nile River?',
            choices: ['Africa', 'Asia', 'South America', 'North America'],
            answer: 'Africa',
            explain: 'Africa is the second-largest continent and includes the Sahara Desert and Nile River.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'Which continent lies directly north of Africa across the Mediterranean Sea?',
            choices: ['Europe', 'Antarctica', 'Australia', 'South America'],
            answer: 'Europe',
            explain: 'Europe sits just north of Africa and west of Asia.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'What tool on a map helps you measure real distances between places?',
            choices: ['Map scale', 'Compass rose', 'Map title', 'Equator'],
            answer: 'Map scale',
            explain: 'A map scale compares inches or centimeters on the map to real miles or kilometers.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'Which imaginary line divides Earth into the Eastern and Western Hemispheres?',
            choices: ['Prime Meridian', 'Equator', 'Coastline', 'State border'],
            answer: 'Prime Meridian',
            explain: 'The Prime Meridian runs from the North Pole to the South Pole at 0 degrees longitude.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'What are the four intermediate directions on a compass rose?',
            choices: ['Northeast, Southeast, Southwest, Northwest', 'Up, Down, Left, Right', 'North, South, East, West', 'Top, Bottom, Front, Back'],
            answer: 'Northeast, Southeast, Southwest, Northwest',
            explain: 'Intermediate directions sit halfway between the four cardinal directions.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'What is a globe?',
            choices: ['A round, 3D model of Earth', 'A flat paper street map', 'A weather thermometer', 'A telescope lens'],
            answer: 'A round, 3D model of Earth',
            explain: 'A globe shows Earth’s true round shape without stretching the continents.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'Which two hemispheres is California located in?',
            choices: ['Northern and Western Hemispheres', 'Southern and Eastern Hemispheres', 'Northern and Eastern Hemispheres', 'Southern and Western Hemispheres'],
            answer: 'Northern and Western Hemispheres',
            explain: 'California lies north of the Equator and west of the Prime Meridian.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'What landform is a piece of land completely surrounded by water?',
            choices: ['Island', 'Peninsula', 'Valley', 'Plateau'],
            answer: 'Island',
            explain: 'An island, such as Catalina Island off California, has water on all sides.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'What landform is surrounded by water on three sides, like Florida or Baja California?',
            choices: ['Peninsula', 'Island', 'Canyon', 'Desert'],
            answer: 'Peninsula',
            explain: 'A peninsula juts out into water while staying connected to the mainland on one side.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'What do we call a low area of land between hills or mountains?',
            choices: ['Valley', 'Plateau', 'Island', 'Peak'],
            answer: 'Valley',
            explain: 'Valleys are lower stretches of land often carved by rivers or glaciers.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'What landform is a deep, narrow valley with steep rocky sides carved by a river?',
            choices: ['Canyon', 'Plain', 'Peninsula', 'Delta'],
            answer: 'Canyon',
            explain: 'Rivers slowly erode rock over millions of years to carve steep canyons.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'What is a dry region that gets very little rainfall each year?',
            choices: ['Desert', 'Rainforest', 'Marsh', 'Glacier'],
            answer: 'Desert',
            explain: 'Deserts receive very little rain and have plants and animals adapted to dry weather.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'What landform is a wide, mostly flat area of land with few hills?',
            choices: ['Plain', 'Canyon', 'Volcano', 'Archipelago'],
            answer: 'Plain',
            explain: 'Plains are broad, flat lands often used for farming and grazing.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'What landform is a high, flat-topped area of land that rises steeply above nearby land?',
            choices: ['Plateau', 'Valley', 'Island', 'Bay'],
            answer: 'Plateau',
            explain: 'A plateau is elevated like a mountain but has a mostly flat top.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'What is a body of water completely surrounded by land?',
            choices: ['Lake', 'Ocean', 'Gulf', 'Strait'],
            answer: 'Lake',
            explain: 'Lakes like Lake Tahoe are inland bodies of water surrounded by land.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'What is a large natural stream of water that flows toward an ocean or lake?',
            choices: ['River', 'Plateau', 'Peninsula', 'Glacier'],
            answer: 'River',
            explain: 'Rivers carry fresh water downhill from mountains and springs toward larger bodies of water.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'What is the area where land meets an ocean or sea called?',
            choices: ['Coast', 'Canyon', 'Basin', 'Tundra'],
            answer: 'Coast',
            explain: 'California has more than 800 miles of Pacific coast.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'In which direction does the sun appear to rise each morning?',
            choices: ['East', 'West', 'North', 'South'],
            answer: 'East',
            explain: 'Because Earth spins eastward, the sun appears to rise in the east and set in the west.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'Which two countries share a land border with the United States?',
            choices: ['Canada and Mexico', 'Brazil and Spain', 'France and Japan', 'China and India'],
            answer: 'Canada and Mexico',
            explain: 'Canada borders the northern United States and Mexico borders the southern United States.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'Which country lies directly south of California?',
            choices: ['Mexico', 'Canada', 'Brazil', 'Peru'],
            answer: 'Mexico',
            explain: 'California shares its southern border with the Mexican state of Baja California.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'Which U.S. state lies directly north of California?',
            choices: ['Oregon', 'Texas', 'Florida', 'Colorado'],
            answer: 'Oregon',
            explain: 'Oregon borders California to the north, while Nevada and Arizona lie to the east.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'Which city in Southern California has the largest population in the state?',
            choices: ['Los Angeles', 'Sacramento', 'Fresno', 'Monterey'],
            answer: 'Los Angeles',
            explain: 'Los Angeles is the largest city in California and the second-largest city in the United States.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'Which mountain range rises just north and east of Los Angeles?',
            choices: ['San Gabriel Mountains', 'Appalachian Mountains', 'Rocky Mountains', 'Swiss Alps range'],
            answer: 'San Gabriel Mountains',
            explain: 'The San Gabriel Mountains form the dramatic skyline behind Los Angeles.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'Which desert region lies east of Los Angeles in Southern California?',
            choices: ['Mojave Desert', 'Sahara Desert', 'Gobi Desert', 'Atacama Desert'],
            answer: 'Mojave Desert',
            explain: 'The Mojave Desert stretches across southeastern California and is home to Joshua trees.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'What kind of map shows borders of countries, states, and cities?',
            choices: ['Political map', 'Weather map', 'Star chart', 'Subway ticket'],
            answer: 'Political map',
            explain: 'Political maps highlight human-made boundaries, capitals, and major cities.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'geo',
            prompt: 'What kind of map shows natural landforms like mountains, rivers, and deserts?',
            choices: ['Physical map', 'Political map', 'Road sign', 'Calendar'],
            answer: 'Physical map',
            explain: 'Physical maps use colors and shading to show elevation, mountains, valleys, and water.',
            standard: 'HSS.3.1',
            source: 'arcade-original'
        },

        // Grade 3 Civics (+32)
        {
            grade: 3, topic: 'civics',
            prompt: 'Who is the elected leader of the United States national government?',
            choices: ['President', 'Mayor', 'Governor', 'Sheriff'],
            answer: 'President',
            explain: 'Citizens across the country vote every four years to elect the U.S. President.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'Who is the elected leader of a state government like California?',
            choices: ['Governor', 'Mayor', 'President', 'Judge'],
            answer: 'Governor',
            explain: 'Each of the 50 U.S. states elects a governor to lead its state government.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'What group of elected local leaders helps a mayor make laws for a city?',
            choices: ['City council', 'Supreme Court', 'Space agency', 'Sports league'],
            answer: 'City council',
            explain: 'City council members represent neighborhoods and vote on local laws and budgets.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'How is a law different from a classroom rule?',
            choices: ['Laws are made by government for everyone in a community', 'Laws only apply on weekends', 'Rules are written by the President', 'Laws are only for pets'],
            answer: 'Laws are made by government for everyone in a community',
            explain: 'Rules guide a home or school, while laws are official rules made by government for all citizens.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'Which community worker enforces laws and helps keep neighborhoods safe?',
            choices: ['Police officer', 'Baker', 'Painter', 'Musician'],
            answer: 'Police officer',
            explain: 'Police officers help protect people, direct traffic, and respond to emergencies.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'Which community helper gives emergency medical care in an ambulance?',
            choices: ['Paramedic', 'Librarian', 'Architect', 'Chef'],
            answer: 'Paramedic',
            explain: 'Paramedics and EMTs provide fast medical help and transport patients to hospitals.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'Which public service delivers letters and packages to homes across the nation?',
            choices: ['Postal service', 'Fire department', 'Park ranger service', 'Water district'],
            answer: 'Postal service',
            explain: 'The United States Postal Service delivers mail to every address in the country.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'What is a citizen?',
            choices: ['An official member of a country with rights and duties', 'Any visitor on vacation', 'Only a government mayor', 'Someone who lives on an island'],
            answer: 'An official member of a country with rights and duties',
            explain: 'Citizens belong to a nation, enjoy protected rights, and share civic responsibilities.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'Which action is a responsibility of a good citizen?',
            choices: ['Following laws and respecting others', 'Ignoring traffic signs', 'Littering in public parks', 'Refusing to share public spaces'],
            answer: 'Following laws and respecting others',
            explain: 'Good citizens obey laws, treat others fairly, and help care for their community.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'Which of these is a basic right protected in the United States?',
            choices: ['Freedom of speech', 'Free movie tickets', 'Skipping traffic lights', 'Never paying taxes'],
            answer: 'Freedom of speech',
            explain: 'The U.S. Constitution protects freedom of speech so people can share ideas peacefully.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'What does freedom of religion mean?',
            choices: ['People may practice any religion or no religion', 'Everyone must attend the same church', 'Only one holiday is allowed', 'Cities cannot have libraries'],
            answer: 'People may practice any religion or no religion',
            explain: 'Freedom of religion protects every person’s right to choose their own beliefs.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'At what age can U.S. citizens vote in elections?',
            choices: ['18 years old', '10 years old', '14 years old', '30 years old'],
            answer: '18 years old',
            explain: 'The 26th Amendment guarantees U.S. citizens the right to vote starting at age 18.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'What is a ballot?',
            choices: ['A form used to cast a vote in an election', 'A type of city bus pass', 'A wooden courtroom hammer', 'A map of a neighborhood'],
            answer: 'A form used to cast a vote in an election',
            explain: 'Voters mark their choices on a paper or electronic ballot during an election.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'Why do voters use a secret ballot?',
            choices: ['So people can vote freely without pressure', 'Because pens run out of ink', 'So leaders can guess the winner', 'To keep elections secret forever'],
            answer: 'So people can vote freely without pressure',
            explain: 'A secret ballot protects privacy so no one can bully or force someone’s vote.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'What does "majority rule" mean in a community vote?',
            choices: ['The choice with more than half the votes wins', 'Only the tallest person votes', 'The oldest leader picks the winner', 'Every tie goes to the mayor'],
            answer: 'The choice with more than half the votes wins',
            explain: 'Majority rule is a fair democratic way for groups to make decisions together.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'What is a tax?',
            choices: ['Money citizens pay to government to fund public services', 'A cash prize won in a town contest', 'A fee paid for returning a library book late', 'A thank-you gift sent from a friendly neighbor'],
            answer: 'Money citizens pay to government to fund public services',
            explain: 'Taxes pool community money to pay for schools, roads, parks, and emergency services.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'Which of these is a public service paid for by taxes?',
            choices: ['Public parks and fire stations', 'Private toy stores', 'Video game arcades', 'Movie theaters'],
            answer: 'Public parks and fire stations',
            explain: 'Local taxes fund shared services like parks, libraries, police, and fire stations.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'What group makes important policies for local public schools?',
            choices: ['School board', 'Fire brigade', 'Baseball team', 'Travel agency'],
            answer: 'School board',
            explain: 'An elected school board oversees school budgets, calendars, and district policies.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'What is a judge’s main job in a courtroom?',
            choices: ['To make sure trials are fair and follow the law', 'To write new city bus routes', 'To count election ballots', 'To build public parks'],
            answer: 'To make sure trials are fair and follow the law',
            explain: 'Judges listen to both sides and apply the law fairly in court.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'What is a jury?',
            choices: ['A group of citizens who listen to facts and help decide a court case', 'A team of city firefighters who put out local fires', 'A club of neighborhood gardeners who plant park trees', 'A council of state mayors who vote on highway signs'],
            answer: 'A group of citizens who listen to facts and help decide a court case',
            explain: 'Serving on a jury is an important civic duty that helps keep trials fair.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'What are the three levels of government in the United States?',
            choices: ['Local, state, and national', 'Morning, afternoon, and night', 'North, south, and central', 'Small, medium, and giant'],
            answer: 'Local, state, and national',
            explain: 'Local, state, and national governments each handle different community needs.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'Which level of government prints money and leads the nation’s military?',
            choices: ['National government', 'City government', 'School district', 'Neighborhood watch'],
            answer: 'National government',
            explain: 'Only the national (federal) government prints U.S. currency and commands the armed forces.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'Which level of government runs city parks, trash pickup, and local fire stations?',
            choices: ['Local government', 'National government', 'Foreign government', 'Supreme Court'],
            answer: 'Local government',
            explain: 'City and county governments take care of everyday neighborhood services.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'Which level of government issues driver’s licenses and runs state highways?',
            choices: ['State government', 'City library', 'Postal service', 'School council'],
            answer: 'State government',
            explain: 'State governments manage driver’s licenses, state parks, and state highway systems.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'What does the Pledge of Allegiance promise?',
            choices: ['Loyalty to the United States and its flag', 'A new holiday every month', 'Free books for every student', 'Higher speed limits'],
            answer: 'Loyalty to the United States and its flag',
            explain: 'Reciting the Pledge of Allegiance expresses loyalty and respect for the nation.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'What do the 50 stars on the United States flag represent?',
            choices: ['The 50 states', 'The 50 presidents', 'The 50 largest rivers', 'The 50 state capitals'],
            answer: 'The 50 states',
            explain: 'Each star on the blue field of the U.S. flag stands for one of the 50 states.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'What do the 13 red and white stripes on the United States flag represent?',
            choices: ['The 13 original colonies', 'The 13 largest cities', 'The 13 oceans', 'The 13 branches of government'],
            answer: 'The 13 original colonies',
            explain: 'The 13 stripes honor the 13 original colonies that founded the United States.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'What is the national anthem of the United States?',
            choices: ['The Star-Spangled Banner', 'Yankee Doodle', 'Home on the Range', 'Jingle Bells'],
            answer: 'The Star-Spangled Banner',
            explain: 'Francis Scott Key wrote the poem for "The Star-Spangled Banner" in 1814.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'What does it mean to compromise when solving a disagreement?',
            choices: ['Both sides give up a little to reach a fair agreement', 'One person shouts the loudest', 'Everyone walks away angry', 'Nobody listens to ideas'],
            answer: 'Both sides give up a little to reach a fair agreement',
            explain: 'Compromise helps classmates, families, and lawmakers solve problems peacefully.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'How can third-grade students practice good citizenship at school?',
            choices: ['Helping classmates, following rules, and caring for shared spaces', 'Leaving trash behind on the school playground', 'Interrupting classmates while they are speaking', 'Hiding shared library books under a desk'],
            answer: 'Helping classmates, following rules, and caring for shared spaces',
            explain: 'Students show good citizenship every day through kindness, honesty, and teamwork.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'What is a petition?',
            choices: ['A written request signed by many people asking leaders for change', 'A colorful map showing state borders and rivers', 'A shiny metal badge worn by an elected city mayor', 'A golden trophy given to helpful park volunteers'],
            answer: 'A written request signed by many people asking leaders for change',
            explain: 'Citizens can sign a petition to peacefully ask government leaders to fix a problem.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'civics',
            prompt: 'What is the name of the building in Washington, D.C. where the U.S. President lives and works?',
            choices: ['The White House', 'The Capitol Dome', 'City Hall', 'Independence Hall'],
            answer: 'The White House',
            explain: 'Every U.S. President since John Adams has lived and worked in the White House.',
            standard: 'HSS.3.4',
            source: 'arcade-original'
        },

        // Grade 3 History (+31)
        {
            grade: 3, topic: 'history',
            prompt: 'Which Indigenous people originally lived in the Los Angeles Basin long before Spanish settlers arrived?',
            choices: ['Tongva (Gabrielino)', 'Iroquois', 'Inuit', 'Seminole'],
            answer: 'Tongva (Gabrielino)',
            explain: 'The Tongva (also known as Gabrielino) lived in villages across the Los Angeles Basin for thousands of years.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'What did the Tongva people call their dome-shaped homes made from willow poles and tule reeds?',
            choices: ['Kiiy', 'Igloo', 'Log cabin', 'Castle'],
            answer: 'Kiiy',
            explain: 'Tongva families built sturdy round homes called kiiy using local willow branches and marsh reeds.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'What staple food did California Indigenous peoples like the Tongva and Chumash gather from oak trees?',
            choices: ['Acorns', 'Bananas', 'Pineapples', 'Wheat'],
            answer: 'Acorns',
            explain: 'California Indigenous communities ground acorns into flour to make nutritious soups and breads.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'Which Indigenous people of coastal Southern California were renowned for building ocean plank canoes?',
            choices: ['Chumash', 'Cherokee', 'Pilgrims', 'Vikings'],
            answer: 'Chumash',
            explain: 'The Chumash lived along the Southern California coast and Channel Islands and excelled at seafaring and basketry.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'What seaworthy plank canoe did the Chumash build to paddle to the Channel Islands?',
            choices: ['Tomol', 'Galleon', 'Submarine', 'Raft'],
            answer: 'Tomol',
            explain: 'The Chumash sewed redwood planks together and sealed them with natural tar to craft swift tomols.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'In what year was the pueblo that grew into Los Angeles founded by 44 settlers?',
            choices: ['1781', '1492', '1920', '1865'],
            answer: '1781',
            explain: 'In 1781, a diverse group of 44 settlers (Los Pobladores) founded the pueblo of Los Angeles.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'Which historic street in downtown Los Angeles celebrates Mexican heritage near the city’s birthplace?',
            choices: ['Olvera Street', 'Wall Street', 'Bourbon Street', 'Lombard Street'],
            answer: 'Olvera Street',
            explain: 'Olvera Street is part of El Pueblo de Los Ángeles Historical Monument and preserves early city history.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'Why did early settlers build the pueblo of Los Angeles beside the Los Angeles River?',
            choices: ['For fresh water for drinking and farming', 'For downhill snow skiing', 'To mine rare blue diamonds', 'To build tall glass skyscrapers'],
            answer: 'For fresh water for drinking and farming',
            explain: 'Settlers dug irrigation canals called zanjas from the Los Angeles River to water crops and homes.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'Which major creative industry in Hollywood helped Los Angeles grow rapidly in the early 1900s?',
            choices: ['Moviemaking', 'Whaling', 'Coal mining', 'Shipbuilding only'],
            answer: 'Moviemaking',
            explain: 'Sunny weather and diverse scenery drew early film studios to Hollywood in the early 1900s.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'What famous landmark in Los Angeles is a historic Spanish-style train station opened in 1939?',
            choices: ['Union Station', 'Grand Central Pier', 'Space Needle', 'Alamo'],
            answer: 'Union Station',
            explain: 'Los Angeles Union Station opened in 1939 and still connects trains and transit across Southern California.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'What famous cracked bell in Philadelphia is an American symbol of liberty?',
            choices: ['Liberty Bell', 'Big Ben', 'School Bell', 'Golden Bell'],
            answer: 'Liberty Bell',
            explain: 'The Liberty Bell in Philadelphia bears an inscription proclaiming liberty throughout the land.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'Which mountain monument in South Dakota features the carved faces of four U.S. Presidents?',
            choices: ['Mount Rushmore', 'Mount Whitney', 'Mount Shasta', 'Half Dome'],
            answer: 'Mount Rushmore',
            explain: 'Mount Rushmore shows George Washington, Thomas Jefferson, Theodore Roosevelt, and Abraham Lincoln.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'Which national holiday in November honors everyone who has served in the U.S. military?',
            choices: ['Veterans Day', 'Labor Day', 'Arbor Day', 'Earth Day'],
            answer: 'Veterans Day',
            explain: 'Veterans Day is observed every November 11 to thank all military veterans.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'Which national holiday in May remembers soldiers who gave their lives serving the United States?',
            choices: ['Memorial Day', 'Presidents’ Day', 'Flag Day', 'Thanksgiving'],
            answer: 'Memorial Day',
            explain: 'Memorial Day honors the men and women who died while serving in the U.S. armed forces.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'Which holiday in February honors U.S. Presidents, especially George Washington and Abraham Lincoln?',
            choices: ['Presidents’ Day', 'Independence Day', 'Veterans Day', 'Labor Day'],
            answer: 'Presidents’ Day',
            explain: 'Presidents’ Day falls in February near the birthdays of Washington and Lincoln.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'Which national holiday in June celebrates the end of slavery in the United States?',
            choices: ['Juneteenth', 'Arbor Day', 'Flag Day', 'Groundhog Day'],
            answer: 'Juneteenth',
            explain: 'Juneteenth marks June 19, 1865, when enslaved people in Galveston, Texas learned they were free.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'Which national holiday in September honors the hard work of American workers?',
            choices: ['Labor Day', 'Memorial Day', 'MLK Jr. Day', 'New Year’s Day'],
            answer: 'Labor Day',
            explain: 'Labor Day celebrates the contributions and rights of workers across the United States.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'Which U.S. President led the nation during the Civil War and helped end slavery?',
            choices: ['Abraham Lincoln', 'John Adams', 'Theodore Roosevelt', 'John F. Kennedy'],
            answer: 'Abraham Lincoln',
            explain: 'Abraham Lincoln was the 16th President and issued the Emancipation Proclamation in 1863.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'Who bravely guided enslaved people to freedom along the Underground Railroad?',
            choices: ['Harriet Tubman', 'Betsy Ross', 'Amelia Earhart', 'Clara Barton'],
            answer: 'Harriet Tubman',
            explain: 'Harriet Tubman escaped slavery and risked her life many times to lead others to freedom.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'Whose refusal to give up her bus seat in 1955 sparked the Montgomery Bus Boycott?',
            choices: ['Rosa Parks', 'Sally Ride', 'Helen Keller', 'Susan B. Anthony'],
            answer: 'Rosa Parks',
            explain: 'Rosa Parks stood up against unfair segregation laws and became a hero of the Civil Rights Movement.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'Which California labor leader worked peacefully to win fair pay and safety for farmworkers?',
            choices: ['Cesar Chavez', 'John Sutter', 'Paul Revere', 'Henry Ford'],
            answer: 'Cesar Chavez',
            explain: 'Cesar Chavez used peaceful marches and boycotts to improve life for California farmworkers.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'Who co-founded the United Farm Workers with Cesar Chavez and inspired the motto "Sí, se puede"?',
            choices: ['Dolores Huerta', 'Sacagawea', 'Eleanor Roosevelt', 'Jane Addams'],
            answer: 'Dolores Huerta',
            explain: 'Dolores Huerta is a California civil rights leader who championed farmworkers’ rights.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'Which American inventor created a practical electric light bulb and the phonograph?',
            choices: ['Thomas Edison', 'George Washington', 'Mark Twain', 'Neil Armstrong'],
            answer: 'Thomas Edison',
            explain: 'Thomas Edison held over 1,000 patents and helped bring electric lighting to homes and cities.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'Which two brothers flew the first powered airplane in 1903 at Kitty Hawk, North Carolina?',
            choices: ['The Wright brothers', 'The Lewis brothers', 'The Adams brothers', 'The Grimm brothers'],
            answer: 'The Wright brothers',
            explain: 'Orville and Wilbur Wright designed and flew the first controlled powered airplane.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'Which scientist and inventor developed hundreds of products from peanuts and sweet potatoes to help farmers?',
            choices: ['George Washington Carver', 'Alexander Graham Bell', 'Eli Whitney', 'Benjamin Banneker'],
            answer: 'George Washington Carver',
            explain: 'George Washington Carver taught crop rotation and created many new uses for Southern crops.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'Which American founder and inventor studied lightning and helped write the U.S. Constitution?',
            choices: ['Benjamin Franklin', 'Abraham Lincoln', 'Frederick Douglass', 'Ulysses S. Grant'],
            answer: 'Benjamin Franklin',
            explain: 'Benjamin Franklin invented bifocals and the lightning rod and helped start public libraries.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'What is a timeline?',
            choices: ['A chart showing events in the order they happened', 'A world map showing warm ocean currents', 'A numbered list of daily classroom rules', 'A weekly forecast predicting rainy weather'],
            answer: 'A chart showing events in the order they happened',
            explain: 'Timelines help historians see when events happened and how they connect over time.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'On a timeline, how many years make one decade?',
            choices: ['10 years', '5 years', '50 years', '100 years'],
            answer: '10 years',
            explain: 'A decade is a period of 10 years, such as from 2010 to 2020.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'On a timeline, how many years make one century?',
            choices: ['100 years', '10 years', '25 years', '1,000 years'],
            answer: '100 years',
            explain: 'A century equals 100 years, or ten decades.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'What is a primary source in history?',
            choices: ['A firsthand record from the time of an event, like a diary or photo', 'A modern Hollywood movie filmed about the past', 'A history textbook written many years later', 'A fictional comic book drawn for fun today'],
            answer: 'A firsthand record from the time of an event, like a diary or photo',
            explain: 'Primary sources like letters, photographs, and artifacts come directly from people who lived through the event.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },
        {
            grade: 3, topic: 'history',
            prompt: 'What is a secondary source in history?',
            choices: ['An account written later by someone who studied the event, like a textbook', 'A handwritten letter sent during a real battle', 'An ancient painted pottery bowl found underground', 'An eyewitness photograph snapped at the scene'],
            answer: 'An account written later by someone who studied the event, like a textbook',
            explain: 'Secondary sources summarize or explain history using primary sources as evidence.',
            standard: 'HSS.3.3',
            source: 'arcade-original'
        },

        // --- EXPANDED GRADE 4 BANK (35 more -> 60 total: 20 geo, 20 civics, 20 history) ---
        // Grade 4 Geo (+11)
        {
            grade: 4, topic: 'geo',
            prompt: 'What are the four major geographic regions of California?',
            choices: ['Coast, Central Valley, Mountains, and Desert', 'Tundra, Rainforest, Plains, and Islands', 'Appalachians, Piedmont, Coast, and Delta', 'Bayou, Prairie, Canyon, and Glacier'],
            answer: 'Coast, Central Valley, Mountains, and Desert',
            explain: 'California’s diverse landscape is divided into four main regions: Coast, Central Valley, Mountains, and Desert.',
            standard: 'HSS.4.1',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'geo',
            prompt: 'Which two major rivers flow through California’s Central Valley and meet at the Delta?',
            choices: ['Sacramento and San Joaquin Rivers', 'Colorado and Rio Grande Rivers', 'Hudson and Potomac Rivers', 'Columbia and Snake Rivers'],
            answer: 'Sacramento and San Joaquin Rivers',
            explain: 'The Sacramento River flows south and the San Joaquin River flows north, meeting in the Delta.',
            standard: 'HSS.4.1',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'geo',
            prompt: 'Which peak in California’s Sierra Nevada is the highest mountain in the contiguous United States?',
            choices: ['Mount Whitney', 'Mount Shasta', 'Half Dome', 'Mount Wilson'],
            answer: 'Mount Whitney',
            explain: 'Mount Whitney rises 14,505 feet above sea level in eastern California.',
            standard: 'HSS.4.1',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'geo',
            prompt: 'Which large alpine lake sits high in the Sierra Nevada on the border between California and Nevada?',
            choices: ['Lake Tahoe', 'Salton Sea', 'Mono Lake', 'Clear Lake'],
            answer: 'Lake Tahoe',
            explain: 'Lake Tahoe is North America’s largest alpine lake and is famous for its deep blue water.',
            standard: 'HSS.4.1',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'geo',
            prompt: 'Which volcanic mountain range in far Northern California includes Mount Shasta and Lassen Peak?',
            choices: ['Cascade Range', 'Coast Ranges', 'San Bernardino Mountains', 'Rocky Mountains'],
            answer: 'Cascade Range',
            explain: 'The Cascade Range stretches from Northern California up through Oregon and Washington.',
            standard: 'HSS.4.1',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'geo',
            prompt: 'Which natural deep-water bay in Northern California connects to the Pacific Ocean through the Golden Gate?',
            choices: ['San Francisco Bay', 'Monterey Bay', 'San Diego Bay', 'Santa Monica Bay'],
            answer: 'San Francisco Bay',
            explain: 'San Francisco Bay is a major natural harbor ringed by San Francisco, Oakland, and San Jose.',
            standard: 'HSS.4.1',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'geo',
            prompt: 'What group of eight islands lies off the coast of Southern California?',
            choices: ['Channel Islands', 'Hawaiian Islands', 'Florida Keys', 'Aleutian Islands'],
            answer: 'Channel Islands',
            explain: 'The Channel Islands include Catalina Island and five islands protected as a national park.',
            standard: 'HSS.4.1',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'geo',
            prompt: 'Why are California’s deserts dry on the eastern side of the Sierra Nevada?',
            choices: ['Tall mountains block moist ocean air, creating a rain shadow', 'Ocean tides wash away all the rain', 'Deserts sit closer to the North Pole', 'Rivers flow uphill away from deserts'],
            answer: 'Tall mountains block moist ocean air, creating a rain shadow',
            explain: 'Moist Pacific air drops rain and snow on the western slopes, leaving dry air on the eastern side.',
            standard: 'HSS.4.1',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'geo',
            prompt: 'Which low mountain ranges run parallel to the Pacific Ocean along western California?',
            choices: ['Coast Ranges', 'Sierra Nevada', 'Appalachian Mountains', 'Andes Mountains'],
            answer: 'Coast Ranges',
            explain: 'The Coast Ranges stretch along California’s western edge between the Pacific and the Central Valley.',
            standard: 'HSS.4.1',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'geo',
            prompt: 'Which desert covers much of southeastern California and is home to Joshua Tree National Park?',
            choices: ['Mojave Desert', 'Sonoran Plains', 'Gobi Desert', 'Atacama Desert'],
            answer: 'Mojave Desert',
            explain: 'The Mojave Desert spans southeastern California and features iconic Joshua trees and rocky peaks.',
            standard: 'HSS.4.1',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'geo',
            prompt: 'What type of climate with warm, dry summers and mild, wet winters is common along California’s coast?',
            choices: ['Mediterranean climate', 'Arctic tundra climate', 'Tropical rainforest climate', 'Subarctic climate'],
            answer: 'Mediterranean climate',
            explain: 'California’s coastal Mediterranean climate supports diverse wildlife, orchards, and vineyards.',
            standard: 'HSS.4.1',
            source: 'arcade-original'
        },

        // Grade 4 History (+10)
        {
            grade: 4, topic: 'history',
            prompt: 'Which Spanish priest led the founding of the first California missions starting in San Diego in 1769?',
            choices: ['Junípero Serra', 'Hernán Cortés', 'Juan Rodríguez Cabrillo', 'Gaspar de Portolá'],
            answer: 'Junípero Serra',
            explain: 'Father Junípero Serra helped establish the first nine of California’s 21 Spanish missions.',
            standard: 'HSS.4.3',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'history',
            prompt: 'What was the name of the historic 600-mile trail linking California’s 21 Spanish missions?',
            choices: ['El Camino Real', 'The Oregon Trail', 'Route 66', 'The Santa Fe Trail'],
            answer: 'El Camino Real',
            explain: 'El Camino Real, meaning "The Royal Road," connected the missions from San Diego to Sonoma.',
            standard: 'HSS.4.3',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'history',
            prompt: 'What were the fortified military forts built by Spain to protect California’s missions and harbors called?',
            choices: ['Presidios', 'Pueblos', 'Ranchos', 'Missions'],
            answer: 'Presidios',
            explain: 'Spain built four main presidios at San Diego, Santa Barbara, Monterey, and San Francisco.',
            standard: 'HSS.4.3',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'history',
            prompt: 'Which Indigenous people of Northern California are renowned for their intricate feathered basketry?',
            choices: ['Pomo', 'Cherokee', 'Navajo', 'Mohawk'],
            answer: 'Pomo',
            explain: 'Pomo basket weavers used sedge roots, willow, shells, and feathers to craft watertight baskets.',
            standard: 'HSS.4.3',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'history',
            prompt: 'What were the two main cattle products traded by Mexican-era California ranchos with visiting ships?',
            choices: ['Hides and tallow', 'Silk and tea', 'Coal and iron', 'Cotton and rice'],
            answer: 'Hides and tallow',
            explain: 'Ranchos traded cowhides for leather goods and tallow (melted fat) for making candles and soap.',
            standard: 'HSS.4.3',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'history',
            prompt: 'Which 1846 uprising in Sonoma raised a grizzly bear flag and briefly declared California an independent republic?',
            choices: ['Bear Flag Revolt', 'Boston Tea Party', 'Gold Rush Riot', 'Mission Rebellion'],
            answer: 'Bear Flag Revolt',
            explain: 'American settlers in Sonoma created the Bear Flag during the 1846 Bear Flag Revolt.',
            standard: 'HSS.4.3',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'history',
            prompt: 'Which 1848 treaty ended the Mexican-American War and transferred California to the United States?',
            choices: ['Treaty of Guadalupe Hidalgo', 'Treaty of Paris', 'Mayflower Compact', 'Louisiana Purchase'],
            answer: 'Treaty of Guadalupe Hidalgo',
            explain: 'Signed in February 1848, the Treaty of Guadalupe Hidalgo ceded California and the Southwest to the U.S.',
            standard: 'HSS.4.3',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'history',
            prompt: 'Which California city boomed from a small port into a major metropolis almost overnight during the Gold Rush?',
            choices: ['San Francisco', 'San Diego', 'Bakersfield', 'Santa Barbara'],
            answer: 'San Francisco',
            explain: 'Ships from around the world poured into San Francisco Bay, rapidly growing the city’s population.',
            standard: 'HSS.4.3',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'history',
            prompt: 'Where did the Central Pacific and Union Pacific railroads meet in 1869 to finish the Transcontinental Railroad?',
            choices: ['Promontory Summit, Utah', 'Sacramento, California', 'Denver, Colorado', 'St. Louis, Missouri'],
            answer: 'Promontory Summit, Utah',
            explain: 'A ceremonial golden spike was driven at Promontory Summit, Utah on May 10, 1869.',
            standard: 'HSS.4.3',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'history',
            prompt: 'Which African American pioneer won her freedom in California and became a generous Los Angeles community leader?',
            choices: ['Biddy Mason', 'Harriet Tubman', 'Rosa Parks', 'Dolores Huerta'],
            answer: 'Biddy Mason',
            explain: 'Biddy Mason gained her freedom in 1856, bought land in Los Angeles, and helped found First AME Church.',
            standard: 'HSS.4.3',
            source: 'arcade-original'
        },

        // Grade 4 Civics (+14)
        {
            grade: 4, topic: 'civics',
            prompt: 'What document serves as the supreme law of California’s state government?',
            choices: ['California Constitution', 'Declaration of Independence', 'City Charter', 'Bear Flag Proclamation'],
            answer: 'California Constitution',
            explain: 'First written in 1849, the California Constitution sets up the state’s government and protects residents’ rights.',
            standard: 'HSS.4.5',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'civics',
            prompt: 'How long is one term in office for the Governor of California?',
            choices: ['4 years', '2 years', '6 years', '10 years'],
            answer: '4 years',
            explain: 'California voters elect a Governor every four years, with a limit of two terms.',
            standard: 'HSS.4.5',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'civics',
            prompt: 'What are the three branches of California’s state government?',
            choices: ['Executive, Legislative, and Judicial', 'City, County, and District', 'Coastal, Valley, and Mountain', 'Army, Navy, and Air Force'],
            answer: 'Executive, Legislative, and Judicial',
            explain: 'Like the U.S. government, California divides power among Executive, Legislative, and Judicial branches.',
            standard: 'HSS.4.5',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'civics',
            prompt: 'Who steps in to lead California if the Governor cannot finish their term?',
            choices: ['Lieutenant Governor', 'Chief Justice', 'Mayor of Sacramento', 'Secretary of Education'],
            answer: 'Lieutenant Governor',
            explain: 'The Lieutenant Governor is second in command of California’s executive branch.',
            standard: 'HSS.4.5',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'civics',
            prompt: 'Which elected California official serves as the state’s chief lawyer to enforce state laws?',
            choices: ['Attorney General', 'State Treasurer', 'County Sheriff', 'City Clerk'],
            answer: 'Attorney General',
            explain: 'The California Attorney General heads the state Department of Justice and represents the state in court.',
            standard: 'HSS.4.5',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'civics',
            prompt: 'Which elected California official oversees statewide elections and keeps official state records?',
            choices: ['Secretary of State', 'Lieutenant Governor', 'Assembly Speaker', 'Park Commissioner'],
            answer: 'Secretary of State',
            explain: 'California’s Secretary of State manages voter registration, election results, and state archives.',
            standard: 'HSS.4.5',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'civics',
            prompt: 'What process lets California voters gather signatures to put a new proposed state law directly on the ballot?',
            choices: ['Initiative', 'Veto', 'Pardon', 'Treaty'],
            answer: 'Initiative',
            explain: 'Through the ballot initiative process, California citizens can propose and vote directly on propositions.',
            standard: 'HSS.4.5',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'civics',
            prompt: 'What process allows California voters to vote to remove an elected state official before their term ends?',
            choices: ['Recall', 'Census', 'Audit', 'Charter'],
            answer: 'Recall',
            explain: 'A recall election gives California voters the power to decide whether to remove a sitting official.',
            standard: 'HSS.4.5',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'civics',
            prompt: 'Which level of government in California runs city police, local parks, and neighborhood street repairs?',
            choices: ['Local government', 'Federal government', 'California Supreme Court', 'State Senate'],
            answer: 'Local government',
            explain: 'City and county governments handle local services such as police, fire protection, and city parks.',
            standard: 'HSS.4.5',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'civics',
            prompt: 'Which level of government in California manages state parks, public universities, and driver’s licenses?',
            choices: ['State government', 'City council', 'Neighborhood association', 'School PTA'],
            answer: 'State government',
            explain: 'California’s state government oversees state highways, the DMV, state parks, and public university systems.',
            standard: 'HSS.4.5',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'civics',
            prompt: 'What is the official state flower of California?',
            choices: ['California poppy', 'Rose', 'Sunflower', 'Bluebonnet'],
            answer: 'California poppy',
            explain: 'The bright golden-orange California poppy became the official state flower in 1903.',
            standard: 'HSS.4.5',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'civics',
            prompt: 'What is the official state bird of California?',
            choices: ['California quail', 'Bald eagle', 'Western bluebird', 'Pelican'],
            answer: 'California quail',
            explain: 'Recognized by the curved plume on its head, the California quail was named the state bird in 1931.',
            standard: 'HSS.4.5',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'civics',
            prompt: 'How does a bill normally become a law in California?',
            choices: ['Both houses of the Legislature pass it and the Governor signs it', 'A mayor writes it on a poster', 'A single judge announces it', 'One city council votes on it'],
            answer: 'Both houses of the Legislature pass it and the Governor signs it',
            explain: 'Both the State Assembly and State Senate must approve a bill before sending it to the Governor to sign.',
            standard: 'HSS.4.5',
            source: 'arcade-original'
        },
        {
            grade: 4, topic: 'civics',
            prompt: 'What can the California Legislature do if the Governor vetoes a bill?',
            choices: ['Override the veto with a two-thirds vote in both houses', 'Ask the mayor to sign it instead', 'Cancel all future elections', 'Send it to another state'],
            answer: 'Override the veto with a two-thirds vote in both houses',
            explain: 'Checks and balances let the Assembly and Senate override a Governor’s veto with a two-thirds majority.',
            standard: 'HSS.4.5',
            source: 'arcade-original'
        },

        // --- EXPANDED GRADE 5 BANK (35 more -> 60 total: 20 geo, 20 civics, 20 history) ---
        // Grade 5 Geo (+12)
        {
            grade: 5, topic: 'geo',
            prompt: 'Which rugged mountain range stretches from Canada through the western United States down to New Mexico?',
            choices: ['Rocky Mountains', 'Appalachian Mountains', 'Sierra Nevada', 'Ozark Mountains'],
            answer: 'Rocky Mountains',
            explain: 'The Rocky Mountains are the largest mountain system in North America.',
            standard: 'HSS.5.9',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'geo',
            prompt: 'What were the three geographic regions of the original 13 American colonies?',
            choices: ['New England, Middle, and Southern Colonies', 'Pacific, Mountain, and Desert Colonies', 'Northern, Western, and Island Colonies', 'Atlantic, Plains, and Arctic Colonies'],
            answer: 'New England, Middle, and Southern Colonies',
            explain: 'Each colonial region developed a distinct economy based on its climate and geography.',
            standard: 'HSS.5.9',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'geo',
            prompt: 'Which colonial region had rocky soil, cold winters, and an economy focused on fishing and shipbuilding?',
            choices: ['New England Colonies', 'Southern Colonies', 'Middle Colonies', 'Pacific Colonies'],
            answer: 'New England Colonies',
            explain: 'Thick forests and deep coastal harbors helped New England become a hub for shipbuilding and trade.',
            standard: 'HSS.5.9',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'geo',
            prompt: 'Which colonial region was nicknamed the "Breadbasket Colonies" for its fertile soil and wheat farms?',
            choices: ['Middle Colonies', 'New England Colonies', 'Southern Colonies', 'Western Territories'],
            answer: 'Middle Colonies',
            explain: 'Pennsylvania, New York, New Jersey, and Delaware grew abundant grain crops like wheat and barley.',
            standard: 'HSS.5.9',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'geo',
            prompt: 'Which colonial region had a warm climate, long growing seasons, and large plantations growing tobacco and rice?',
            choices: ['Southern Colonies', 'New England Colonies', 'Middle Colonies', 'Great Lakes Colonies'],
            answer: 'Southern Colonies',
            explain: 'Warm weather and rich coastal plains shaped the plantation economy of the Southern Colonies.',
            standard: 'HSS.5.9',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'geo',
            prompt: 'What vast, flat grassland region stretches across the central United States east of the Rocky Mountains?',
            choices: ['Great Plains', 'Atlantic Coastal Plain', 'Mojave Basin', 'Everglades'],
            answer: 'Great Plains',
            explain: 'The Great Plains extend from Texas to Canada and are known for wide prairies and grain farming.',
            standard: 'HSS.5.9',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'geo',
            prompt: 'Which major river in the American Southwest carved the Grand Canyon over millions of years?',
            choices: ['Colorado River', 'Mississippi River', 'Hudson River', 'Ohio River'],
            answer: 'Colorado River',
            explain: 'The Colorado River eroded deep layers of rock in Arizona to form the Grand Canyon.',
            standard: 'HSS.5.9',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'geo',
            prompt: 'Which large body of water borders the southern coast of the United States from Texas to Florida?',
            choices: ['Gulf of Mexico', 'Hudson Bay', 'Puget Sound', 'Chesapeake Bay'],
            answer: 'Gulf of Mexico',
            explain: 'The Mississippi River empties into the Gulf of Mexico near New Orleans, Louisiana.',
            standard: 'HSS.5.9',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'geo',
            prompt: 'Which U.S. region includes states like Illinois, Ohio, and Michigan and is known for farming and Great Lakes cities?',
            choices: ['Midwest', 'Southwest', 'Northeast', 'Southeast'],
            answer: 'Midwest',
            explain: 'The Midwest sits in the north-central United States and is a major center of agriculture and industry.',
            standard: 'HSS.5.9',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'geo',
            prompt: 'What is the capital city of Texas?',
            choices: ['Austin', 'Houston', 'Dallas', 'San Antonio'],
            answer: 'Austin',
            explain: 'Austin is the state capital of Texas, located in the central part of the state.',
            standard: 'HSS.5.9',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'geo',
            prompt: 'What is the capital city of New York?',
            choices: ['Albany', 'New York City', 'Buffalo', 'Syracuse'],
            answer: 'Albany',
            explain: 'Albany, located along the Hudson River, has been New York’s state capital since 1797.',
            standard: 'HSS.5.9',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'geo',
            prompt: 'What ridge along the Rocky Mountains divides rivers flowing east toward the Atlantic from rivers flowing west toward the Pacific?',
            choices: ['Continental Divide', 'Prime Meridian', 'Mason-Dixon Line', 'Tropic of Cancer'],
            answer: 'Continental Divide',
            explain: 'Water falling on the western side of the Continental Divide drains toward the Pacific Ocean.',
            standard: 'HSS.5.9',
            source: 'arcade-original'
        },

        // Grade 5 History (+11)
        {
            grade: 5, topic: 'history',
            prompt: 'Which confederacy of Native American nations in the Northeast inspired early ideas of representative government?',
            choices: ['Haudenosaunee (Iroquois Confederacy)', 'Ancient Mayan Empire', 'Highland Inca Empire', 'Early Roman Republic'],
            answer: 'Haudenosaunee (Iroquois Confederacy)',
            explain: 'The Haudenosaunee united multiple nations under a Great Law of Peace with a council of representatives.',
            standard: 'HSS.5.5',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'history',
            prompt: 'How did Native American nations of the Great Plains, such as the Lakota, adapt to following migrating bison herds?',
            choices: ['They lived in portable tipis made of poles and hides', 'They built brick castles', 'They carved ocean plank canoes', 'They lived only in cliff caves'],
            answer: 'They lived in portable tipis made of poles and hides',
            explain: 'Tipis could be quickly packed and moved as Plains communities followed bison across the grasslands.',
            standard: 'HSS.5.5',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'history',
            prompt: 'What was the first permanent English settlement in North America, founded in Virginia in 1607?',
            choices: ['Jamestown', 'Plymouth', 'Boston', 'Philadelphia'],
            answer: 'Jamestown',
            explain: 'English colonists established Jamestown in 1607 along the James River in Virginia.',
            standard: 'HSS.5.5',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'history',
            prompt: 'What was the widespread exchange of plants, animals, ideas, and diseases between Europe, Africa, and the Americas after 1492 called?',
            choices: ['Columbian Exchange', 'Silk Road', 'Oregon Trail', 'Pony Express'],
            answer: 'Columbian Exchange',
            explain: 'The Columbian Exchange reshaped diets and societies across the globe, bringing crops like corn and potatoes to Europe and horses to the Americas.',
            standard: 'HSS.5.5',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'history',
            prompt: 'Which 1777 American victory in New York convinced France to ally with the United States in the Revolutionary War?',
            choices: ['Battle of Saratoga', 'Battle of Bunker Hill', 'Battle of Gettysburg', 'Battle of New Orleans'],
            answer: 'Battle of Saratoga',
            explain: 'Saratoga was a major turning point that brought crucial French troops, ships, and supplies to the Patriot cause.',
            standard: 'HSS.5.5',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'history',
            prompt: 'Which harsh 1777–1778 winter camp in Pennsylvania tested George Washington’s Continental Army before they emerged better trained?',
            choices: ['Valley Forge', 'Fort Ticonderoga', 'Jamestown Fort', 'Alamo'],
            answer: 'Valley Forge',
            explain: 'Despite freezing cold and scarce supplies at Valley Forge, the Continental Army trained hard and grew more disciplined.',
            standard: 'HSS.5.5',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'history',
            prompt: 'Which 1783 agreement officially ended the American Revolutionary War and recognized U.S. independence?',
            choices: ['Treaty of Paris', 'Treaty of Guadalupe Hidalgo', 'Mayflower Compact', 'Bill of Rights'],
            answer: 'Treaty of Paris',
            explain: 'In the 1783 Treaty of Paris, Great Britain recognized the United States as an independent nation.',
            standard: 'HSS.5.5',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'history',
            prompt: 'Who led the 1804–1806 expedition to explore the Louisiana Territory all the way to the Pacific Ocean?',
            choices: ['Meriwether Lewis and William Clark', 'Orville and Wilbur Wright', 'John Adams and Thomas Paine', 'Daniel Boone and Davy Crockett'],
            answer: 'Meriwether Lewis and William Clark',
            explain: 'President Thomas Jefferson sent Lewis and Clark’s Corps of Discovery to map the West and study its plants, animals, and peoples.',
            standard: 'HSS.5.5',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'history',
            prompt: 'Which Shoshone woman served as a vital interpreter and guide for the Lewis and Clark expedition?',
            choices: ['Sacagawea', 'Pocahontas', 'Harriet Tubman', 'Betsy Ross'],
            answer: 'Sacagawea',
            explain: 'Sacagawea helped the expedition communicate with Indigenous nations and navigate rugged western terrain.',
            standard: 'HSS.5.5',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'history',
            prompt: 'What 2,000-mile wagon route carried thousands of pioneers from Missouri to the Pacific Northwest in the 1840s?',
            choices: ['Oregon Trail', 'Appalachian Trail', 'El Camino Real', 'Erie Canal'],
            answer: 'Oregon Trail',
            explain: 'Pioneer families traveled in covered wagons along the Oregon Trail seeking farmland and new opportunities.',
            standard: 'HSS.5.5',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'history',
            prompt: 'What 1787 meeting in Philadelphia replaced the weak Articles of Confederation with the U.S. Constitution?',
            choices: ['Constitutional Convention', 'First Continental Congress', 'Boston Town Meeting', 'Seneca Falls Convention'],
            answer: 'Constitutional Convention',
            explain: 'Delegates from twelve states gathered in Philadelphia in 1787 to write a stronger framework for the nation.',
            standard: 'HSS.5.5',
            source: 'arcade-original'
        },

        // Grade 5 Civics (+12)
        {
            grade: 5, topic: 'civics',
            prompt: 'What is the opening paragraph of the U.S. Constitution that begins with "We the People" called?',
            choices: ['The Preamble', 'The Bill of Rights', 'The Epilogue', 'The Index'],
            answer: 'The Preamble',
            explain: 'The Preamble states the purposes of the Constitution and shows that government power comes from the people.',
            standard: 'HSS.5.7',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'civics',
            prompt: 'What system of government divides power between the national government and the state governments?',
            choices: ['Federalism', 'Monarchy', 'Dictatorship', 'Feudalism'],
            answer: 'Federalism',
            explain: 'Under federalism, the federal government handles national issues while states manage local and regional matters.',
            standard: 'HSS.5.7',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'civics',
            prompt: 'How is the number of seats each state receives in the U.S. House of Representatives decided?',
            choices: ['By each state’s population', 'By each state’s land area', 'Every state gets exactly two', 'By the order states joined'],
            answer: 'By each state’s population',
            explain: 'More populous states like California have more U.S. Representatives than smaller states.',
            standard: 'HSS.5.7',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'civics',
            prompt: 'How many total voting members serve in the U.S. House of Representatives?',
            choices: ['435', '100', '50', '200'],
            answer: '435',
            explain: 'The House of Representatives has 435 voting members elected every two years.',
            standard: 'HSS.5.7',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'civics',
            prompt: 'How many justices serve on the United States Supreme Court?',
            choices: ['9', '5', '12', '50'],
            answer: '9',
            explain: 'The U.S. Supreme Court consists of one Chief Justice and eight Associate Justices.',
            standard: 'HSS.5.7',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'civics',
            prompt: 'Which amendment in the Bill of Rights protects freedom of speech, religion, press, assembly, and petition?',
            choices: ['First Amendment', 'Second Amendment', 'Fifth Amendment', 'Tenth Amendment'],
            answer: 'First Amendment',
            explain: 'The First Amendment safeguards five core freedoms essential to American democracy.',
            standard: 'HSS.5.7',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'civics',
            prompt: 'What is a formal change or addition to the U.S. Constitution called?',
            choices: ['An amendment', 'A veto', 'A treaty', 'A proclamation'],
            answer: 'An amendment',
            explain: 'The Constitution has been amended 27 times since it was ratified.',
            standard: 'HSS.5.7',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'civics',
            prompt: 'Which branch of the U.S. government has the constitutional power to declare war and approve federal budgets?',
            choices: ['Legislative Branch (Congress)', 'Judicial Branch', 'State Governors', 'Supreme Court'],
            answer: 'Legislative Branch (Congress)',
            explain: 'The Constitution grants Congress the power to tax, spend federal money, and declare war.',
            standard: 'HSS.5.7',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'civics',
            prompt: 'How can the Judicial Branch check the power of Congress and the President?',
            choices: ['By declaring laws or actions unconstitutional', 'By vetoing state budgets', 'By commanding the army', 'By writing new tax laws'],
            answer: 'By declaring laws or actions unconstitutional',
            explain: 'Through judicial review, courts can strike down laws or executive actions that violate the Constitution.',
            standard: 'HSS.5.7',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'civics',
            prompt: 'What does "separation of powers" mean in the U.S. Constitution?',
            choices: ['Dividing government authority among three distinct branches', 'Separating each state with high walls', 'Giving all power to one leader', 'Ending all state governments'],
            answer: 'Dividing government authority among three distinct branches',
            explain: 'Separation of powers splits lawmaking, law enforcement, and judging across three branches.',
            standard: 'HSS.5.7',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'civics',
            prompt: 'What 1787 agreement created a two-house Congress with equal Senate representation and population-based House representation?',
            choices: ['The Great Compromise', 'The Stamp Act', 'The Mayflower Compact', 'The Monroe Doctrine'],
            answer: 'The Great Compromise',
            explain: 'The Great Compromise balanced the interests of both large and small states at the Constitutional Convention.',
            standard: 'HSS.5.7',
            source: 'arcade-original'
        },
        {
            grade: 5, topic: 'civics',
            prompt: 'What is the main constitutional purpose of the U.S. Census taken every 10 years?',
            choices: ['To count the population and apportion seats in the House of Representatives', 'To elect a brand-new set of Supreme Court justices', 'To rewrite the first ten amendments of the Constitution', 'To choose new capital cities for every state'],
            answer: 'To count the population and apportion seats in the House of Representatives',
            explain: 'Every decade, the U.S. Census counts residents so House seats and federal funds are distributed fairly.',
            standard: 'HSS.5.7',
            source: 'arcade-original'
        }
    ];

    const pickHist = (arr, rng) => global.ArcadeDB.templateUtils.pickOne(arr, rng);
    const shuffleHist = (arr, rng) => global.ArcadeDB.templateUtils.shuffleCopy(arr, rng);

    const HISTORY_TEMPLATES = [
        {
            id: 'hist_g3_civics_community',
            grade: 3,
            topic: 'civics',
            standard: 'HSS.3.4',
            source: 'arcade-original',
            skillId: 'social_history_civics',
            slots: {
                roles: [
                    { role: 'City Mayor', duty: 'Leads the city government and works with the city council', distractors: ['Commands the entire U.S. Navy', 'Writes federal treaties with foreign nations', 'Prints national paper money'] },
                    { role: 'Public Library', duty: 'Provides free books, computers, and learning spaces for residents', distractors: ['Collects federal income taxes', 'Builds interstate highways across states', 'Inspects international cargo ships'] },
                    { role: 'Local School Board', duty: 'Sets policies and budgets for public schools in the district', distractors: ['Approves U.S. Supreme Court justices', 'Controls national park borders', 'Operates commercial airlines'] },
                    { role: 'Community Volunteer', duty: 'Helps neighbors and improves local parks without pay', distractors: ['Passes state criminal laws alone', 'Assigns national postal zip codes', 'Commands state highway patrols'] }
                ]
            },
            expand(rng) {
                const r = pickHist(this.slots.roles, rng);
                const choices = shuffleHist([r.duty, ...r.distractors], rng);
                const explain = `In a local community, the ${r.role} ${r.duty.toLowerCase()}.`;
                return {
                    id: `${this.id}:${r.role.replace(/\s+/g, '_')}`,
                    templateId: this.id,
                    grade: this.grade,
                    topic: this.topic,
                    key: `g3_civ_${r.role.replace(/\s+/g, '_')}`,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `How does a ${r.role} serve a local community?`,
                    choices,
                    answer: r.duty,
                    explain,
                    explanation: explain
                };
            }
        },
        {
            id: 'hist_g3_economics_choices',
            grade: 3,
            topic: 'civics',
            standard: 'HSS.3.5',
            source: 'arcade-original',
            skillId: 'social_history_civics',
            slots: {
                cases: [
                    { term: 'Opportunity cost', clue: 'Maya has $5 and buys a soccer ball instead of a storybook; the storybook she gave up', distractors: ['Sales tax', 'Natural resource', 'Bar graph'] },
                    { term: 'Producer', clue: 'A local baker who makes fresh bread to sell at the farmers market', distractors: ['Consumer', 'Importer', 'Historian'] },
                    { term: 'Consumer', clue: 'A family buying oranges and honey at a neighborhood market', distractors: ['Producer', 'Manufacturer', 'Governor'] },
                    { term: 'Scarcity', clue: 'When a town has fewer bicycles than the number of people who want to buy them', distractors: ['Surplus', 'Exports', 'Elevation'] }
                ]
            },
            expand(rng) {
                const c = pickHist(this.slots.cases, rng);
                const choices = shuffleHist([c.term, ...c.distractors], rng);
                const explain = `"${c.term}" describes: ${c.clue.toLowerCase()}.`;
                return {
                    id: `${this.id}:${c.term.replace(/\s+/g, '_')}`,
                    templateId: this.id,
                    grade: this.grade,
                    topic: this.topic,
                    key: `g3_econ_${c.term.replace(/\s+/g, '_')}`,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `Which economic term best matches this example: "${c.clue}"?`,
                    choices,
                    answer: c.term,
                    explain,
                    explanation: explain
                };
            }
        },
        {
            id: 'hist_g4_ca_regions',
            grade: 4,
            topic: 'geo',
            standard: 'HSS.4.1',
            source: 'arcade-original',
            skillId: 'social_geography',
            slots: {
                regions: [
                    { region: 'Central Valley', fact: 'Rich farmland between the Coast Ranges and Sierra Nevada that grows fruits and vegetables', distractors: ['Pacific Ocean shipping ports and misty redwood cliffs', 'Hot dry basins like Death Valley and the Mojave', 'Snowy granite peaks including Mount Whitney'] },
                    { region: 'Sierra Nevada Mountains', fact: 'High snow-capped mountain range supplying snowmelt water to California rivers', distractors: ['Flat coastal beaches stretching from San Diego to Eureka', 'Dry desert sand dunes near the Arizona border', 'Flat agricultural plains near Fresno and Bakersfield'] },
                    { region: 'Coastal Region', fact: 'Pacific Ocean shoreline known for harbors, fishing, and mild ocean breezes', distractors: ['Inland desert basins with very little annual rainfall', 'Alpine granite peaks above ten thousand feet', 'Landlocked farmland far from ocean ports'] },
                    { region: 'Desert Region', fact: 'Southeastern California area with arid climate, cacti, and Joshua Tree', distractors: ['Foggy northern redwood forests along the coast', 'High alpine ski slopes near Lake Tahoe', 'Rich river delta marshes around Sacramento'] }
                ]
            },
            expand(rng) {
                const r = pickHist(this.slots.regions, rng);
                const choices = shuffleHist([r.fact, ...r.distractors], rng);
                const explain = `California's ${r.region} is known for: ${r.fact.toLowerCase()}.`;
                return {
                    id: `${this.id}:${r.region.replace(/\s+/g, '_')}`,
                    templateId: this.id,
                    grade: this.grade,
                    topic: this.topic,
                    key: `ca_reg_${r.region.replace(/\s+/g, '_')}`,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `Which description best fits California's ${r.region}?`,
                    choices,
                    answer: r.fact,
                    explain,
                    explanation: explain
                };
            }
        },
        {
            id: 'hist_g4_ca_milestones',
            grade: 4,
            topic: 'ca_history',
            standard: 'HSS.4.3',
            source: 'arcade-original',
            skillId: 'social_history_civics',
            slots: {
                events: [
                    { event: 'Discovery of gold at Sutter\'s Mill', year: '1848', distractors: ['1776', '1906', '1969'], explain: 'James Marshall found gold at Sutter\'s Mill in January 1848, sparking the Gold Rush.' },
                    { event: 'California became the 31st U.S. state', year: '1850', distractors: ['1821', '1888', '1920'], explain: 'California entered the Union as a free state on September 9, 1850.' },
                    { event: 'Transcontinental Railroad completed at Promontory Summit', year: '1869', distractors: ['1846', '1915', '1787'], explain: 'Completed in 1869, the railroad linked California to the eastern United States.' },
                    { event: 'Bear Flag Revolt in Sonoma', year: '1846', distractors: ['1769', '1899', '1945'], explain: 'In June 1846, settlers raised the Bear Flag in Sonoma during the Mexican-American War.' }
                ]
            },
            expand(rng) {
                const e = pickHist(this.slots.events, rng);
                const choices = shuffleHist([e.year, ...e.distractors], rng);
                return {
                    id: `${this.id}:${e.year}`,
                    templateId: this.id,
                    grade: this.grade,
                    topic: this.topic,
                    key: `ca_yr_${e.year}`,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `In what year did this California history milestone occur: "${e.event}"?`,
                    choices,
                    answer: e.year,
                    explain: e.explain,
                    explanation: e.explain
                };
            }
        },
        {
            id: 'hist_g5_revolution_causes',
            grade: 5,
            topic: 'us_history',
            standard: 'HSS.5.5',
            source: 'arcade-original',
            skillId: 'social_history_civics',
            slots: {
                events: [
                    { event: 'Stamp Act of 1765', impact: 'Taxed printed paper goods and united colonists against taxation without representation', distractors: ['Ended the Revolutionary War with Great Britain', 'Created the three branches of the U.S. Constitution', 'Purchased the Louisiana Territory from France'] },
                    { event: 'Boston Tea Party of 1773', impact: 'Colonists protested British tea taxes by dumping tea chests into Boston Harbor', distractors: ['Established the first permanent settlement at Jamestown', 'Signed the Bill of Rights in Philadelphia', 'Sent Lewis and Clark across the Rocky Mountains'] },
                    { event: 'Declaration of Independence (1776)', impact: 'Explained why the thirteen colonies were separating from British rule', distractors: ['Set up the British Parliament in London', 'Created the first transcontinental telegraph line', 'Ended the French and Indian War in 1763'] },
                    { event: 'Battles of Lexington and Concord (1775)', impact: 'Marked the opening armed clashes of the American Revolution', distractors: ['Ratified the U.S. Constitution across all states', 'Opened the Oregon Trail to western wagons', 'Built the Erie Canal across New York'] }
                ]
            },
            expand(rng) {
                const e = pickHist(this.slots.events, rng);
                const choices = shuffleHist([e.impact, ...e.distractors], rng);
                const explain = `The ${e.event} is significant because it ${e.impact.toLowerCase()}.`;
                return {
                    id: `${this.id}:${e.event.slice(0, 14).replace(/\s+/g, '_')}`,
                    templateId: this.id,
                    grade: this.grade,
                    topic: this.topic,
                    key: `rev_${e.event.slice(0, 12)}`,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `Why was the ${e.event} a turning point before or during the American Revolution?`,
                    choices,
                    answer: e.impact,
                    explain,
                    explanation: explain
                };
            }
        },
        {
            id: 'hist_g5_constitution_branches',
            grade: 5,
            topic: 'civics',
            standard: 'HSS.5.7',
            source: 'arcade-original',
            skillId: 'social_history_civics',
            slots: {
                powers: [
                    { action: 'Writes and passes federal laws in Congress', branch: 'Legislative Branch', distractors: ['Executive Branch', 'Judicial Branch', 'State Militia'] },
                    { action: 'Enforces federal laws and leads the executive departments', branch: 'Executive Branch', distractors: ['Legislative Branch', 'Judicial Branch', 'Colonial Assembly'] },
                    { action: 'Interprets the Constitution and reviews federal court cases', branch: 'Judicial Branch', distractors: ['Legislative Branch', 'Executive Branch', 'Town Council'] },
                    { action: 'Can veto a bill passed by Congress as a check on power', branch: 'Executive Branch', distractors: ['Judicial Branch', 'Legislative Branch', 'House of Burgesses'] }
                ]
            },
            expand(rng) {
                const p = pickHist(this.slots.powers, rng);
                const choices = shuffleHist([p.branch, ...p.distractors], rng);
                const explain = `Under the U.S. Constitution, the ${p.branch} ${p.action.toLowerCase()}.`;
                return {
                    id: `${this.id}:${p.action.slice(0, 14).replace(/\s+/g, '_')}`,
                    templateId: this.id,
                    grade: this.grade,
                    topic: this.topic,
                    key: `const_${p.branch.replace(/\s+/g, '_')}`,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `Which branch of the U.S. federal government: "${p.action}"?`,
                    choices,
                    answer: p.branch,
                    explain,
                    explanation: explain
                };
            }
        }
    ];

    function expandHistoryTemplates(grade, count = 8, seed = 404) {
        return global.ArcadeDB.templateUtils.expandTemplates(HISTORY_TEMPLATES, grade, count, seed, 73);
    }

    global.ArcadeDB.historyTemplates = HISTORY_TEMPLATES;
    global.ArcadeDB.expandHistoryTemplates = expandHistoryTemplates;
})(window);
