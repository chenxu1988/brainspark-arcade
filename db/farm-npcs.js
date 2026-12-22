(function (global) {
    'use strict';

    const HEART_THRESHOLDS = Object.freeze([0, 40, 100, 200, 360, 620]);

    const TOKEN_FALLBACKS = Object.freeze({
        player: 'friend',
        item: 'that treat',
        room: 'this room',
        game: 'your game',
        badge: 'that badge',
        days: 'a few',
        craving: 'something tasty'
    });

    function makeAssets(id) {
        return Object.freeze({
            neutral: `npc-${id}-neutral.png`,
            happy: `npc-${id}-happy.png`,
            excited: `npc-${id}-excited.png`,
            thinking: `npc-${id}-thinking.png`
        });
    }

    const HOSTS = Object.freeze({
        rosa: Object.freeze({
            id: 'rosa',
            name: 'Sunny Rosa',
            role: 'Seed & Supply Keeper',
            rooms: Object.freeze(['farm_shop']),
            blip: Object.freeze({ freq: 520, wave: 'triangle', pitchJitter: 0.05 }),
            assets: makeAssets('rosa'),
            preferences: Object.freeze({
                favorites: Object.freeze(['sunflower', 'strawberry', 'tomato', 'golden_apple']),
                notMyThing: Object.freeze(['potato', 'egg'])
            }),
            milestones: Object.freeze({
                1: Object.freeze({ coins: 0, fertilizer: 1, hintCount: 1, flair: null }),
                2: Object.freeze({
                    coins: 40, fertilizer: 0, hintCount: 1, flair: null,
                    almanacFact: Object.freeze({
                        id: 'npc_rosa_citrus',
                        title: 'Sunny Rosa\'s Seed Secret',
                        text: 'California citrus trees bloom with fragrant white blossoms while still holding ripe oranges from the year before.'
                    })
                }),
                3: Object.freeze({ coins: 0, fertilizer: 2, hintCount: 1, flair: 'gold_ribbon' }),
                4: Object.freeze({ coins: 80, fertilizer: 2, hintCount: 4, flair: 'gold_ribbon' }),
                5: Object.freeze({ coins: 150, fertilizer: 3, hintCount: 4, flair: 'best_friend_crest' })
            }),
            letterGift: Object.freeze({ type: 'seeds', amount: 2 })
        }),

        leo: Object.freeze({
            id: 'leo',
            name: 'Ranger Leo',
            role: 'Animal Caretaker',
            rooms: Object.freeze(['pen_chicken', 'pen_cow', 'pen_bee', 'pen_golden_duck']),
            blip: Object.freeze({ freq: 340, wave: 'sine', pitchJitter: 0.04 }),
            assets: makeAssets('leo'),
            preferences: Object.freeze({
                favorites: Object.freeze(['honey', 'blueberry', 'corn', 'milk']),
                notMyThing: Object.freeze(['tomato_sauce', 'lettuce'])
            }),
            milestones: Object.freeze({
                1: Object.freeze({ coins: 0, fertilizer: 1, hintCount: 1, flair: null }),
                2: Object.freeze({
                    coins: 40, fertilizer: 0, hintCount: 1, flair: null,
                    almanacFact: Object.freeze({
                        id: 'npc_leo_pollinators',
                        title: 'Ranger Leo\'s Meadow Note',
                        text: 'A single honeybee colony can visit millions of California almond and berry blossoms in one sunny spring day.'
                    })
                }),
                3: Object.freeze({ coins: 0, fertilizer: 2, hintCount: 1, flair: 'gold_ribbon' }),
                4: Object.freeze({ coins: 80, fertilizer: 2, hintCount: 4, flair: 'gold_ribbon' }),
                5: Object.freeze({ coins: 150, fertilizer: 3, hintCount: 4, flair: 'best_friend_crest' })
            }),
            letterGift: Object.freeze({ type: 'seeds', amount: 2 })
        }),

        gus: Object.freeze({
            id: 'gus',
            name: 'Miller Gus',
            role: 'Mill & Creamery Tinkerer',
            rooms: Object.freeze(['ws_feed_mill', 'ws_dairy']),
            blip: Object.freeze({ freq: 270, wave: 'triangle', pitchJitter: 0.03 }),
            assets: makeAssets('gus'),
            preferences: Object.freeze({
                favorites: Object.freeze(['cheese', 'butter', 'wheat', 'potato']),
                notMyThing: Object.freeze(['honey_lemonade', 'watermelon'])
            }),
            milestones: Object.freeze({
                1: Object.freeze({ coins: 0, fertilizer: 1, hintCount: 1, flair: null }),
                2: Object.freeze({
                    coins: 40, fertilizer: 0, hintCount: 1, flair: null,
                    almanacFact: Object.freeze({
                        id: 'npc_gus_gears',
                        title: 'Miller Gus\'s Gear Fact',
                        text: 'Old California grain mills used wooden waterwheels and stone rollers to grind golden wheat into fine baking flour.'
                    })
                }),
                3: Object.freeze({ coins: 0, fertilizer: 2, hintCount: 1, flair: 'gold_ribbon' }),
                4: Object.freeze({ coins: 80, fertilizer: 2, hintCount: 4, flair: 'gold_ribbon' }),
                5: Object.freeze({ coins: 150, fertilizer: 3, hintCount: 4, flair: 'best_friend_crest' })
            }),
            letterGift: Object.freeze({ type: 'fertilizer', amount: 1 })
        }),

        mei: Object.freeze({
            id: 'mei',
            name: 'Chef Mei',
            role: 'Bakery & Press Artisan',
            rooms: Object.freeze(['ws_bakery', 'ws_juice_press']),
            blip: Object.freeze({ freq: 580, wave: 'sine', pitchJitter: 0.05 }),
            assets: makeAssets('mei'),
            preferences: Object.freeze({
                favorites: Object.freeze(['strawberry_cake', 'berry_jam', 'honey_muffin', 'carrot_juice']),
                notMyThing: Object.freeze(['wheat', 'egg'])
            }),
            milestones: Object.freeze({
                1: Object.freeze({ coins: 0, fertilizer: 1, hintCount: 1, flair: null }),
                2: Object.freeze({
                    coins: 40, fertilizer: 0, hintCount: 1, flair: null,
                    almanacFact: Object.freeze({
                        id: 'npc_mei_baking',
                        title: 'Chef Mei\'s Kitchen Tip',
                        text: 'Fruit jam thickens naturally because ripe berries and apples contain pectin, a plant fiber that turns juicy fruit into jelly.'
                    })
                }),
                3: Object.freeze({ coins: 0, fertilizer: 2, hintCount: 1, flair: 'gold_ribbon' }),
                4: Object.freeze({ coins: 80, fertilizer: 2, hintCount: 4, flair: 'gold_ribbon' }),
                5: Object.freeze({ coins: 150, fertilizer: 3, hintCount: 4, flair: 'best_friend_crest' })
            }),
            letterGift: Object.freeze({ type: 'fertilizer', amount: 1 })
        }),

        nia: Object.freeze({
            id: 'nia',
            name: 'Keeper Nia',
            role: 'Barn & Delivery Chief',
            rooms: Object.freeze(['storage_barn', 'order_board']),
            blip: Object.freeze({ freq: 440, wave: 'triangle', pitchJitter: 0.04 }),
            assets: makeAssets('nia'),
            preferences: Object.freeze({
                favorites: Object.freeze(['country_bread', 'berry_yogurt', 'pumpkin', 'watermelon']),
                notMyThing: Object.freeze(['carrot', 'milk'])
            }),
            milestones: Object.freeze({
                1: Object.freeze({ coins: 0, fertilizer: 1, hintCount: 1, flair: null }),
                2: Object.freeze({
                    coins: 40, fertilizer: 0, hintCount: 1, flair: null,
                    almanacFact: Object.freeze({
                        id: 'npc_nia_harvest',
                        title: 'Keeper Nia\'s Barn Fact',
                        text: 'Farmers store root crops like potatoes and pumpkins in cool, dry barns so families can enjoy them all winter long.'
                    })
                }),
                3: Object.freeze({ coins: 0, fertilizer: 2, hintCount: 1, flair: 'gold_ribbon' }),
                4: Object.freeze({ coins: 80, fertilizer: 2, hintCount: 4, flair: 'gold_ribbon' }),
                5: Object.freeze({ coins: 150, fertilizer: 3, hintCount: 4, flair: 'best_friend_crest' })
            }),
            letterGift: Object.freeze({ type: 'coins', amount: 15 })
        })
    });

    const roomToHostObj = {};
    Object.keys(HOSTS).forEach((hostId) => {
        HOSTS[hostId].rooms.forEach((roomId) => {
            roomToHostObj[roomId] = hostId;
        });
    });
    const ROOM_TO_HOST = Object.freeze(roomToHostObj);

    const HOLIDAYS = Object.freeze({
        new_year: Object.freeze({
            id: 'new_year',
            name: 'New Year\'s Day',
            windowDays: 3,
            datesByYear: Object.freeze({
                2026: '2026-01-01', 2027: '2027-01-01', 2028: '2028-01-01', 2029: '2029-01-01', 2030: '2030-01-01',
                2031: '2026-01-01'.replace('2026', '2031'), 2032: '2032-01-01', 2033: '2033-01-01', 2034: '2034-01-01', 2035: '2035-01-01'
            }),
            gift: Object.freeze({ coins: 30, fertilizer: 1 }),
            postcard: 'Happy New Year, {player}! All five of us are cheering for your brightest farm year yet. Enjoy this fresh start gift!'
        }),
        lunar_new_year: Object.freeze({
            id: 'lunar_new_year',
            name: 'Lunar New Year',
            windowDays: 5,
            datesByYear: Object.freeze({
                2026: '2026-02-17', 2027: '2027-02-06', 2028: '2028-01-26', 2029: '2029-02-13', 2030: '2030-02-03',
                2031: '2031-01-23', 2032: '2032-02-11', 2033: '2033-01-31', 2034: '2034-02-19', 2035: '2035-02-08'
            }),
            gift: Object.freeze({ coins: 30, fertilizer: 1, bonusSeed: 1 }),
            postcard: 'Happy Lunar New Year, {player}! Lanterns are glowing across the ranch. May your fields bring joy, luck, and sweet harvests!'
        }),
        earth_day: Object.freeze({
            id: 'earth_day',
            name: 'Earth Day',
            windowDays: 3,
            datesByYear: Object.freeze({
                2026: '2026-04-22', 2027: '2027-04-22', 2028: '2028-04-22', 2029: '2029-04-22', 2030: '2030-04-22',
                2031: '2031-04-22', 2032: '2032-04-22', 2033: '2033-04-22', 2034: '2034-04-22', 2035: '2035-04-22'
            }),
            gift: Object.freeze({ coins: 30, fertilizer: 1, bonusSeed: 1 }),
            postcard: 'Happy Earth Day, {player}! Thank you for caring for our soil, trees, and bees. Plant this bonus seed packet for our planet!'
        }),
        halloween: Object.freeze({
            id: 'halloween',
            name: 'Halloween Harvest',
            windowDays: 3,
            datesByYear: Object.freeze({
                2026: '2026-10-31', 2027: '2027-10-31', 2028: '2028-10-31', 2029: '2029-10-31', 2030: '2030-10-31',
                2031: '2031-10-31', 2032: '2032-10-31', 2033: '2033-10-31', 2034: '2034-10-31', 2035: '2035-10-31'
            }),
            gift: Object.freeze({ coins: 30, fertilizer: 1 }),
            postcard: 'Happy Halloween Harvest, {player}! Pumpkins are smiling by the barn door. Here is a cozy autumn treat from your ranch crew!'
        }),
        thanksgiving: Object.freeze({
            id: 'thanksgiving',
            name: 'Thanksgiving',
            windowDays: 3,
            datesByYear: Object.freeze({
                2026: '2026-11-26', 2027: '2027-11-25', 2028: '2028-11-23', 2029: '2029-11-22', 2030: '2030-11-28',
                2031: '2031-11-27', 2032: '2032-11-25', 2033: '2033-11-24', 2034: '2034-11-23', 2035: '2035-11-22'
            }),
            gift: Object.freeze({ coins: 30, fertilizer: 1 }),
            postcard: 'Happy Thanksgiving, {player}! We are so thankful for your hard work and kindness around the farm. Share a warm feast today!'
        }),
        christmas: Object.freeze({
            id: 'christmas',
            name: 'Winter Holidays',
            windowDays: 5,
            datesByYear: Object.freeze({
                2026: '2026-12-25', 2027: '2027-12-25', 2028: '2028-12-25', 2029: '2029-12-25', 2030: '2030-12-25',
                2031: '2031-12-25', 2032: '2032-12-25', 2033: '2033-12-25', 2034: '2034-12-25', 2035: '2035-12-25'
            }),
            gift: Object.freeze({ coins: 30, fertilizer: 1 }),
            postcard: 'Warm Winter Holidays, {player}! Twinkling lights shine over every barn roof. Open this cozy gift box from all your friends!'
        })
    });

    function line(id, expr, text, minHeart) {
        const obj = { id, expr, text };
        if (typeof minHeart === 'number') obj.minHeart = minHeart;
        return Object.freeze(obj);
    }

    const DIALOGUE = Object.freeze({
        rosa: Object.freeze({
            firstMeeting: line('rosa_first_1', 'happy', 'Welcome to my Farm Shop, {player}! I am Sunny Rosa, and I keep the freshest seeds in the valley.'),
            lockedPreview: Object.freeze([
                line('rosa_lock_1', 'neutral', 'Soon this corner will bloom with new supplies, {player}. Keep growing your farm level!')
            ]),
            timeOfDay: Object.freeze({
                morning: Object.freeze([
                    line('rosa_tod_m1', 'happy', 'Good morning, {player}! Dew is still sparkling on the seed packets.'),
                    line('rosa_tod_m2', 'neutral', 'Early sun makes every sprout stretch tall. What are we planting today?')
                ]),
                afternoon: Object.freeze([
                    line('rosa_tod_a1', 'happy', 'Sunny afternoon, {player}! The shop shelves are bursting with bright seeds.'),
                    line('rosa_tod_a2', 'neutral', 'Warm breeze outside today. A great time to stock up for the fields!')
                ]),
                evening: Object.freeze([
                    line('rosa_tod_e1', 'happy', 'Golden hour already, {player}! Let us pick a few seeds for tomorrow morning.'),
                    line('rosa_tod_e2', 'neutral', 'The sunset paints the orchard orange. Need anything before dusk?')
                ]),
                night: Object.freeze([
                    line('rosa_tod_n1', 'neutral', 'Cozy evening, {player}. Even little seeds like a quiet night under the stars.'),
                    line('rosa_tod_n2', 'happy', 'Lanterns are glowing softly in the shop. Take your time browsing!')
                ])
            }),
            absence: Object.freeze({
                short: Object.freeze([
                    line('rosa_abs_s1', 'happy', 'Welcome back, {player}! It has been {days} days. The seed jars missed your smile!'),
                    line('rosa_abs_s2', 'happy', 'Good to see you again, {player}! Everything stayed neat and ready for you.')
                ]),
                long: Object.freeze([
                    line('rosa_abs_l1', 'excited', '{player}, you are back! After {days} days, the whole garden feels brighter already!'),
                    line('rosa_abs_l2', 'happy', 'We kept the porch lantern lit for you, {player}. Ready to plant something fun?')
                ])
            }),
            roomState: Object.freeze({
                ready: Object.freeze([
                    line('rosa_st_r1', 'happy', 'Fresh packets are lined up and ready whenever you want to grow more crops!'),
                    line('rosa_st_r2', 'neutral', 'Need more livestock or seeds? I have plenty stocked on the counter.')
                ]),
                needsSupply: Object.freeze([
                    line('rosa_st_n1', 'thinking', 'Your seed pouch looks light, {player}. Grab a few wheat or carrot packets!'),
                    line('rosa_st_n2', 'neutral', 'Running low on seeds? Remember I always help keep your fields going.')
                ]),
                idle: Object.freeze([
                    line('rosa_st_i1', 'neutral', 'Every giant harvest starts with one tiny seed in good soil.')
                ])
            }),
            actions: Object.freeze({
                buy: Object.freeze([
                    line('rosa_act_buy1', 'happy', 'Great pick, {player}! Those {item} will thrive in your sunny plots.'),
                    line('rosa_act_buy2', 'excited', 'Packed and ready! Enjoy your new {item}!')
                ]),
                unlock: Object.freeze([
                    line('rosa_act_unl1', 'excited', 'You unlocked {item}! Your ranch is blossoming fast!')
                ]),
                sell: Object.freeze([
                    line('rosa_act_sell1', 'happy', 'Nice trade, {player}! Fresh coins for fresh plans.')
                ]),
                craft: Object.freeze([
                    line('rosa_act_crf1', 'happy', 'Wonderful work crafting {item}!')
                ]),
                feed: Object.freeze([
                    line('rosa_act_feed1', 'happy', 'Happy animals make a happy ranch!')
                ]),
                collect: Object.freeze([
                    line('rosa_act_col1', 'happy', 'Look at that fresh {item}! Well done!')
                ]),
                fulfill_order: Object.freeze([
                    line('rosa_act_ord1', 'excited', 'Another happy customer in the valley!')
                ]),
                fertilize: Object.freeze([
                    line('rosa_act_fert1', 'happy', 'A sprinkle of fertilizer gives those roots a sunny boost!')
                ]),
                error_hint: Object.freeze([
                    line('rosa_act_err1', 'thinking', 'Not quite enough coins or room for that yet, {player}. Try a quick learning game or harvest!')
                ])
            }),
            learning: Object.freeze({
                daily_chest: Object.freeze([
                    line('rosa_lrn_dc1', 'excited', 'You opened the Daily Chest, {player}! That takes real dedication!'),
                    line('rosa_lrn_dc2', 'happy', 'Daily Chest unlocked! Your hard work shines like California sunshine!')
                ]),
                streak_milestone: Object.freeze([
                    line('rosa_lrn_st1', 'excited', 'What an awesome learning streak, {player}! Keep those bright days blooming!'),
                    line('rosa_lrn_st2', 'happy', 'Day after day, you keep growing stronger. I am so proud of you!')
                ]),
                badge: Object.freeze([
                    line('rosa_lrn_bg1', 'excited', 'You earned {badge}, {player}! Let us celebrate with a cheer!'),
                    line('rosa_lrn_bg2', 'happy', 'A shiny new {badge}! You earned every bit of that sparkle!')
                ]),
                mastery: Object.freeze([
                    line('rosa_lrn_ms1', 'excited', 'You mastered a skill in {game}, {player}! Your brain is growing fast!'),
                    line('rosa_lrn_ms2', 'happy', 'Look at that progress in {game}! Smart habits grow big harvests!')
                ]),
                perfect_run: Object.freeze([
                    line('rosa_lrn_pr1', 'excited', 'A perfect run in {game}, {player}! Not a single slip!'),
                    line('rosa_lrn_pr2', 'happy', 'Spotless score in {game}! You are unstoppable today!')
                ])
            }),
            goodbye: Object.freeze([
                line('rosa_bye_1', 'happy', 'Happy planting, {player}!'),
                line('rosa_bye_2', 'happy', 'See you soon in the sunshine!'),
                line('rosa_bye_3', 'neutral', 'Grow something wonderful today!'),
                line('rosa_bye_4', 'happy', 'Wave anytime you pass the shop!')
            ]),
            gift: Object.freeze({
                favorite: Object.freeze([
                    line('rosa_gft_fav1', 'excited', 'Oh, {item} is my absolute favorite! Thank you so much, {player}!'),
                    line('rosa_gft_fav2', 'excited', 'You remembered I adore {item}! You made my whole day bright!')
                ]),
                liked: Object.freeze([
                    line('rosa_gft_lik1', 'happy', 'How thoughtful, {player}! This {item} smells farm-fresh!'),
                    line('rosa_gft_lik2', 'happy', 'Thank you for the {item}! I will treasure it.')
                ]),
                not_my_thing: Object.freeze([
                    line('rosa_gft_nmt1', 'thinking', 'Haha, {item} is not quite my favorite, {player}, but you are sweet to share!'),
                    line('rosa_gft_nmt2', 'thinking', 'Oh my, {item}! Maybe Miller Gus or Ranger Leo likes this more than I do.')
                ]),
                craving: Object.freeze([
                    line('rosa_gft_crv1', 'excited', 'Wait, {item}! That was my exact weekly craving! You read my mind, {player}!'),
                    line('rosa_gft_crv2', 'excited', 'My weekly craving! This {item} tastes twice as sweet coming from you!')
                ]),
                repeat_fatigue: Object.freeze([
                    line('rosa_gft_rep1', 'thinking', 'Another {item}! I still have yesterday\'s, {player}. Surprise me with something new next time!')
                ])
            }),
            heartUp: Object.freeze({
                1: line('rosa_hu_1', 'happy', 'Heart 1! We are real valley friends now, {player}. Take this fertilizer!'),
                2: line('rosa_hu_2', 'happy', 'Heart 2! Watch your Farm Mailbox, {player}, I will start sending you letters!'),
                3: line('rosa_hu_3', 'excited', 'Heart 3! You are one of my closest friends on the ranch!'),
                4: line('rosa_hu_4', 'excited', 'Heart 4! I trust you with all my favorite seed secrets now!'),
                5: line('rosa_hu_5', 'excited', 'Five full hearts! Best friends forever, {player}! Thank you for every sunny visit!')
            }),
            chat: Object.freeze([
                line('rosa_cht_0a', 'neutral', 'I sort every seed jar by color so finding your favorites is a breeze.', 0),
                line('rosa_cht_0b', 'happy', 'California poppies close their petals at dusk and open back up at sunrise.', 0),
                line('rosa_cht_1a', 'happy', 'Hint for you, {player}: I have been craving {craving} this week!', 1),
                line('rosa_cht_1b', 'happy', 'Whenever you visit my Citrus Grove, the trees seem to perk right up.', 1),
                line('rosa_cht_3a', 'happy', 'Your farm looks livelier every week, {player}. You have a true green thumb!', 3),
                line('rosa_cht_5a', 'excited', 'Best friends like us can turn any patch of soil into a blooming paradise!', 5)
            ]),
            holiday: Object.freeze({
                new_year: line('rosa_hol_ny', 'excited', 'Happy New Year, {player}! Fresh seeds for a brand-new year of growing!'),
                lunar_new_year: line('rosa_hol_lny', 'excited', 'Happy Lunar New Year, {player}! Wishing you bright blossoms and good luck!'),
                earth_day: line('rosa_hol_ed', 'happy', 'Happy Earth Day, {player}! Every seed you plant helps our planet breathe!'),
                halloween: line('rosa_hol_hal', 'happy', 'Happy Halloween Harvest, {player}! Pumpkin season is my second favorite time!'),
                thanksgiving: line('rosa_hol_thx', 'happy', 'Happy Thanksgiving, {player}! I am so grateful to have you as my neighbor!'),
                christmas: line('rosa_hol_xmas', 'excited', 'Happy Winter Holidays, {player}! Stay warm and bright this cozy season!')
            }),
            letters: Object.freeze([
                line('rosa_let_1', 'happy', 'Dear {player}, I found extra seed packets tucked behind my counter today. Plant them in your sunniest soil! Love, Sunny Rosa'),
                line('rosa_let_2', 'happy', 'Hi {player}! The morning wildflowers reminded me of your bright farm. Here is a little seed gift from my shop! Warmly, Sunny Rosa'),
                line('rosa_let_3', 'excited', 'Dear {player}, Thank you for being such a wonderful friend! I saved these top-quality seeds just for you. See you soon! Sunny Rosa')
            ])
        }),

        leo: Object.freeze({
            firstMeeting: line('leo_first_1', 'happy', 'Howdy, {player}! I am Ranger Leo. I help keep every hen, cow, bee, and duck happy here.'),
            lockedPreview: Object.freeze([
                line('leo_lock_1', 'neutral', 'This {room} will be a cozy home once you unlock it, {player}. The critters cannot wait!'),
                line('leo_lock_2', 'happy', 'Keep leveling up your farm, {player}! Soon {room} will be bustling with happy animals.')
            ]),
            timeOfDay: Object.freeze({
                morning: Object.freeze([
                    line('leo_tod_m1', 'happy', 'Morning, {player}! The animals woke up stretched and ready for breakfast.'),
                    line('leo_tod_m2', 'neutral', 'Cool morning air is the best time to check on {room}.')
                ]),
                afternoon: Object.freeze([
                    line('leo_tod_a1', 'happy', 'Howdy, {player}! Everyone in {room} is enjoying the warm afternoon shade.'),
                    line('leo_tod_a2', 'neutral', 'Peaceful afternoon out here. The critters love hearing your footsteps!')
                ]),
                evening: Object.freeze([
                    line('leo_tod_e1', 'happy', 'Evening, {player}! The animals are winding down as the sky turns amber.'),
                    line('leo_tod_e2', 'neutral', 'Nothing beats a quiet ranch sunset beside {room}.')
                ]),
                night: Object.freeze([
                    line('leo_tod_n1', 'neutral', 'Shh, cozy night in {room}, {player}. The animals nap safely till dawn.'),
                    line('leo_tod_n2', 'happy', 'Starlight looks peaceful over the meadow. Glad you stopped by!')
                ])
            }),
            absence: Object.freeze({
                short: Object.freeze([
                    line('leo_abs_s1', 'happy', 'Welcome back, {player}! All the animals stayed snug and rested these {days} days.'),
                    line('leo_abs_s2', 'happy', 'Good to see you, {player}! The critters perked right up when you walked in.')
                ]),
                long: Object.freeze([
                    line('leo_abs_l1', 'excited', 'Howdy stranger! After {days} days, the whole barn is cheering to see you, {player}!'),
                    line('leo_abs_l2', 'happy', 'No worries about being away, {player}. Our animals never mind a long nap!')
                ])
            }),
            roomState: Object.freeze({
                ready: Object.freeze([
                    line('leo_st_r1', 'excited', 'Fresh harvest waiting in {room}, {player}! Come collect your goods!'),
                    line('leo_st_r2', 'happy', 'The animals did a grand job today. Your basket is ready!')
                ]),
                needsSupply: Object.freeze([
                    line('leo_st_n1', 'thinking', 'Looks like we need fresh feed from the Feed Mill before dinner time, {player}.'),
                    line('leo_st_n2', 'neutral', 'No rush! Idle animals nap happily until you bring feed.')
                ]),
                idle: Object.freeze([
                    line('leo_st_i1', 'neutral', 'Kind care and good feed keep every critter healthy and calm.')
                ])
            }),
            actions: Object.freeze({
                feed: Object.freeze([
                    line('leo_act_feed1', 'happy', 'Yum! They love that {item}, {player}. Watch them wiggle with joy!'),
                    line('leo_act_feed2', 'excited', 'Dinner is served! Happy critters make top-notch farm goods!')
                ]),
                collect: Object.freeze([
                    line('leo_act_col1', 'excited', 'Fresh {item} collected! Careful hands, {player}!'),
                    line('leo_act_col2', 'happy', 'That {item} looks Grade-A fresh. Nice work!')
                ]),
                unlock: Object.freeze([
                    line('leo_act_unl1', 'excited', 'Welcome to your brand-new {room}, {player}! Let the fun begin!')
                ]),
                buy: Object.freeze([
                    line('leo_act_buy1', 'happy', 'A new friend for the ranch! I will help them settle right in.')
                ]),
                sell: Object.freeze([
                    line('leo_act_sell1', 'happy', 'Solid trade, {player}!')
                ]),
                craft: Object.freeze([
                    line('leo_act_crf1', 'happy', 'Fine craftsmanship on that {item}!')
                ]),
                fulfill_order: Object.freeze([
                    line('leo_act_ord1', 'excited', 'That delivery is sure to make folks smile!')
                ]),
                fertilize: Object.freeze([
                    line('leo_act_fert1', 'happy', 'Extra pep in their step! That speeds things right along!')
                ]),
                error_hint: Object.freeze([
                    line('leo_act_err1', 'thinking', 'We are short on feed or coins for that right now, {player}. Try the Feed Mill first!')
                ])
            }),
            learning: Object.freeze({
                daily_chest: Object.freeze([
                    line('leo_lrn_dc1', 'excited', 'Daily Chest earned, {player}! Even the hens are clucking for you!'),
                    line('leo_lrn_dc2', 'happy', 'You cracked open the Daily Chest! Top trailblazer work!')
                ]),
                streak_milestone: Object.freeze([
                    line('leo_lrn_st1', 'excited', 'Look at that study streak, {player}! Steady as a Sierra redwood!'),
                    line('leo_lrn_st2', 'happy', 'You show up every day with heart. That is true ranger spirit!')
                ]),
                badge: Object.freeze([
                    line('leo_lrn_bg1', 'excited', 'You won {badge}, {player}! That deserves a gold star on your hat!'),
                    line('leo_lrn_bg2', 'happy', 'Brand-new {badge}! The meadow bees are buzzing with pride!')
                ]),
                mastery: Object.freeze([
                    line('leo_lrn_ms1', 'excited', 'You mastered a skill in {game}, {player}! Sharp mind, sharp eyes!'),
                    line('leo_lrn_ms2', 'happy', 'Big leap forward in {game}! Keep exploring!')
                ]),
                perfect_run: Object.freeze([
                    line('leo_lrn_pr1', 'excited', 'A perfect run in {game}, {player}! Clean sweep on the trail!'),
                    line('leo_lrn_pr2', 'happy', 'Every single answer right in {game}! Way to go!')
                ])
            }),
            goodbye: Object.freeze([
                line('leo_bye_1', 'happy', 'Happy trails, {player}!'),
                line('leo_bye_2', 'happy', 'The critters say see you soon!'),
                line('leo_bye_3', 'neutral', 'Take care out in the yard!'),
                line('leo_bye_4', 'happy', 'Keep that ranger spirit bright!')
            ]),
            gift: Object.freeze({
                favorite: Object.freeze([
                    line('leo_gft_fav1', 'excited', 'Whoa, {item}! That is my top trail treat, {player}! Thank you!'),
                    line('leo_gft_fav2', 'excited', 'You brought me {item}! Best surprise of the whole week!')
                ]),
                liked: Object.freeze([
                    line('leo_gft_lik1', 'happy', 'Thanks a bunch for the {item}, {player}! Much appreciated!'),
                    line('leo_gft_lik2', 'happy', 'Mighty kind of you to share this {item}!')
                ]),
                not_my_thing: Object.freeze([
                    line('leo_gft_nmt1', 'thinking', 'Heh, {item} is not really my usual snack, {player}, but I appreciate the kindness!'),
                    line('leo_gft_nmt2', 'thinking', 'Ooh, {item}! I will save it safely, though I prefer sweeter meadow treats.')
                ]),
                craving: Object.freeze([
                    line('leo_gft_crv1', 'excited', 'No way! {item} is my exact weekly craving, {player}! You nailed it!'),
                    line('leo_gft_crv2', 'excited', 'My weekly craving! This {item} hits the trail spot!')
                ]),
                repeat_fatigue: Object.freeze([
                    line('leo_gft_rep1', 'thinking', 'More {item}! My pack is full of it, {player}. Try mixing it up tomorrow!')
                ])
            }),
            heartUp: Object.freeze({
                1: line('leo_hu_1', 'happy', 'Heart 1! You have got a gentle way with animals, {player}. Take this fertilizer!'),
                2: line('leo_hu_2', 'happy', 'Heart 2! Check your Farm Mailbox soon, {player}, I love writing trail postcards!'),
                3: line('leo_hu_3', 'excited', 'Heart 3! You are an honorary Junior Ranger on my book!'),
                4: line('leo_hu_4', 'excited', 'Heart 4! The whole meadow trusts you like family now!'),
                5: line('leo_hu_5', 'excited', 'Five full hearts! Best trail partner in California, {player}!')
            }),
            chat: Object.freeze([
                line('leo_cht_0a', 'neutral', 'Listen closely and you can tell when the honeybees found fresh clover.', 0),
                line('leo_cht_0b', 'happy', 'Every animal pen has its own rhythm. Never any rush here.', 0),
                line('leo_cht_1a', 'happy', 'Between us, {player}, I have been hoping for {craving} this week!', 1),
                line('leo_cht_1b', 'happy', 'Thanks for helping out at my Sierra meadow whenever you visit!', 1),
                line('leo_cht_3a', 'happy', 'The hens and cows recognize your hat before you even open the gate, {player}.', 3),
                line('leo_cht_5a', 'excited', 'With you watching over the ranch, every creature sleeps easy at night!', 5)
            ]),
            holiday: Object.freeze({
                new_year: line('leo_hol_ny', 'excited', 'Happy New Year, {player}! Here is to new trails and happy critters!'),
                lunar_new_year: line('leo_hol_lny', 'excited', 'Happy Lunar New Year, {player}! May your year be lively and bright!'),
                earth_day: line('leo_hol_ed', 'excited', 'Happy Earth Day, {player}! My favorite day to celebrate wildlife and bees!'),
                halloween: line('leo_hol_hal', 'happy', 'Happy Halloween Harvest, {player}! Even the crows look festive tonight!'),
                thanksgiving: line('leo_hol_thx', 'happy', 'Happy Thanksgiving, {player}! Grateful for a kind friend like you!'),
                christmas: line('leo_hol_xmas', 'excited', 'Happy Winter Holidays, {player}! The barn is warm and cozy for everyone!')
            }),
            letters: Object.freeze([
                line('leo_let_1', 'happy', 'Howdy {player}! I spotted fresh wildflowers along the Sierra trail and packed some extra seeds for your fields. Ranger Leo'),
                line('leo_let_2', 'happy', 'Dear {player}, The meadow bees buzzed hello today! Here is a little seed packet to grow more blooms on your ranch. Ranger Leo'),
                line('leo_let_3', 'excited', 'Hi {player}! Thanks for taking such great care of the animals. Enjoy these bonus seeds from my meadow shed! Your pal, Ranger Leo')
            ])
        }),

        gus: Object.freeze({
            firstMeeting: line('gus_first_1', 'happy', 'Well hello, {player}! I am Miller Gus. Give my gears a spin and we will craft fine goods!'),
            lockedPreview: Object.freeze([
                line('gus_lock_1', 'neutral', 'I am oiling the gears for {room}, {player}. Unlock it soon and let us fire it up!'),
                line('gus_lock_2', 'happy', 'Wait till you hear {room} hum, {player}! Just a little more farm leveling!')
            ]),
            timeOfDay: Object.freeze({
                morning: Object.freeze([
                    line('gus_tod_m1', 'happy', 'Good morning, {player}! The millstones are tuned and humming sweet.'),
                    line('gus_tod_m2', 'neutral', 'Early shift in {room}! Nothing beats fresh morning grain and cream.')
                ]),
                afternoon: Object.freeze([
                    line('gus_tod_a1', 'happy', 'Afternoon, {player}! Every belt and paddle in {room} is running smooth.'),
                    line('gus_tod_a2', 'neutral', 'Steady hands make the finest batches. What shall we craft?')
                ]),
                evening: Object.freeze([
                    line('gus_tod_e1', 'happy', 'Cozy evening, {player}! One more batch before I polish the brass gears.'),
                    line('gus_tod_e2', 'neutral', 'Warm glow through the mill window. Always nice to see you drop in!')
                ]),
                night: Object.freeze([
                    line('gus_tod_n1', 'neutral', 'Quiet night in {room}, {player}. The wheels turn softly under the moon.'),
                    line('gus_tod_n2', 'happy', 'Late tinkering? Just keep it calm and steady, friend!')
                ])
            }),
            absence: Object.freeze({
                short: Object.freeze([
                    line('gus_abs_s1', 'happy', 'Aha, {player} is back! Kept the gears oiled these {days} days for you.'),
                    line('gus_abs_s2', 'happy', 'Good to see you again, {player}! Ready to turn crops into treasure?')
                ]),
                long: Object.freeze([
                    line('gus_abs_l1', 'excited', 'Well paint my wrench gold! {player} is back after {days} days!'),
                    line('gus_abs_l2', 'happy', 'Missed your company in the workshop, {player}. Everything is shipshape!')
                ])
            }),
            roomState: Object.freeze({
                ready: Object.freeze([
                    line('gus_st_r1', 'excited', 'Ding! Your fresh batch in {room} is ready to collect, {player}!'),
                    line('gus_st_r2', 'happy', 'Look at that craftsmanship waiting on the tray!')
                ]),
                needsSupply: Object.freeze([
                    line('gus_st_n1', 'thinking', 'Hopper is waiting for fresh crops or milk, {player}. Harvest a bit more first!'),
                    line('gus_st_n2', 'neutral', 'Drop in your ingredients whenever you are ready and I will handle the rest.')
                ]),
                idle: Object.freeze([
                    line('gus_st_i1', 'neutral', 'A good machine works best when you treat every gear with patience.')
                ])
            }),
            actions: Object.freeze({
                craft: Object.freeze([
                    line('gus_act_crf1', 'happy', 'Gears are spinning! Your {item} will be ready in a jiffy, {player}!'),
                    line('gus_act_crf2', 'excited', 'Listen to that hum! Top-notch {item} coming right up!')
                ]),
                collect: Object.freeze([
                    line('gus_act_col1', 'excited', 'Fresh {item} off the line! Smells mighty fine, {player}!'),
                    line('gus_act_col2', 'happy', 'Packed into the barn! That {item} turned out spotless!')
                ]),
                unlock: Object.freeze([
                    line('gus_act_unl1', 'excited', 'Hooray! {room} is officially open for business, {player}!')
                ]),
                buy: Object.freeze([
                    line('gus_act_buy1', 'happy', 'Smart upgrade, {player}! That will keep us humming!')
                ]),
                sell: Object.freeze([
                    line('gus_act_sell1', 'happy', 'Good coin for honest work!')
                ]),
                feed: Object.freeze([
                    line('gus_act_feed1', 'happy', 'My feed mix works like magic!')
                ]),
                fulfill_order: Object.freeze([
                    line('gus_act_ord1', 'excited', 'Another delivery out the door!')
                ]),
                fertilize: Object.freeze([
                    line('gus_act_fert1', 'happy', 'Full steam ahead! That shaved time right off the clock!')
                ]),
                error_hint: Object.freeze([
                    line('gus_act_err1', 'thinking', 'Missing an ingredient or slot for that batch, {player}. Check the recipe list!')
                ])
            }),
            learning: Object.freeze({
                daily_chest: Object.freeze([
                    line('gus_lrn_dc1', 'excited', 'Daily Chest unlocked, {player}! Your brain runs smoother than my finest clockwork!'),
                    line('gus_lrn_dc2', 'happy', 'Splendid work opening the Daily Chest today!')
                ]),
                streak_milestone: Object.freeze([
                    line('gus_lrn_st1', 'excited', 'What a mighty streak, {player}! Consistency builds great machines and great minds!'),
                    line('gus_lrn_st2', 'happy', 'Day after day, you keep turning the gears. Bravo!')
                ]),
                badge: Object.freeze([
                    line('gus_lrn_bg1', 'excited', 'A brand-new {badge}, {player}! Shiny as polished brass!'),
                    line('gus_lrn_bg2', 'happy', 'You earned {badge}! Let us give the mill bell a ring!')
                ]),
                mastery: Object.freeze([
                    line('gus_lrn_ms1', 'excited', 'Mastery in {game}, {player}! Now that is precision thinking!'),
                    line('gus_lrn_ms2', 'happy', 'You figured out {game} like a master tinkerer!')
                ]),
                perfect_run: Object.freeze([
                    line('gus_lrn_pr1', 'excited', 'A flawless run in {game}, {player}! Not one loose bolt!'),
                    line('gus_lrn_pr2', 'happy', 'One hundred percent in {game}! Tip of my cap to you!')
                ])
            }),
            goodbye: Object.freeze([
                line('gus_bye_1', 'happy', 'Keep those gears turning, {player}!'),
                line('gus_bye_2', 'happy', 'See you next batch, friend!'),
                line('gus_bye_3', 'neutral', 'Holler if you need a tinkerer!'),
                line('gus_bye_4', 'happy', 'Fine work in the shop today!')
            ]),
            gift: Object.freeze({
                favorite: Object.freeze([
                    line('gus_gft_fav1', 'excited', 'Well butter my biscuits! {item} is my favorite, {player}! Thank you!'),
                    line('gus_gft_fav2', 'excited', 'Oh ho, {item}! You know the way right to an old tinkerer\'s heart!')
                ]),
                liked: Object.freeze([
                    line('gus_gft_lik1', 'happy', 'Why thank you, {player}! This {item} is mighty tasty!'),
                    line('gus_gft_lik2', 'happy', 'Much obliged for the {item}! Right neighborly of you!')
                ]),
                not_my_thing: Object.freeze([
                    line('gus_gft_nmt1', 'thinking', 'Heh, {item} is a bit too fancy for my taste, {player}, but thank you kindly!'),
                    line('gus_gft_nmt2', 'thinking', 'Appreciate the gift, {player}, though {item} is not quite my usual fare.')
                ]),
                craving: Object.freeze([
                    line('gus_gft_crv1', 'excited', 'My weekly craving! {item}! How did you guess, {player}?!'),
                    line('gus_gft_crv2', 'excited', 'By my spectacles, {item}! That was my exact craving all week!')
                ]),
                repeat_fatigue: Object.freeze([
                    line('gus_gft_rep1', 'thinking', 'Haha, another {item}! My pantry is stacked high, {player}. Try a new treat tomorrow!')
                ])
            }),
            heartUp: Object.freeze({
                1: line('gus_hu_1', 'happy', 'Heart 1! You are a fine apprentice, {player}. Take this fertilizer for your fields!'),
                2: line('gus_hu_2', 'happy', 'Heart 2! Keep an eye on your Farm Mailbox, {player}, I will send workshop notes!'),
                3: line('gus_hu_3', 'excited', 'Heart 3! Best partner these old brass gears ever had!'),
                4: line('gus_hu_4', 'excited', 'Heart 4! You know every trick in my mill and creamery now!'),
                5: line('gus_hu_5', 'excited', 'Five full hearts! Master Tinkerer friends for life, {player}!')
            }),
            chat: Object.freeze([
                line('gus_cht_0a', 'neutral', 'Good feed makes happy animals, and happy cows make rich cream for butter.', 0),
                line('gus_cht_0b', 'happy', 'I carved this little wooden wrench myself twenty summers ago.', 0),
                line('gus_cht_1a', 'happy', 'Tell you a secret, {player}: I have been craving {craving} this week!', 1),
                line('gus_cht_1b', 'happy', 'Every time you drop by, the old creamery feels ten years younger.', 1),
                line('gus_cht_3a', 'happy', 'You plan your batches like a seasoned pro, {player}.', 3),
                line('gus_cht_5a', 'excited', 'Nothing makes me prouder than seeing our workshops hum together!', 5)
            ]),
            holiday: Object.freeze({
                new_year: line('gus_hol_ny', 'excited', 'Happy New Year, {player}! Fresh grease on the gears for a grand year!'),
                lunar_new_year: line('gus_hol_lny', 'excited', 'Happy Lunar New Year, {player}! Wishing you good fortune and warm feasts!'),
                earth_day: line('gus_hol_ed', 'happy', 'Happy Earth Day, {player}! Wind and water power keep our valley clean!'),
                halloween: line('gus_hol_hal', 'happy', 'Happy Halloween Harvest, {player}! No spooky squeaks in my gears tonight!'),
                thanksgiving: line('gus_hol_thx', 'happy', 'Happy Thanksgiving, {player}! Fresh butter is churned and ready for dinner!'),
                christmas: line('gus_hol_xmas', 'excited', 'Happy Winter Holidays, {player}! Stay snug and merry by the hearth!')
            }),
            letters: Object.freeze([
                line('gus_let_1', 'happy', 'Dear {player}, Mixed up a rich batch of plant fertilizer in the mill today and saved one just for your plots! Miller Gus'),
                line('gus_let_2', 'happy', 'Hello {player}! The creamery gears are humming nicely. Here is a spare fertilizer boost to help your crops grow fast. Miller Gus'),
                line('gus_let_3', 'excited', 'Dear {player}, You are the finest workshop friend in the valley! Enjoy this gift of fertilizer for your garden. Warmly, Miller Gus')
            ])
        }),

        mei: Object.freeze({
            firstMeeting: line('mei_first_1', 'happy', 'Welcome, {player}! I am Chef Mei. Together we will bake warm loaves and press sweet juices!'),
            lockedPreview: Object.freeze([
                line('mei_lock_1', 'neutral', 'Soon {room} will smell like warm berries and fresh bread, {player}. Keep leveling up!'),
                line('mei_lock_2', 'happy', 'I am polishing the mixing bowls for {room}, {player}. Unlock it soon!')
            ]),
            timeOfDay: Object.freeze({
                morning: Object.freeze([
                    line('mei_tod_m1', 'happy', 'Good morning, {player}! The oven is warm and ready for fresh muffins.'),
                    line('mei_tod_m2', 'neutral', 'Morning fruit tastes crispest in {room}. What are we making?')
                ]),
                afternoon: Object.freeze([
                    line('mei_tod_a1', 'happy', 'Sweet afternoon, {player}! Ready to whip up a tasty treat?'),
                    line('mei_tod_a2', 'neutral', 'The kitchen smells wonderful today. Pick any recipe you like!')
                ]),
                evening: Object.freeze([
                    line('mei_tod_e1', 'happy', 'Evening, {player}! Nothing beats a cozy slice of warm bread at dusk.'),
                    line('mei_tod_e2', 'neutral', 'Golden light in {room}. Perfect time for one last jar of jam!')
                ]),
                night: Object.freeze([
                    line('mei_tod_n1', 'neutral', 'Quiet starry kitchen, {player}. Baking slowly is so peaceful at night.'),
                    line('mei_tod_n2', 'happy', 'Welcome in, {player}. Let us keep the kitchen calm and cozy.')
                ])
            }),
            absence: Object.freeze({
                short: Object.freeze([
                    line('mei_abs_s1', 'happy', 'Welcome back, {player}! I kept the aprons clean these {days} days for you!'),
                    line('mei_abs_s2', 'happy', 'So glad you are here, {player}! The kitchen missed your bright energy.')
                ]),
                long: Object.freeze([
                    line('mei_abs_l1', 'excited', '{player}! You returned after {days} days! Let us bake something celebratory!'),
                    line('mei_abs_l2', 'happy', 'My favorite sous-chef is back! Everything is spotless and ready, {player}.')
                ])
            }),
            roomState: Object.freeze({
                ready: Object.freeze([
                    line('mei_st_r1', 'excited', 'Mmm! Fresh treats are ready on the cooling rack in {room}, {player}!'),
                    line('mei_st_r2', 'happy', 'Smells delicious! Come collect your fresh batch!')
                ]),
                needsSupply: Object.freeze([
                    line('mei_st_n1', 'thinking', 'We need a few fresh farm ingredients before we can cook that, {player}.'),
                    line('mei_st_n2', 'neutral', 'Bring ripe fruit, eggs, or butter and I will turn them into magic!')
                ]),
                idle: Object.freeze([
                    line('mei_st_i1', 'neutral', 'Fresh California fruit and a pinch of patience make every recipe shine.')
                ])
            }),
            actions: Object.freeze({
                craft: Object.freeze([
                    line('mei_act_crf1', 'happy', 'Into the kitchen! Your {item} is going to smell amazing, {player}!'),
                    line('mei_act_crf2', 'excited', 'Wonderful choice! {item} is one of my favorite recipes to make!')
                ]),
                collect: Object.freeze([
                    line('mei_act_col1', 'excited', 'Golden and delicious! Fresh {item} straight from {room}!'),
                    line('mei_act_col2', 'happy', 'Look how lovely that {item} turned out, {player}!')
                ]),
                unlock: Object.freeze([
                    line('mei_act_unl1', 'excited', 'Grand opening for {room}, {player}! Tie on your apron!')
                ]),
                buy: Object.freeze([
                    line('mei_act_buy1', 'happy', 'Ooh, shiny new kitchen space! We can cook even more now!')
                ]),
                sell: Object.freeze([
                    line('mei_act_sell1', 'happy', 'Folks love homemade treats!')
                ]),
                feed: Object.freeze([
                    line('mei_act_feed1', 'happy', 'Happy animals mean the freshest eggs and milk!')
                ]),
                fulfill_order: Object.freeze([
                    line('mei_act_ord1', 'excited', 'Someone is about to enjoy a wonderful meal!')
                ]),
                fertilize: Object.freeze([
                    line('mei_act_fert1', 'happy', 'Extra kitchen sparkle! Ready even faster!')
                ]),
                error_hint: Object.freeze([
                    line('mei_act_err1', 'thinking', 'Oops, we are short an ingredient or oven slot, {player}. Let us check the barn!')
                ])
            }),
            learning: Object.freeze({
                daily_chest: Object.freeze([
                    line('mei_lrn_dc1', 'excited', 'You opened the Daily Chest, {player}! That deserves a celebratory muffin!'),
                    line('mei_lrn_dc2', 'happy', 'Daily Chest complete! Sweetest victory of the day!')
                ]),
                streak_milestone: Object.freeze([
                    line('mei_lrn_st1', 'excited', 'What a wonderful learning streak, {player}! Like dough rising higher every day!'),
                    line('mei_lrn_st2', 'happy', 'Your steady effort is the secret ingredient to success!')
                ]),
                badge: Object.freeze([
                    line('mei_lrn_bg1', 'excited', 'You earned {badge}, {player}! Five-star chef applause for you!'),
                    line('mei_lrn_bg2', 'happy', 'Bravo on winning {badge}! I am cheering from the bakery!')
                ]),
                mastery: Object.freeze([
                    line('mei_lrn_ms1', 'excited', 'You mastered a skill in {game}, {player}! Chef\'s kiss!'),
                    line('mei_lrn_ms2', 'happy', 'Brilliant progress in {game}! You learn so fast!')
                ]),
                perfect_run: Object.freeze([
                    line('mei_lrn_pr1', 'excited', 'A perfect run in {game}, {player}! Crisp, golden, and spotless!'),
                    line('mei_lrn_pr2', 'happy', 'Zero mistakes in {game}! What a recipe for greatness!')
                ])
            }),
            goodbye: Object.freeze([
                line('mei_bye_1', 'happy', 'Stay sweet, {player}!'),
                line('mei_bye_2', 'happy', 'See you for the next bake!'),
                line('mei_bye_3', 'neutral', 'Enjoy the sunny yard!'),
                line('mei_bye_4', 'happy', 'My kitchen door is always open!')
            ]),
            gift: Object.freeze({
                favorite: Object.freeze([
                    line('mei_gft_fav1', 'excited', 'Oh! {item} is heavenly! Thank you so much, {player}!'),
                    line('mei_gft_fav2', 'excited', 'My favorite treat! This {item} is pure perfection, {player}!')
                ]),
                liked: Object.freeze([
                    line('mei_gft_lik1', 'happy', 'How lovely, {player}! This {item} is wonderfully fresh!'),
                    line('mei_gft_lik2', 'happy', 'Thank you for sharing {item}! So kind of you!')
                ]),
                not_my_thing: Object.freeze([
                    line('mei_gft_nmt1', 'thinking', 'Oh, {item}! Usually I bake with it rather than snack on it, {player}, haha!'),
                    line('mei_gft_nmt2', 'thinking', 'Sweet of you to share {item}, {player}, though I love fruity treats best!')
                ]),
                craving: Object.freeze([
                    line('mei_gft_crv1', 'excited', 'No way! {item} was my exact weekly craving, {player}! Delicious!'),
                    line('mei_gft_crv2', 'excited', 'My weekly craving! You have five-star taste, {player}!')
                ]),
                repeat_fatigue: Object.freeze([
                    line('mei_gft_rep1', 'thinking', 'More {item}! My tasting tray is full of it, {player}. Surprise my palate tomorrow!')
                ])
            }),
            heartUp: Object.freeze({
                1: line('mei_hu_1', 'happy', 'Heart 1! Cooking with you is a joy, {player}. Take this fertilizer for your crops!'),
                2: line('mei_hu_2', 'happy', 'Heart 2! Check your Farm Mailbox, {player}, I love sending kitchen postcards!'),
                3: line('mei_hu_3', 'excited', 'Heart 3! You are officially my favorite tasting partner!'),
                4: line('mei_hu_4', 'excited', 'Heart 4! I am sharing all my favorite treats with you now!'),
                5: line('mei_hu_5', 'excited', 'Five full hearts! Best kitchen friends forever, {player}!')
            }),
            chat: Object.freeze([
                line('mei_cht_0a', 'neutral', 'A tiny pinch of cinnamon makes berry jam taste like sunshine in a jar.', 0),
                line('mei_cht_0b', 'happy', 'Remember, tasty meals and drinks also refill your Farm Energy in the Lunchbox!', 0),
                line('mei_cht_1a', 'happy', 'Little hint, {player}: I have been craving {craving} all week!', 1),
                line('mei_cht_1b', 'happy', 'Your harvests give me the freshest fruit in all of California.', 1),
                line('mei_cht_3a', 'happy', 'Every recipe turns out brighter when you stop by to say hello, {player}.', 3),
                line('mei_cht_5a', 'excited', 'Together our bakery and press are the sweetest spot in the valley!', 5)
            ]),
            holiday: Object.freeze({
                new_year: line('mei_hol_ny', 'excited', 'Happy New Year, {player}! Wishing you a year full of sweet moments!'),
                lunar_new_year: line('mei_hol_lny', 'excited', 'Happy Lunar New Year, {player}! I baked golden treats for good fortune!'),
                earth_day: line('mei_hol_ed', 'happy', 'Happy Earth Day, {player}! Fresh local harvests are the best gift from nature!'),
                halloween: line('mei_hol_hal', 'happy', 'Happy Halloween Harvest, {player}! Pumpkin pies are cooling on the sill!'),
                thanksgiving: line('mei_hol_thx', 'excited', 'Happy Thanksgiving, {player}! My oven has been busy all morning for our feast!'),
                christmas: line('mei_hol_xmas', 'excited', 'Happy Winter Holidays, {player}! Warm spices and joyful wishes to you!')
            }),
            letters: Object.freeze([
                line('mei_let_1', 'happy', 'Dear {player}, I composted berry peels and kitchen scraps into rich garden fertilizer for your plots! Warmly, Chef Mei'),
                line('mei_let_2', 'happy', 'Hi {player}! Thank you for bringing such fresh harvests to the bakery. Here is a fertilizer gift for your farm! Chef Mei'),
                line('mei_let_3', 'excited', 'Dear {player}, You brighten my kitchen every time you visit! Enjoy this garden boost for your favorite crops. Chef Mei')
            ])
        }),

        nia: Object.freeze({
            firstMeeting: line('nia_first_1', 'happy', 'Welcome, {player}! I am Keeper Nia. I keep your Storage Barn neat and your Order Board moving!'),
            lockedPreview: Object.freeze([
                line('nia_lock_1', 'neutral', 'We will have this station running in no time, {player}. Keep growing!')
            ]),
            timeOfDay: Object.freeze({
                morning: Object.freeze([
                    line('nia_tod_m1', 'happy', 'Good morning, {player}! Clipboards are ready and the barn shelves are tidy.'),
                    line('nia_tod_m2', 'neutral', 'Fresh morning orders just arrived in {room}. Let us take a look!')
                ]),
                afternoon: Object.freeze([
                    line('nia_tod_a1', 'happy', 'Afternoon, {player}! Everything in {room} is stacked, labeled, and ready.'),
                    line('nia_tod_a2', 'neutral', 'Smooth sailing today! Need to check stock or ship an order?')
                ]),
                evening: Object.freeze([
                    line('nia_tod_e1', 'happy', 'Evening, {player}! Great time to wrap up one last delivery before sunset.'),
                    line('nia_tod_e2', 'neutral', 'The barn looks cozy in the golden evening light.')
                ]),
                night: Object.freeze([
                    line('nia_tod_n1', 'neutral', 'Calm night in {room}, {player}. Every crate is tucked away safely.'),
                    line('nia_tod_n2', 'happy', 'Doing a quick evening check? Everything is organized for you!')
                ])
            }),
            absence: Object.freeze({
                short: Object.freeze([
                    line('nia_abs_s1', 'happy', 'Welcome back, {player}! I kept every crate spotless these {days} days.'),
                    line('nia_abs_s2', 'happy', 'Great to see you, {player}! Your barn inventory is right where you left it.')
                ]),
                long: Object.freeze([
                    line('nia_abs_l1', 'excited', '{player} is back! After {days} days, it is wonderful to see our chief farmer again!'),
                    line('nia_abs_l2', 'happy', 'Welcome home, {player}! Everything stayed safe, dry, and neatly tallied.')
                ])
            }),
            roomState: Object.freeze({
                ready: Object.freeze([
                    line('nia_st_r1', 'excited', 'Good news, {player}! You have orders ready to ship right now!'),
                    line('nia_st_r2', 'happy', 'Your barn crates are stocked and ready for deliveries or sales!')
                ]),
                needsSupply: Object.freeze([
                    line('nia_st_n1', 'thinking', 'A few crates are empty, {player}. Harvest crops or craft goods to fill them up!'),
                    line('nia_st_n2', 'neutral', 'Check the Order Board list to see what neighbors want next.')
                ]),
                idle: Object.freeze([
                    line('nia_st_i1', 'neutral', 'A tidy barn makes every big harvest easy to find.')
                ])
            }),
            actions: Object.freeze({
                sell: Object.freeze([
                    line('nia_act_sell1', 'happy', 'Sold your {item}, {player}! Coins counted and tucked in your pouch!'),
                    line('nia_act_sell2', 'excited', 'Clean sale on that {item}! Nice earning!')
                ]),
                fulfill_order: Object.freeze([
                    line('nia_act_ord1', 'excited', 'Order shipped! Bonus coins and Farm XP coming your way, {player}!'),
                    line('nia_act_ord2', 'happy', 'Signed, sealed, and delivered! The neighbors will be thrilled!')
                ]),
                buy: Object.freeze([
                    line('nia_act_buy1', 'happy', 'Logged and stored! Smart planning, {player}!')
                ]),
                craft: Object.freeze([
                    line('nia_act_crf1', 'happy', 'I will clear a shelf for that fresh {item}!')
                ]),
                feed: Object.freeze([
                    line('nia_act_feed1', 'happy', 'Animals fed and accounted for!')
                ]),
                collect: Object.freeze([
                    line('nia_act_col1', 'happy', 'Checked that {item} straight into the barn!')
                ]),
                unlock: Object.freeze([
                    line('nia_act_unl1', 'excited', 'New milestone logged! Your ranch is growing fast!')
                ]),
                fertilize: Object.freeze([
                    line('nia_act_fert1', 'happy', 'Right on schedule! Faster than express mail!')
                ]),
                error_hint: Object.freeze([
                    line('nia_act_err1', 'thinking', 'Not quite enough items in the barn for that yet, {player}. Harvest a bit more first!')
                ])
            }),
            learning: Object.freeze({
                daily_chest: Object.freeze([
                    line('nia_lrn_dc1', 'excited', 'Daily Chest unlocked, {player}! Checked off in gold ink on my clipboard!'),
                    line('nia_lrn_dc2', 'happy', 'Awesome Daily Chest finish! That is top-notch focus!')
                ]),
                streak_milestone: Object.freeze([
                    line('nia_lrn_st1', 'excited', 'Look at that learning streak, {player}! Reliable as the morning post!'),
                    line('nia_lrn_st2', 'happy', 'Your daily habit is paying off big time!')
                ]),
                badge: Object.freeze([
                    line('nia_lrn_bg1', 'excited', 'You earned {badge}, {player}! Put that right at the top of the board!'),
                    line('nia_lrn_bg2', 'happy', 'Congrats on {badge}! Well earned!')
                ]),
                mastery: Object.freeze([
                    line('nia_lrn_ms1', 'excited', 'Mastered a skill in {game}, {player}! Clear, sharp, and organized!'),
                    line('nia_lrn_ms2', 'happy', 'Big milestone in {game}! I knew you could do it!')
                ]),
                perfect_run: Object.freeze([
                    line('nia_lrn_pr1', 'excited', 'A perfect run in {game}, {player}! Every single box checked!'),
                    line('nia_lrn_pr2', 'happy', 'Flawless score in {game}! Outstanding work!')
                ])
            }),
            goodbye: Object.freeze([
                line('nia_bye_1', 'happy', 'See you next delivery, {player}!'),
                line('nia_bye_2', 'happy', 'Barn is in good hands!'),
                line('nia_bye_3', 'neutral', 'Have a smooth day out there!'),
                line('nia_bye_4', 'happy', 'Catch you at the next check-in!')
            ]),
            gift: Object.freeze({
                favorite: Object.freeze([
                    line('nia_gft_fav1', 'excited', 'Ooh, {item}! That is my absolute favorite, {player}! Thank you!'),
                    line('nia_gft_fav2', 'excited', 'You brought {item}! Best break-time treat ever, {player}!')
                ]),
                liked: Object.freeze([
                    line('nia_gft_lik1', 'happy', 'Thank you, {player}! This {item} is top quality!'),
                    line('nia_gft_lik2', 'happy', 'How thoughtful! I will enjoy this {item} right away!')
                ]),
                not_my_thing: Object.freeze([
                    line('nia_gft_nmt1', 'thinking', 'Haha, {item} is not quite my go-to snack, {player}, but I love the gesture!'),
                    line('nia_gft_nmt2', 'thinking', 'Thanks for thinking of me, {player}! {item} is just not my favorite.')
                ]),
                craving: Object.freeze([
                    line('nia_gft_crv1', 'excited', 'Wait, {item}! That was my exact weekly craving, {player}! Bullseye!'),
                    line('nia_gft_crv2', 'excited', 'My weekly craving! Express delivery straight to my heart!')
                ]),
                repeat_fatigue: Object.freeze([
                    line('nia_gft_rep1', 'thinking', 'Another {item}! I have plenty stacked up, {player}. Try a different item next time!')
                ])
            }),
            heartUp: Object.freeze({
                1: line('nia_hu_1', 'happy', 'Heart 1! We make a great team, {player}. Take this fertilizer for your plots!'),
                2: line('nia_hu_2', 'happy', 'Heart 2! Check your Farm Mailbox, {player}, I will start sending bonus coin notes!'),
                3: line('nia_hu_3', 'excited', 'Heart 3! You are my most reliable partner on the ranch!'),
                4: line('nia_hu_4', 'excited', 'Heart 4! Every delivery runs like clockwork with you!'),
                5: line('nia_hu_5', 'excited', 'Five full hearts! Chief partners and best friends forever, {player}!')
            }),
            chat: Object.freeze([
                line('nia_cht_0a', 'neutral', 'Orders pay extra coins and XP compared to selling one crate at a time.', 0),
                line('nia_cht_0b', 'happy', 'Seeds stay safe in their own shelf so you never sell them by mistake.', 0),
                line('nia_cht_1a', 'happy', 'Psst, {player}: I have been craving {craving} this week!', 1),
                line('nia_cht_1b', 'happy', 'Your farm shipments are famous across the whole county now.', 1),
                line('nia_cht_3a', 'happy', 'Working with you makes even the busiest harvest day feel breezy, {player}.', 3),
                line('nia_cht_5a', 'excited', 'Our barn and board are the pride of the whole valley, {player}!', 5)
            ]),
            holiday: Object.freeze({
                new_year: line('nia_hol_ny', 'excited', 'Happy New Year, {player}! Fresh ledger pages for an amazing year!'),
                lunar_new_year: line('nia_hol_lny', 'excited', 'Happy Lunar New Year, {player}! Wishing you joyful celebrations and luck!'),
                earth_day: line('nia_hol_ed', 'happy', 'Happy Earth Day, {player}! Careful storage helps zero food go to waste!'),
                halloween: line('nia_hol_hal', 'happy', 'Happy Halloween Harvest, {player}! All our autumn pumpkins are stacked high!'),
                thanksgiving: line('nia_hol_thx', 'happy', 'Happy Thanksgiving, {player}! So thankful for our teamwork all year!'),
                christmas: line('nia_hol_xmas', 'excited', 'Happy Winter Holidays, {player}! Special holiday deliveries are all wrapped!')
            }),
            letters: Object.freeze([
                line('nia_let_1', 'happy', 'Dear {player}, A happy neighbor tipped extra for your fast order delivery! Here are 15 Farm Coins for your pouch. Keeper Nia'),
                line('nia_let_2', 'happy', 'Hi {player}! Balanced the barn ledger today and found a 15 Farm Coin bonus from our smooth shipments. Enjoy! Keeper Nia'),
                line('nia_let_3', 'excited', 'Dear {player}, You are the best partner a delivery chief could ask for! Take these 15 Farm Coins with my thanks. Keeper Nia')
            ])
        })
    });

    global.ArcadeDB = global.ArcadeDB || {};
    global.ArcadeDB.FARM_NPCS = Object.freeze({
        HEART_THRESHOLDS,
        TOKEN_FALLBACKS,
        HOSTS,
        ROOM_TO_HOST,
        HOLIDAYS,
        DIALOGUE
    });
})(typeof window !== 'undefined' ? window : globalThis);
