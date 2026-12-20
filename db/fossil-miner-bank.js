(function (global) {
    'use strict';

    global.ArcadeDB = global.ArcadeDB || {};

    /**
     * Grade-isolated CA NGSS Dig Missions for Fossil Miner (Grades 3, 4, 5).
     * Each grade has 6 distinct missions covering all 3 CA NGSS strands:
     *   - science_earth_space
     *   - science_life
     *   - science_physical
     * Every specimen carries a short 1-3 word pill label, its true category,
     * and a conceptual explanation shown in the Lab Note when misclassified.
     */
    const FOSSIL_MINER_BANK = [
        // ==================== GRADE 3 (6 Missions) ====================
        {
            id: 'g3_ocean_fossils',
            grade: 3,
            standard: '3-LS4-1',
            skillId: 'science_life',
            source: 'arcade-original',
            title: 'Ancient Seafloor Dig',
            rule: 'Mine fossils that prove this land was once an OCEAN',
            targets: [
                { key: 'shark_tooth', label: 'Shark Tooth', category: 'Ocean Fossil', explain: 'Sharks live in ocean water, so shark teeth show an ancient sea.' },
                { key: 'ammonite', label: 'Ammonite Shell', category: 'Ocean Fossil', explain: 'Ammonites were coiled ocean creatures related to squid.' },
                { key: 'coral_branch', label: 'Fossil Coral', category: 'Ocean Fossil', explain: 'Coral reefs grow in warm, shallow ocean water.' },
                { key: 'sea_star', label: 'Sea Star', category: 'Ocean Fossil', explain: 'Sea stars are marine animals that live on the ocean floor.' },
                { key: 'trilobite', label: 'Trilobite', category: 'Ocean Fossil', explain: 'Trilobites crawled along ancient ocean bottoms.' },
                { key: 'clam_shell', label: 'Clam Shell', category: 'Ocean Fossil', explain: 'Clams filter food from sea or coastal water.' },
                { key: 'fish_skeleton', label: 'Fish Skeleton', category: 'Ocean Fossil', explain: 'Fossilized ocean fish prove water covered the area.' }
            ],
            decoys: [
                { key: 'fern_leaf', label: 'Fern Leaf', category: 'Land Plant Fossil', explain: 'Ferns grow on damp land forests, not on the ocean floor.' },
                { key: 'dino_footprint', label: 'Dino Footprint', category: 'Land Animal Fossil', explain: 'Dinosaur tracks were pressed into mud on dry land.' },
                { key: 'mammoth_tusk', label: 'Mammoth Tusk', category: 'Land Animal Fossil', explain: 'Woolly mammoths walked on cold land grasslands, not in oceans.' },
                { key: 'pine_cone', label: 'Pine Cone', category: 'Land Plant Fossil', explain: 'Pine trees grow on land, not underwater in the sea.' },
                { key: 'bird_feather', label: 'Bird Feather', category: 'Land Animal Fossil', explain: 'Feathered birds lived in trees and skies above land.' }
            ]
        },
        {
            id: 'g3_inherited_traits',
            grade: 3,
            standard: '3-LS3-1',
            skillId: 'science_life',
            source: 'arcade-original',
            title: 'Trait Cavern',
            rule: 'Mine INHERITED traits passed from parents to offspring',
            targets: [
                { key: 'eye_color', label: 'Eye Color', category: 'Inherited Trait', explain: 'Eye color is passed down from parents before birth.' },
                { key: 'fur_stripes', label: 'Tiger Stripes', category: 'Inherited Trait', explain: 'A tiger cub inherits its striped fur pattern from its parents.' },
                { key: 'leaf_shape', label: 'Oak Leaf Shape', category: 'Inherited Trait', explain: 'Plants inherit their leaf shape from parent plants.' },
                { key: 'beak_shape', label: 'Beak Shape', category: 'Inherited Trait', explain: 'Birds are born with the beak shape inherited from their parents.' },
                { key: 'dimples', label: 'Dimples', category: 'Inherited Trait', explain: 'Dimples are an inherited physical feature from parents.' },
                { key: 'flower_color', label: 'Petal Color', category: 'Inherited Trait', explain: 'Flower petal color is inherited from the parent plants.' },
                { key: 'curly_hair', label: 'Curly Hair', category: 'Inherited Trait', explain: 'Hair texture is passed from parents to their children.' }
            ],
            decoys: [
                { key: 'riding_bike', label: 'Riding a Bike', category: 'Learned Behavior', explain: 'Riding a bike is practiced and learned, not inherited at birth.' },
                { key: 'dog_sit', label: 'Dog Sitting', category: 'Learned Behavior', explain: 'A dog learns to sit on command through training.' },
                { key: 'scar_knee', label: 'Knee Scar', category: 'Acquired Trait', explain: 'A scar comes from an injury during life, not from parents.' },
                { key: 'reading_book', label: 'Reading Books', category: 'Learned Behavior', explain: 'Reading is a skill learned by studying and practicing.' },
                { key: 'playing_piano', label: 'Playing Piano', category: 'Learned Behavior', explain: 'Playing music is learned through lessons and practice.' }
            ]
        },
        {
            id: 'g3_magnetic_materials',
            grade: 3,
            standard: '3-PS2-3',
            skillId: 'science_physical',
            source: 'arcade-original',
            title: 'Magnetite Mine',
            rule: 'Mine objects attracted to a MAGNET',
            targets: [
                { key: 'iron_nail', label: 'Iron Nail', category: 'Magnetic', explain: 'Iron is a magnetic metal that magnets pull strongly.' },
                { key: 'steel_clip', label: 'Steel Paperclip', category: 'Magnetic', explain: 'Steel contains iron, so magnets attract steel paperclips.' },
                { key: 'nickel_coin', label: 'Nickel Rod', category: 'Magnetic', explain: 'Nickel is one of the magnetic metals pulled by magnets.' },
                { key: 'cobalt_ore', label: 'Cobalt Ore', category: 'Magnetic', explain: 'Cobalt is a naturally magnetic metal.' },
                { key: 'steel_bolt', label: 'Steel Bolt', category: 'Magnetic', explain: 'Steel bolts are made mostly of iron and stick to magnets.' },
                { key: 'iron_filings', label: 'Iron Filings', category: 'Magnetic', explain: 'Tiny iron bits line up along a magnetic field.' },
                { key: 'steel_spoon', label: 'Steel Spoon', category: 'Magnetic', explain: 'Iron-rich steel spoons are attracted to magnets.' }
            ],
            decoys: [
                { key: 'wood_block', label: 'Wood Block', category: 'Non-Magnetic', explain: 'Wood is not a magnetic metal, so magnets do not pull it.' },
                { key: 'glass_marble', label: 'Glass Marble', category: 'Non-Magnetic', explain: 'Glass has no iron, nickel, or cobalt, so it is non-magnetic.' },
                { key: 'plastic_comb', label: 'Plastic Comb', category: 'Non-Magnetic', explain: 'Plastic is not attracted to magnets.' },
                { key: 'rubber_ball', label: 'Rubber Ball', category: 'Non-Magnetic', explain: 'Rubber is non-magnetic and will not stick to a magnet.' },
                { key: 'cotton_cloth', label: 'Cotton Cloth', category: 'Non-Magnetic', explain: 'Fabric made from cotton plants is not magnetic.' }
            ]
        },
        {
            id: 'g3_push_pull_forces',
            grade: 3,
            standard: '3-PS2-1',
            skillId: 'science_physical',
            source: 'arcade-original',
            title: 'Motion Shaft',
            rule: 'Mine examples of UNBALANCED forces causing motion',
            targets: [
                { key: 'kicking_ball', label: 'Kicking a Ball', category: 'Unbalanced Force', explain: 'Your foot applies a stronger push than friction, making the ball move.' },
                { key: 'falling_apple', label: 'Falling Apple', category: 'Unbalanced Force', explain: 'Gravity pulls the apple downward faster when nothing holds it up.' },
                { key: 'sled_downhill', label: 'Sled Downhill', category: 'Unbalanced Force', explain: 'Gravity pulls the sled down the slope, speeding it up.' },
                { key: 'rocket_launch', label: 'Rocket Launch', category: 'Unbalanced Force', explain: 'Upward thrust beats gravity, launching the rocket into the sky.' },
                { key: 'wagon_pull', label: 'Pulling a Wagon', category: 'Unbalanced Force', explain: 'A strong forward pull starts the wagon rolling.' },
                { key: 'braking_bike', label: 'Braking a Bike', category: 'Unbalanced Force', explain: 'Brake friction is stronger than forward motion, slowing the bike.' },
                { key: 'tug_win', label: 'Tug-of-War Win', category: 'Unbalanced Force', explain: 'One team pulls harder, moving the rope toward their side.' }
            ],
            decoys: [
                { key: 'book_desk', label: 'Book on Desk', category: 'Balanced Force', explain: 'Gravity down and the desk pushing up are equal, so the book stays still.' },
                { key: 'parked_car', label: 'Parked Car', category: 'Balanced Force', explain: 'A parked car has balanced forces and does not change motion.' },
                { key: 'tug_tie', label: 'Tug-of-War Tie', category: 'Balanced Force', explain: 'Equal pulls in opposite directions cancel out, so the rope stays still.' },
                { key: 'hanging_sign', label: 'Still Sign', category: 'Balanced Force', explain: 'The chain pulls up with the same force gravity pulls down.' },
                { key: 'rock_ground', label: 'Still Boulder', category: 'Balanced Force', explain: 'Balanced forces keep a resting boulder from moving.' }
            ]
        },
        {
            id: 'g3_weather_tools',
            grade: 3,
            standard: '3-ESS2-1',
            skillId: 'science_earth_space',
            source: 'arcade-original',
            title: 'Sky Station Vault',
            rule: 'Mine tools or data used to MEASURE WEATHER',
            targets: [
                { key: 'thermometer', label: 'Thermometer', category: 'Weather Measurement', explain: 'A thermometer measures how hot or cold the air is.' },
                { key: 'rain_gauge', label: 'Rain Gauge', category: 'Weather Measurement', explain: 'A rain gauge collects and measures rainfall depth.' },
                { key: 'wind_vane', label: 'Wind Vane', category: 'Weather Measurement', explain: 'A wind vane points in the direction the wind is blowing.' },
                { key: 'anemometer', label: 'Anemometer', category: 'Weather Measurement', explain: 'An anemometer spins to measure wind speed.' },
                { key: 'barometer', label: 'Barometer', category: 'Weather Measurement', explain: 'A barometer measures air pressure to help forecast storms.' },
                { key: 'hygrometer', label: 'Hygrometer', category: 'Weather Measurement', explain: 'A hygrometer measures humidity (water vapor in the air).' },
                { key: 'snow_ruler', label: 'Snow Depth', category: 'Weather Measurement', explain: 'Measuring snowfall tracks winter precipitation data.' }
            ],
            decoys: [
                { key: 'microscope', label: 'Microscope', category: 'Lab Tool', explain: 'A microscope magnifies tiny cells, not outdoor weather.' },
                { key: 'stethoscope', label: 'Stethoscope', category: 'Medical Tool', explain: 'Doctors use a stethoscope to listen to heartbeats, not weather.' },
                { key: 'telescope', label: 'Telescope', category: 'Space Tool', explain: 'A telescope views distant stars and planets in outer space.' },
                { key: 'compass_map', label: 'Hiking Map', category: 'Navigation Tool', explain: 'A hiking map shows trails and landforms rather than measuring weather.' },
                { key: 'stopwatch', label: 'Stopwatch', category: 'Timing Tool', explain: 'A stopwatch measures elapsed time in races, not weather conditions.' }
            ]
        },
        {
            id: 'g3_weather_hazards',
            grade: 3,
            standard: '3-ESS3-1',
            skillId: 'science_earth_space',
            source: 'arcade-original',
            title: 'Storm Shield Pit',
            rule: 'Mine designs that PROTECT buildings from weather hazards',
            targets: [
                { key: 'lightning_rod', label: 'Lightning Rod', category: 'Hazard Protection', explain: 'A lightning rod safely guides lightning electricity into the ground.' },
                { key: 'levee_wall', label: 'Flood Levee', category: 'Hazard Protection', explain: 'A levee is a raised bank that holds back rising floodwater.' },
                { key: 'storm_shutter', label: 'Storm Shutters', category: 'Hazard Protection', explain: 'Storm shutters protect windows from hurricane winds and debris.' },
                { key: 'stilts_house', label: 'House on Stilts', category: 'Hazard Protection', explain: 'Stilts lift coastal homes above storm-surge floodwater.' },
                { key: 'sandbag_wall', label: 'Sandbag Wall', category: 'Hazard Protection', explain: 'Sandbags block floodwater from entering doorways.' },
                { key: 'windbreak_trees', label: 'Windbreak Trees', category: 'Hazard Protection', explain: 'Rows of trees slow strong winds to protect farms and soil.' },
                { key: 'sloped_roof', label: 'Steep Snow Roof', category: 'Hazard Protection', explain: 'A steep roof lets heavy snow slide off before it collapses.' }
            ],
            decoys: [
                { key: 'paper_tent', label: 'Paper Tent', category: 'Not Weather-Safe', explain: 'Paper tears and collapses easily in rain or strong wind.' },
                { key: 'glass_fence', label: 'Thin Glass Wall', category: 'Not Weather-Safe', explain: 'Thin glass shatters under hail or flying storm debris.' },
                { key: 'flat_cardboard', label: 'Cardboard Roof', category: 'Not Weather-Safe', explain: 'Cardboard gets soggy and fails during heavy rain or snow.' },
                { key: 'open_window', label: 'Open Windows', category: 'Not Weather-Safe', explain: 'Open windows let storm wind and rain rush inside.' },
                { key: 'dry_brush', label: 'Dry Brush Pile', category: 'Not Weather-Safe', explain: 'Dry brush near a house increases fire danger instead of protecting it.' }
            ]
        },

        // ==================== GRADE 4 (6 Missions) ====================
        {
            id: 'g4_renewable_resources',
            grade: 4,
            standard: '4-ESS3-1',
            skillId: 'science_earth_space',
            source: 'arcade-original',
            title: 'Clean Energy Seam',
            rule: 'Mine RENEWABLE energy resources',
            targets: [
                { key: 'solar_energy', label: 'Solar Power', category: 'Renewable', explain: 'Sunlight naturally replenishes every single day.' },
                { key: 'wind_power', label: 'Wind Energy', category: 'Renewable', explain: 'Moving air is continually renewed by Earth’s atmosphere.' },
                { key: 'hydropower', label: 'Hydropower', category: 'Renewable', explain: 'Flowing river water is renewed by the water cycle.' },
                { key: 'geothermal', label: 'Geothermal Heat', category: 'Renewable', explain: 'Heat from deep inside Earth is a renewable energy source.' },
                { key: 'biomass', label: 'Plant Biomass', category: 'Renewable', explain: 'Fast-growing plant matter can be regrown as renewable fuel.' },
                { key: 'tidal_power', label: 'Ocean Tides', category: 'Renewable', explain: 'Ocean tides rise and fall reliably every day.' },
                { key: 'wave_energy', label: 'Ocean Waves', category: 'Renewable', explain: 'Wind-driven ocean waves continuously generate renewable energy.' }
            ],
            decoys: [
                { key: 'coal', label: 'Coal', category: 'Nonrenewable', explain: 'Coal is a fossil fuel that takes millions of years to form.' },
                { key: 'crude_oil', label: 'Crude Oil', category: 'Nonrenewable', explain: 'Oil (petroleum) is a limited fossil fuel that cannot quickly renew.' },
                { key: 'natural_gas', label: 'Natural Gas', category: 'Nonrenewable', explain: 'Natural gas is a nonrenewable underground fossil fuel.' },
                { key: 'diesel_fuel', label: 'Diesel Fuel', category: 'Nonrenewable', explain: 'Diesel is refined from nonrenewable petroleum.' },
                { key: 'uranium_ore', label: 'Uranium Ore', category: 'Nonrenewable', explain: 'Uranium is a mined mineral with a limited supply on Earth.' }
            ]
        },
        {
            id: 'g4_weathering_erosion',
            grade: 4,
            standard: '4-ESS2-1',
            skillId: 'science_earth_space',
            source: 'arcade-original',
            title: 'Canyon Carver Pit',
            rule: 'Mine examples of EROSION (moving rock or soil away)',
            targets: [
                { key: 'river_silt', label: 'River Carrying Silt', category: 'Erosion', explain: 'Flowing rivers transport sand and silt downstream (erosion).' },
                { key: 'wind_dunes', label: 'Wind Blowing Sand', category: 'Erosion', explain: 'Wind picks up and carries loose sand grains across dunes.' },
                { key: 'glacier_drag', label: 'Glacier Moving Rock', category: 'Erosion', explain: 'Moving glaciers scrape and carry boulders downhill.' },
                { key: 'ocean_waves', label: 'Waves Washing Sand', category: 'Erosion', explain: 'Ocean waves pull beach sand out to sea.' },
                { key: 'mudslide', label: 'Hillside Mudslide', category: 'Erosion', explain: 'Gravity pulls wet soil and rock down a steep slope.' },
                { key: 'rain_runoff', label: 'Rain Washing Soil', category: 'Erosion', explain: 'Rainwater runoff carries topsoil off bare hillsides.' },
                { key: 'dust_storm', label: 'Dust Storm', category: 'Erosion', explain: 'Strong winds lift and transport dry soil across miles.' }
            ],
            decoys: [
                { key: 'ice_wedging', label: 'Ice Cracking Rock', category: 'Weathering', explain: 'Freezing water breaks rock in place (weathering), without moving it away.' },
                { key: 'tree_roots', label: 'Roots Splitting Rock', category: 'Weathering', explain: 'Growing roots crack rock in place, which is physical weathering.' },
                { key: 'acid_rain', label: 'Acid Dissolving Rock', category: 'Weathering', explain: 'Acid rain breaks down rock chemically in place (chemical weathering).' },
                { key: 'rust_rock', label: 'Iron Rock Rusting', category: 'Weathering', explain: 'Rust weakens rock in place (chemical weathering), not transport.' },
                { key: 'delta_pile', label: 'Sand Piling Up', category: 'Deposition', explain: 'Dropping sediment in a new spot is deposition, not erosion.' }
            ]
        },
        {
            id: 'g4_conductors_insulators',
            grade: 4,
            standard: '4-PS3-2',
            skillId: 'science_physical',
            source: 'arcade-original',
            title: 'Copper Circuit Vein',
            rule: 'Mine good ELECTRICAL CONDUCTORS',
            targets: [
                { key: 'copper_wire', label: 'Copper Wire', category: 'Conductor', explain: 'Copper is a metal that lets electric current flow easily.' },
                { key: 'aluminum_foil', label: 'Aluminum Foil', category: 'Conductor', explain: 'Aluminum is a metal conductor used in power lines and circuits.' },
                { key: 'gold_contact', label: 'Gold Pin', category: 'Conductor', explain: 'Gold conducts electricity cleanly without rusting.' },
                { key: 'silver_bar', label: 'Silver Strip', category: 'Conductor', explain: 'Silver is one of the best electrical conductors on Earth.' },
                { key: 'brass_key', label: 'Brass Key', category: 'Conductor', explain: 'Brass is a metal alloy that conducts electric current.' },
                { key: 'steel_nail', label: 'Steel Nail', category: 'Conductor', explain: 'Steel conducts electricity through a closed circuit.' },
                { key: 'iron_rod', label: 'Iron Rod', category: 'Conductor', explain: 'Iron is a metal conductor that allows electrons to flow.' }
            ],
            decoys: [
                { key: 'rubber_glove', label: 'Rubber Glove', category: 'Insulator', explain: 'Rubber blocks electricity; electricians wear it for safety.' },
                { key: 'plastic_straw', label: 'Plastic Straw', category: 'Insulator', explain: 'Plastic is an insulator that stops electric current.' },
                { key: 'wooden_ruler', label: 'Wooden Ruler', category: 'Insulator', explain: 'Dry wood does not let electricity flow easily.' },
                { key: 'glass_jar', label: 'Glass Jar', category: 'Insulator', explain: 'Glass is an electrical insulator.' },
                { key: 'wool_yarn', label: 'Wool Yarn', category: 'Insulator', explain: 'Wool fibers do not conduct electric current.' }
            ]
        },
        {
            id: 'g4_light_reflection',
            grade: 4,
            standard: '4-PS4-2',
            skillId: 'science_physical',
            source: 'arcade-original',
            title: 'Crystal Mirror Cavern',
            rule: 'Mine surfaces that REFLECT light well',
            targets: [
                { key: 'glass_mirror', label: 'Silver Mirror', category: 'Reflective Surface', explain: 'A smooth silvered mirror bounces light straight back to your eyes.' },
                { key: 'calm_pond', label: 'Calm Pond', category: 'Reflective Surface', explain: 'Still water acts like a mirror and reflects clear images.' },
                { key: 'chrome_bumper', label: 'Polished Metal', category: 'Reflective Surface', explain: 'Shiny polished metal reflects most light that hits it.' },
                { key: 'safety_vest', label: 'Reflector Tape', category: 'Reflective Surface', explain: 'Reflective strips bounce headlights back so drivers can see you.' },
                { key: 'shiny_foil', label: 'Shiny Foil', category: 'Reflective Surface', explain: 'Smooth aluminum foil reflects bright beams of light.' },
                { key: 'white_snow', label: 'Bright Snow', category: 'Reflective Surface', explain: 'White snow reflects most sunlight instead of absorbing it.' },
                { key: 'shiny_spoon', label: 'Shiny Spoon', category: 'Reflective Surface', explain: 'A smooth metal spoon reflects light clearly.' }
            ],
            decoys: [
                { key: 'black_velvet', label: 'Black Velvet', category: 'Absorbs Light', explain: 'Dark, fuzzy black velvet absorbs almost all light.' },
                { key: 'charcoal', label: 'Charcoal Lump', category: 'Absorbs Light', explain: 'Rough black charcoal absorbs light instead of reflecting it.' },
                { key: 'black_asphalt', label: 'Dark Asphalt', category: 'Absorbs Light', explain: 'Dark road asphalt absorbs sunlight and heats up.' },
                { key: 'dark_soil', label: 'Dark Soil', category: 'Absorbs Light', explain: 'Rough dark soil absorbs most light rays.' },
                { key: 'black_felt', label: 'Black Felt', category: 'Absorbs Light', explain: 'Matte black felt traps light rather than bouncing it back.' }
            ]
        },
        {
            id: 'g4_plant_structures',
            grade: 4,
            standard: '4-LS1-1',
            skillId: 'science_life',
            source: 'arcade-original',
            title: 'Botany Strata',
            rule: 'Mine structures that help PLANTS survive and grow',
            targets: [
                { key: 'deep_roots', label: 'Deep Roots', category: 'Plant Structure', explain: 'Roots anchor plants and absorb water and minerals from soil.' },
                { key: 'green_leaves', label: 'Green Leaves', category: 'Plant Structure', explain: 'Leaves capture sunlight to make food for the plant.' },
                { key: 'cactus_spines', label: 'Cactus Spines', category: 'Plant Structure', explain: 'Spines protect desert cacti from thirsty animals and reduce water loss.' },
                { key: 'woody_stem', label: 'Woody Stem', category: 'Plant Structure', explain: 'Stems hold leaves up toward sunlight and carry water.' },
                { key: 'bright_petals', label: 'Bright Petals', category: 'Plant Structure', explain: 'Colorful petals attract bees and butterflies to pollinate flowers.' },
                { key: 'seed_coat', label: 'Hard Seed Coat', category: 'Plant Structure', explain: 'A tough seed coat protects the baby plant until it can sprout.' },
                { key: 'waxy_leaf', label: 'Waxy Leaf Coat', category: 'Plant Structure', explain: 'A waxy coating keeps precious water inside desert leaves.' }
            ],
            decoys: [
                { key: 'fish_gills', label: 'Fish Gills', category: 'Animal Structure', explain: 'Gills help fish breathe underwater; plants do not have gills.' },
                { key: 'eagle_talons', label: 'Eagle Talons', category: 'Animal Structure', explain: 'Talons are sharp bird claws used to catch prey.' },
                { key: 'turtle_shell', label: 'Turtle Shell', category: 'Animal Structure', explain: 'A hard shell is an animal defense structure, not a plant part.' },
                { key: 'whale_blubber', label: 'Whale Blubber', category: 'Animal Structure', explain: 'Blubber is fat that keeps ocean mammals warm.' },
                { key: 'cat_whiskers', label: 'Cat Whiskers', category: 'Animal Structure', explain: 'Whiskers are sensory hairs on animals, not plants.' }
            ]
        },
        {
            id: 'g4_rock_layers',
            grade: 4,
            standard: '4-ESS1-1',
            skillId: 'science_earth_space',
            source: 'arcade-original',
            title: 'Deep Strata Archive',
            rule: 'Mine clues that show OLDEST rock layers and slow Earth change',
            targets: [
                { key: 'bottom_layer', label: 'Bottom Rock Layer', category: 'Oldest Layer Clue', explain: 'In undisturbed rock layers, the deepest layer at the bottom is oldest.' },
                { key: 'canyon_walls', label: 'Canyon Stripes', category: 'Slow Change Clue', explain: 'Striped canyon walls reveal millions of years of stacked sediment.' },
                { key: 'sandstone_bed', label: 'Sandstone Bed', category: 'Sedimentary Layer', explain: 'Sandstone forms slowly as sand layers press together over time.' },
                { key: 'shale_fossil', label: 'Deep Shale Fossil', category: 'Oldest Layer Clue', explain: 'Fossils in lower shale layers are older than fossils above them.' },
                { key: 'limestone_band', label: 'Limestone Band', category: 'Sedimentary Layer', explain: 'Limestone bands record ancient shallow seas over long spans.' },
                { key: 'river_valley', label: 'Deep River Gorge', category: 'Slow Change Clue', explain: 'Rivers carve deep gorges slowly over thousands to millions of years.' },
                { key: 'fossil_sequence', label: 'Stacked Fossils', category: 'Oldest Layer Clue', explain: 'Stacked fossils show how habitats changed from bottom to top.' }
            ],
            decoys: [
                { key: 'top_grass', label: 'Topsoil Grass', category: 'Youngest Surface', explain: 'Living grass at the very top is the youngest surface layer.' },
                { key: 'fresh_puddle', label: 'Rain Puddle', category: 'Fast Weather Event', explain: 'A rain puddle forms in minutes, not over geologic time.' },
                { key: 'modern_footprint', label: 'Fresh Boot Print', category: 'Recent Mark', explain: 'A boot print in mud was made recently on the top surface.' },
                { key: 'fallen_branch', label: 'Fallen Branch', category: 'Recent Surface Item', explain: 'A freshly fallen branch sits on top and is not an ancient layer.' },
                { key: 'wind_gust', label: 'Brief Wind Gust', category: 'Fast Weather Event', explain: 'A quick gust of wind is brief weather, not a deep rock record.' }
            ]
        },

        // ==================== GRADE 5 (6 Missions) ====================
        {
            id: 'g5_hydrosphere',
            grade: 5,
            standard: '5-ESS2-1',
            skillId: 'science_earth_space',
            source: 'arcade-original',
            title: 'Blue Sphere Trench',
            rule: 'Mine parts of Earth’s HYDROSPHERE (all Earth’s water)',
            targets: [
                { key: 'pacific_ocean', label: 'Ocean Water', category: 'Hydrosphere', explain: 'Oceans hold about 97% of Earth’s hydrosphere.' },
                { key: 'glacier_ice', label: 'Mountain Glacier', category: 'Hydrosphere', explain: 'Frozen glaciers and ice caps are solid water in the hydrosphere.' },
                { key: 'groundwater', label: 'Groundwater', category: 'Hydrosphere', explain: 'Underground aquifers store freshwater in the hydrosphere.' },
                { key: 'river_stream', label: 'Flowing River', category: 'Hydrosphere', explain: 'Rivers and streams are freshwater parts of the hydrosphere.' },
                { key: 'fresh_lake', label: 'Freshwater Lake', category: 'Hydrosphere', explain: 'Lakes store liquid freshwater on Earth’s surface.' },
                { key: 'rain_clouds', label: 'Rain Droplets', category: 'Hydrosphere', explain: 'Liquid water droplets in rain belong to Earth’s water system.' },
                { key: 'polar_icecap', label: 'Polar Ice Cap', category: 'Hydrosphere', explain: 'Polar ice caps hold most of Earth’s frozen freshwater.' }
            ],
            decoys: [
                { key: 'granite_crust', label: 'Granite Rock', category: 'Geosphere', explain: 'Solid rocks and Earth’s crust belong to the geosphere, not hydrosphere.' },
                { key: 'oak_forest', label: 'Oak Forest', category: 'Biosphere', explain: 'Living trees and animals belong to the biosphere.' },
                { key: 'oxygen_air', label: 'Nitrogen Gas', category: 'Atmosphere', explain: 'Air gases like nitrogen and oxygen belong to the atmosphere.' },
                { key: 'volcano_lava', label: 'Volcano Magma', category: 'Geosphere', explain: 'Molten rock inside Earth is part of the geosphere.' },
                { key: 'ozone_layer', label: 'Ozone Layer', category: 'Atmosphere', explain: 'The ozone layer is a gas layer in Earth’s atmosphere.' }
            ]
        },
        {
            id: 'g5_conservation',
            grade: 5,
            standard: '5-ESS3-1',
            skillId: 'science_earth_space',
            source: 'arcade-original',
            title: 'Eco-Guard Quarry',
            rule: 'Mine actions that PROTECT Earth’s resources',
            targets: [
                { key: 'composting', label: 'Composting Scraps', category: 'Conservation', explain: 'Composting turns food scraps into rich soil and cuts landfill waste.' },
                { key: 'solar_roofs', label: 'Rooftop Solar', category: 'Conservation', explain: 'Solar panels reduce fossil fuel burning and air pollution.' },
                { key: 'drip_irrigation', label: 'Drip Irrigation', category: 'Conservation', explain: 'Drip irrigation waters plant roots directly, saving freshwater.' },
                { key: 'tree_planting', label: 'Planting Trees', category: 'Conservation', explain: 'Trees absorb carbon dioxide and protect soil from erosion.' },
                { key: 'recycling_glass', label: 'Recycling Metals', category: 'Conservation', explain: 'Recycling aluminum and steel saves mining energy and raw ore.' },
                { key: 'bike_commute', label: 'Biking to School', category: 'Conservation', explain: 'Biking instead of driving cuts fuel use and exhaust emissions.' },
                { key: 'wetland_restore', label: 'Wetland Filter', category: 'Conservation', explain: 'Restoring wetlands naturally filters pollutants out of water.' }
            ],
            decoys: [
                { key: 'oil_dump', label: 'Dumping Oil', category: 'Pollution', explain: 'Dumping oil contaminates groundwater and harms wildlife.' },
                { key: 'clear_cutting', label: 'Clear-Cutting', category: 'Habitat Loss', explain: 'Removing entire forests destroys habitats and worsens erosion.' },
                { key: 'leaking_faucet', label: 'Wasting Water', category: 'Resource Waste', explain: 'Leaving taps running wastes limited freshwater supplies.' },
                { key: 'littering_river', label: 'River Litter', category: 'Pollution', explain: 'Plastic trash in rivers harms fish and flows into oceans.' },
                { key: 'idling_engine', label: 'Idling Trucks', category: 'Air Pollution', explain: 'Idling engines burn extra fuel and release air pollution.' }
            ]
        },
        {
            id: 'g5_chemical_changes',
            grade: 5,
            standard: '5-PS1-2',
            skillId: 'science_physical',
            source: 'arcade-original',
            title: 'Alchemy Vault',
            rule: 'Mine CHEMICAL CHANGES (forming a brand-new substance)',
            targets: [
                { key: 'rusting_iron', label: 'Iron Rusting', category: 'Chemical Change', explain: 'Iron reacts with oxygen and water to form a new substance: rust.' },
                { key: 'burning_wood', label: 'Wood Burning', category: 'Chemical Change', explain: 'Burning wood creates new substances: ash, smoke, and gases.' },
                { key: 'baking_cake', label: 'Baking a Cake', category: 'Chemical Change', explain: 'Heat causes ingredients to react into a new cake substance.' },
                { key: 'vinegar_soda', label: 'Vinegar + Soda', category: 'Chemical Change', explain: 'Mixing vinegar and baking soda creates carbon dioxide gas bubbles.' },
                { key: 'rotting_apple', label: 'Rotting Apple', category: 'Chemical Change', explain: 'Decay chemically breaks fruit down into new substances.' },
                { key: 'cooking_egg', label: 'Frying an Egg', category: 'Chemical Change', explain: 'Cooking permanently changes egg proteins into a new solid.' },
                { key: 'tarnish_silver', label: 'Silver Tarnish', category: 'Chemical Change', explain: 'Silver reacts with air to form a dark chemical tarnish layer.' }
            ],
            decoys: [
                { key: 'melting_ice', label: 'Melting Ice', category: 'Physical Change', explain: 'Melting only changes state from solid to liquid; it is still water.' },
                { key: 'cutting_paper', label: 'Cutting Paper', category: 'Physical Change', explain: 'Cutting changes shape and size, but it is still paper.' },
                { key: 'folding_foil', label: 'Folding Foil', category: 'Physical Change', explain: 'Bending metal changes shape without creating a new substance.' },
                { key: 'salt_water', label: 'Dissolving Salt', category: 'Physical Change', explain: 'Salt dissolves in water and can be recovered by evaporation.' },
                { key: 'crushing_can', label: 'Crushing a Can', category: 'Physical Change', explain: 'Flattening a can changes its shape, not its material.' }
            ]
        },
        {
            id: 'g5_mixtures_solutions',
            grade: 5,
            standard: '5-PS1-1',
            skillId: 'science_physical',
            source: 'arcade-original',
            title: 'Particle Chamber',
            rule: 'Mine SOLUTIONS (one substance evenly dissolved in another)',
            targets: [
                { key: 'saltwater', label: 'Saltwater', category: 'Solution', explain: 'Salt particles dissolve evenly throughout liquid water.' },
                { key: 'sugar_tea', label: 'Sweetened Tea', category: 'Solution', explain: 'Dissolved sugar spreads evenly through every drop of tea.' },
                { key: 'lemonade', label: 'Lemonade', category: 'Solution', explain: 'Lemon juice, sugar, and water blend into a uniform solution.' },
                { key: 'soda_drink', label: 'Fizzy Soda', category: 'Solution', explain: 'Carbon dioxide gas and syrup are dissolved evenly in water.' },
                { key: 'ocean_brine', label: 'Ocean Brine', category: 'Solution', explain: 'Seawater is a natural solution of dissolved minerals and salts.' },
                { key: 'food_dye_water', label: 'Dyed Water', category: 'Solution', explain: 'Food coloring dissolves evenly throughout the water.' },
                { key: 'brass_alloy', label: 'Brass Alloy', category: 'Solution', explain: 'Brass is a solid solution of copper and zinc mixed evenly.' }
            ],
            decoys: [
                { key: 'trail_mix', label: 'Trail Mix', category: 'Heterogeneous Mixture', explain: 'Nuts and raisins stay separate and can be picked apart by hand.' },
                { key: 'sand_water', label: 'Sand in Water', category: 'Suspension / Mixture', explain: 'Sand does not dissolve; it sinks to the bottom.' },
                { key: 'oil_water', label: 'Oil & Water', category: 'Immiscible Mixture', explain: 'Oil floats in a separate layer and does not dissolve in water.' },
                { key: 'fruit_salad', label: 'Fruit Salad', category: 'Heterogeneous Mixture', explain: 'Fruit pieces keep their own shapes and do not dissolve.' },
                { key: 'iron_sand', label: 'Iron & Sand', category: 'Heterogeneous Mixture', explain: 'Iron bits and sand grains remain separate solids.' }
            ]
        },
        {
            id: 'g5_decomposers',
            grade: 5,
            standard: '5-LS2-1',
            skillId: 'science_life',
            source: 'arcade-original',
            title: 'Nutrient Cycle Dig',
            rule: 'Mine DECOMPOSERS that recycle dead matter into soil',
            targets: [
                { key: 'mushroom', label: 'Forest Mushroom', category: 'Decomposer', explain: 'Mushrooms are fungi that break down dead wood into nutrients.' },
                { key: 'earthworm', label: 'Earthworm', category: 'Decomposer', explain: 'Earthworms digest dead leaves and enrich soil with castings.' },
                { key: 'soil_bacteria', label: 'Soil Bacteria', category: 'Decomposer', explain: 'Microscopic bacteria break down dead organisms into minerals.' },
                { key: 'bread_mold', label: 'Mold Fungus', category: 'Decomposer', explain: 'Mold is a fungus that decomposes old plant and food matter.' },
                { key: 'pill_bug', label: 'Pill Bug', category: 'Decomposer', explain: 'Pill bugs eat decaying leaf litter and recycle soil nutrients.' },
                { key: 'dung_beetle', label: 'Dung Beetle', category: 'Decomposer', explain: 'Dung beetles recycle animal waste back into fertile soil.' },
                { key: 'millipede', label: 'Millipede', category: 'Decomposer', explain: 'Millipedes chew dead plant material into rich humus.' }
            ],
            decoys: [
                { key: 'red_fox', label: 'Red Fox', category: 'Consumer', explain: 'Foxes are consumers that eat live prey and berries, not decomposers.' },
                { key: 'oak_tree', label: 'Oak Tree', category: 'Producer', explain: 'Oak trees are producers that make food from sunlight, air, and water.' },
                { key: 'hawk', label: 'Red-Tailed Hawk', category: 'Consumer', explain: 'Hawks are carnivores at the top of a food chain.' },
                { key: 'kelp_plant', label: 'Ocean Kelp', category: 'Producer', explain: 'Kelp is a marine producer that uses sunlight to grow.' },
                { key: 'deer', label: 'Mule Deer', category: 'Consumer', explain: 'Deer are herbivore consumers that eat living plants.' }
            ]
        },
        {
            id: 'g5_producers_photosynthesis',
            grade: 5,
            standard: '5-LS1-1',
            skillId: 'science_life',
            source: 'arcade-original',
            title: 'Sunlit Canopy Layer',
            rule: 'Mine PRODUCERS that make their own food using air, water, and sunlight',
            targets: [
                { key: 'sunflower', label: 'Sunflower', category: 'Producer', explain: 'Sunflowers use sunlight, carbon dioxide, and water to make food.' },
                { key: 'green_algae', label: 'Green Algae', category: 'Producer', explain: 'Algae perform photosynthesis in ponds and oceans.' },
                { key: 'redwood_tree', label: 'Redwood Tree', category: 'Producer', explain: 'Redwood trees build massive trunks mainly from air and water.' },
                { key: 'phytoplankton', label: 'Phytoplankton', category: 'Producer', explain: 'Tiny ocean phytoplankton produce food and oxygen from sunlight.' },
                { key: 'moss_patch', label: 'Forest Moss', category: 'Producer', explain: 'Moss is a green land plant that makes its own food.' },
                { key: 'sea_grass', label: 'Seagrass', category: 'Producer', explain: 'Seagrass grows underwater and makes food via photosynthesis.' },
                { key: 'corn_stalk', label: 'Corn Plant', category: 'Producer', explain: 'Corn plants convert sunlight, air, and water into stored food.' }
            ],
            decoys: [
                { key: 'honey_bee', label: 'Honey Bee', category: 'Consumer', explain: 'Bees are consumers that gather nectar and pollen from flowers.' },
                { key: 'tree_frog', label: 'Tree Frog', category: 'Consumer', explain: 'Frogs are consumers that eat insects for energy.' },
                { key: 'shelf_fungus', label: 'Shelf Fungus', category: 'Decomposer', explain: 'Fungi cannot do photosynthesis; they decompose dead wood.' },
                { key: 'grasshopper', label: 'Grasshopper', category: 'Consumer', explain: 'Grasshoppers eat plant leaves; they do not make their own food.' },
                { key: 'salmon', label: 'King Salmon', category: 'Consumer', explain: 'Salmon are consumers that eat smaller aquatic organisms.' }
            ]
        }
    ];

    global.ArcadeDB.FOSSIL_MINER_BANK = FOSSIL_MINER_BANK;
})(typeof window !== 'undefined' ? window : globalThis);
