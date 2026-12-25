(function (global) {
    'use strict';

    const MIN = 60 * 1000;
    const HOUR = 60 * MIN;

    const CONSTANTS = Object.freeze({
        SCHEMA_VERSION: 2,
        STARTER_COINS: 100,
        STARTER_PLOTS: 3,
        STARTER_SEED_CROP: 'wheat',
        STARTER_SEED_QTY: 3,
        STARTER_OWNED_SEEDS_QTY: 6,
        EMERGENCY_SEED_CROP: 'wheat',
        EMERGENCY_SEED_QTY: 3,
        RETROACTIVE_COINS_PER_RUN: 10,
        RETROACTIVE_COINS_MAX: 200,
        DAILY_COIN_FULL_RUN_CAP: 8,
        DAILY_COIN_DIMINISHED_MULT: 0.5,
        DAILY_QUEST_COINS: 30,
        DAILY_CHEST_COINS: 60,
        WATER_REDUCTION_PCT: 0.10,
        FERTILIZER_COIN_COST: 15,
        FERTILIZER_REDUCTION_MS: 15 * MIN,
        ORDER_REGULAR_COIN_MULT: 1.30,
        ORDER_REGULAR_XP_MULT: 2.0,
        ORDER_SPECIAL_COIN_MULT: 1.50,
        ORDER_SPECIAL_XP_MULT: 3.0,
        ORDER_DISCARD_COOLDOWN_MS: 15 * MIN,
        NEIGHBOR_CHORE_COINS: 10,
        NEIGHBOR_CHORE_XP: 5,
        NEIGHBOR_CHORES_PER_DAY: 3,
        DECOR_SLOTS: 8,
        MAX_ANIMALS_PER_PEN: 3,
        BASE_WORKSHOP_SLOTS: 2,
        MAX_WORKSHOP_SLOTS: 5,
        RANCH_SHIFT_COST: 25
    });

    const SOIL_TIERS = Object.freeze([
        Object.freeze({
            tier: 0,
            id: 'normal',
            name: 'Normal Soil',
            starCost: 0,
            timeMult: 1.0,
            profitBonusPct: 0,
            minBonus: 0,
            allowsExotic: false,
            sprite: 'soil-normal.png'
        }),
        Object.freeze({
            tier: 1,
            id: 'red',
            name: 'Red Mineral Soil',
            starCost: 8,
            timeMult: 0.85,
            profitBonusPct: 0.20,
            minBonus: 1,
            allowsExotic: false,
            sprite: 'soil-red.png'
        }),
        Object.freeze({
            tier: 2,
            id: 'black',
            name: 'Black Compost Soil',
            starCost: 15,
            timeMult: 0.70,
            profitBonusPct: 0.40,
            minBonus: 2,
            allowsExotic: false,
            sprite: 'soil-black.png'
        }),
        Object.freeze({
            tier: 3,
            id: 'gold',
            name: 'Golden Fertile Soil',
            starCost: 25,
            timeMult: 0.55,
            profitBonusPct: 0.60,
            minBonus: 3,
            allowsExotic: true,
            sprite: 'soil-gold.png'
        })
    ]);

    const CROPS = Object.freeze([
        Object.freeze({
            id: 'wheat', name: 'Wheat', unlockLv: 1, growthMs: 5 * MIN, harvests: 1,
            seedCost: 4, baseSell: 5, baseXp: 2, starUnlock: 0, exotic: false,
            family: 'grain', sprite: 'crop-wheat.png', leafySprite: 'crop-leafy-grain.png',
            fact: 'Wheat is a cereal grass whose golden kernels are milled into flour for breads and cereals across California\'s Central Valley.'
        }),
        Object.freeze({
            id: 'carrot', name: 'Carrot', unlockLv: 1, growthMs: 10 * MIN, harvests: 1,
            seedCost: 5, baseSell: 6, baseXp: 3, starUnlock: 0, exotic: false,
            family: 'root', sprite: 'crop-carrot.png', leafySprite: 'crop-leafy-root.png',
            fact: 'Carrots are taproots that store sugars underground; California grows more than 80% of the fresh carrots in the United States.'
        }),
        Object.freeze({
            id: 'lettuce', name: 'Lettuce', unlockLv: 2, growthMs: 15 * MIN, harvests: 1,
            seedCost: 8, baseSell: 10, baseXp: 4, starUnlock: 0, exotic: false,
            family: 'root', sprite: 'crop-lettuce.png', leafySprite: 'crop-leafy-root.png',
            fact: 'The Salinas Valley is nicknamed the "Salad Bowl of the World" because cool Pacific fog helps crisp lettuce thrive.'
        }),
        Object.freeze({
            id: 'corn', name: 'Corn', unlockLv: 3, growthMs: 30 * MIN, harvests: 1,
            seedCost: 10, baseSell: 12, baseXp: 5, starUnlock: 0, exotic: false,
            family: 'grain', sprite: 'crop-corn.png', leafySprite: 'crop-leafy-grain.png',
            fact: 'Each strand of corn silk connects to a single kernel and catches wind-blown pollen so the ear can grow.'
        }),
        Object.freeze({
            id: 'potato', name: 'Potato', unlockLv: 5, growthMs: 45 * MIN, harvests: 1,
            seedCost: 12, baseSell: 15, baseXp: 7, starUnlock: 0, exotic: false,
            family: 'root', sprite: 'crop-potato.png', leafySprite: 'crop-leafy-root.png',
            fact: 'Potatoes are actually swollen underground stems called tubers, and their "eyes" are buds that can sprout new plants.'
        }),
        Object.freeze({
            id: 'tomato', name: 'Tomato', unlockLv: 6, growthMs: 45 * MIN, harvests: 3,
            seedCost: 16, baseSell: 7, baseXp: 5, starUnlock: 0, exotic: false,
            family: 'vine', sprite: 'crop-tomato.png', leafySprite: 'crop-leafy-vine.png',
            fact: 'Botanically a fruit because it grows from a flower and holds seeds, California tomatoes ripen in warm summer sunshine.'
        }),
        Object.freeze({
            id: 'strawberry', name: 'Strawberry', unlockLv: 8, growthMs: 60 * MIN, harvests: 3,
            seedCost: 21, baseSell: 9, baseXp: 6, starUnlock: 0, exotic: false,
            family: 'vine', sprite: 'crop-strawberry.png', leafySprite: 'crop-leafy-vine.png',
            fact: 'Strawberries are the only fruit with seeds on the outside—each berry carries about 200 tiny seeds called achenes.'
        }),
        Object.freeze({
            id: 'sugarcane', name: 'Sugarcane', unlockLv: 10, growthMs: 90 * MIN, harvests: 1,
            seedCost: 15, baseSell: 18, baseXp: 9, starUnlock: 0, exotic: false,
            family: 'grain', sprite: 'crop-sugarcane.png', leafySprite: 'crop-leafy-grain.png',
            fact: 'Sugarcane is a giant tropical grass that uses photosynthesis to store sweet sucrose inside its tall, jointed stalks.'
        }),
        Object.freeze({
            id: 'pumpkin', name: 'Pumpkin', unlockLv: 12, growthMs: 2 * HOUR, harvests: 1,
            seedCost: 18, baseSell: 22, baseXp: 12, starUnlock: 0, exotic: false,
            family: 'vine', sprite: 'crop-pumpkin.png', leafySprite: 'crop-leafy-vine.png',
            fact: 'Pumpkins grow on sprawling vines with wide leaves that shade the soil and help keep moisture from evaporating.'
        }),
        Object.freeze({
            id: 'blueberry', name: 'Blueberry', unlockLv: 14, growthMs: 3 * HOUR, harvests: 3,
            seedCost: 28, baseSell: 12, baseXp: 10, starUnlock: 0, exotic: false,
            family: 'orchard', sprite: 'crop-blueberry.png', leafySprite: 'crop-leafy-orchard.png',
            fact: 'Blueberries love slightly acidic soil and rely on buzz-pollinating bees that vibrate their wings to shake pollen loose.'
        }),
        Object.freeze({
            id: 'sunflower', name: 'Sunflower', unlockLv: 16, growthMs: 4 * HOUR, harvests: 1,
            seedCost: 20, baseSell: 24, baseXp: 15, starUnlock: 0, exotic: false,
            family: 'grain', sprite: 'crop-sunflower.png', leafySprite: 'crop-leafy-grain.png',
            fact: 'Young sunflowers track the sun from east to west each day—a plant movement called heliotropism—before facing east when mature.'
        }),
        Object.freeze({
            id: 'watermelon', name: 'Watermelon', unlockLv: 19, growthMs: 8 * HOUR, harvests: 1,
            seedCost: 25, baseSell: 30, baseXp: 20, starUnlock: 0, exotic: false,
            family: 'vine', sprite: 'crop-watermelon.png', leafySprite: 'crop-leafy-vine.png',
            fact: 'Watermelons are about 92% water and belong to the gourd family alongside cucumbers and pumpkins.'
        }),
        Object.freeze({
            id: 'golden_apple', name: 'Golden Apple', unlockLv: 10, growthMs: 3 * HOUR, harvests: 3,
            seedCost: 30, baseSell: 13, baseXp: 12, starUnlock: 25, exotic: true,
            family: 'orchard', sprite: 'crop-golden-apple.png', leafySprite: 'crop-leafy-orchard.png',
            fact: 'Apples float in water because about 25% of their volume is air pockets tucked between their crisp cells.'
        }),
        Object.freeze({
            id: 'rainbow_melon', name: 'Rainbow Melon', unlockLv: 15, growthMs: 6 * HOUR, harvests: 1,
            seedCost: 30, baseSell: 36, baseXp: 20, starUnlock: 40, exotic: true,
            family: 'vine', sprite: 'crop-rainbow-melon.png', leafySprite: 'crop-leafy-vine.png',
            fact: 'Heirloom melons develop different rind colors and sweet aromas from natural plant pigments like carotenoids.'
        }),
        Object.freeze({
            id: 'starfruit', name: 'Starfruit', unlockLv: 20, growthMs: 8 * HOUR, harvests: 3,
            seedCost: 42, baseSell: 18, baseXp: 18, starUnlock: 60, exotic: true,
            family: 'orchard', sprite: 'crop-starfruit.png', leafySprite: 'crop-leafy-orchard.png',
            fact: 'Starfruit (carambola) grows on frost-free subtropical trees in Southern California and slices into crisp five-pointed stars.'
        })
    ]);

    const PLOTS = Object.freeze([
        Object.freeze({ index: 0, unlockLv: 1, coinCost: 0, starCost: 0 }),
        Object.freeze({ index: 1, unlockLv: 1, coinCost: 0, starCost: 0 }),
        Object.freeze({ index: 2, unlockLv: 1, coinCost: 0, starCost: 0 }),
        Object.freeze({ index: 3, unlockLv: 2, coinCost: 150, starCost: 0 }),
        Object.freeze({ index: 4, unlockLv: 3, coinCost: 250, starCost: 0 }),
        Object.freeze({ index: 5, unlockLv: 4, coinCost: 400, starCost: 0 }),
        Object.freeze({ index: 6, unlockLv: 5, coinCost: 550, starCost: 0 }),
        Object.freeze({ index: 7, unlockLv: 7, coinCost: 750, starCost: 0 }),
        Object.freeze({ index: 8, unlockLv: 8, coinCost: 950, starCost: 0 }),
        Object.freeze({ index: 9, unlockLv: 10, coinCost: 1200, starCost: 0 }),
        Object.freeze({ index: 10, unlockLv: 11, coinCost: 1450, starCost: 0 }),
        Object.freeze({ index: 11, unlockLv: 13, coinCost: 1750, starCost: 0 }),
        Object.freeze({ index: 12, unlockLv: 14, coinCost: 0, starCost: 10 }),
        Object.freeze({ index: 13, unlockLv: 16, coinCost: 0, starCost: 15 }),
        Object.freeze({ index: 14, unlockLv: 18, coinCost: 0, starCost: 20 }),
        Object.freeze({ index: 15, unlockLv: 20, coinCost: 0, starCost: 25 }),
        Object.freeze({ index: 16, unlockLv: 22, coinCost: 0, starCost: 30 }),
        Object.freeze({ index: 17, unlockLv: 24, coinCost: 0, starCost: 40 })
    ]);

    const ANIMALS = Object.freeze([
        Object.freeze({
            id: 'chicken',
            name: 'Chicken Coop',
            animalName: 'Hen',
            unlockLv: 2,
            coinCost: 250,
            starCost: 0,
            extraAnimalCoinCost: 120,
            maxCount: 3,
            cycleMs: 20 * MIN,
            feedId: 'chicken_feed',
            productId: 'egg',
            productName: 'Egg',
            productSell: 7,
            baseXp: 5,
            idleSprite: 'pen-chicken-idle.png',
            readySprite: 'pen-chicken-ready.png',
            productSprite: 'prod-egg.png',
            fact: 'Hens are omnivores that forage for grains and seeds, and eggshells are made mostly of calcium carbonate.'
        }),
        Object.freeze({
            id: 'cow',
            name: 'Cow Barn',
            animalName: 'Dairy Cow',
            unlockLv: 5,
            coinCost: 600,
            starCost: 0,
            extraAnimalCoinCost: 300,
            maxCount: 3,
            cycleMs: 45 * MIN,
            feedId: 'cow_feed',
            productId: 'milk',
            productName: 'Milk',
            productSell: 12,
            baseXp: 8,
            idleSprite: 'pen-cow-idle.png',
            readySprite: 'pen-cow-ready.png',
            productSprite: 'prod-milk.png',
            fact: 'Dairy cows have four stomach compartments that help them digest fibrous plants like corn and wheat.'
        }),
        Object.freeze({
            id: 'bee',
            name: 'Bee Apiary',
            animalName: 'Honeybee Hive',
            unlockLv: 9,
            coinCost: 1200,
            starCost: 0,
            extraAnimalCoinCost: 600,
            maxCount: 3,
            cycleMs: 90 * MIN,
            feedId: 'bee_nectar',
            productId: 'honey',
            productName: 'Honey',
            productSell: 14,
            baseXp: 12,
            idleSprite: 'pen-bee-idle.png',
            readySprite: 'pen-bee-ready.png',
            productSprite: 'prod-honey.png',
            fact: 'Honeybees communicate flower directions with a figure-eight "waggle dance" and pollinate billions of California crops.'
        }),
        Object.freeze({
            id: 'golden_duck',
            name: 'Golden Duck Pond',
            animalName: 'Golden Duck',
            unlockLv: 12,
            coinCost: 0,
            starCost: 50,
            extraAnimalCoinCost: 900,
            maxCount: 3,
            cycleMs: 2 * HOUR,
            feedId: 'duck_feed',
            productId: 'golden_egg',
            productName: 'Golden Egg',
            productSell: 24,
            baseXp: 16,
            idleSprite: 'pen-duck-idle.png',
            readySprite: 'pen-duck-ready.png',
            productSprite: 'prod-golden-egg.png',
            fact: 'Ducks stay dry in cold ponds by spreading natural waterproof oils from a preen gland over their feathers.'
        })
    ]);

    const WORKSHOP_SLOT_STAR_COSTS = Object.freeze([5, 10, 15]);

    const WORKSHOPS = Object.freeze([
        Object.freeze({
            id: 'feed_mill',
            name: 'Feed Mill',
            unlockLv: 2,
            coinCost: 150,
            sprite: 'workshop-feed-mill.png'
        }),
        Object.freeze({
            id: 'dairy',
            name: 'Dairy',
            unlockLv: 4,
            coinCost: 500,
            sprite: 'workshop-dairy.png'
        }),
        Object.freeze({
            id: 'bakery',
            name: 'Bakery',
            unlockLv: 6,
            coinCost: 1000,
            sprite: 'workshop-bakery.png'
        }),
        Object.freeze({
            id: 'juice_press',
            name: 'Juice & Jam Press',
            unlockLv: 10,
            coinCost: 2000,
            sprite: 'workshop-juice-press.png'
        })
    ]);

    const RECIPES = Object.freeze([
        // Feed Mill (4 recipes, yield 2 feed per craft)
        Object.freeze({
            id: 'chicken_feed', workshopId: 'feed_mill', name: 'Chicken Feed', unlockLv: 2,
            craftMs: 1 * MIN, inputs: Object.freeze({ wheat: 2 }), outputId: 'chicken_feed',
            yieldQty: 2, baseSell: 5, baseXp: 3, isFeed: true, sprite: 'feed-chicken.png'
        }),
        Object.freeze({
            id: 'cow_feed', workshopId: 'feed_mill', name: 'Cow Feed', unlockLv: 5,
            craftMs: 2 * MIN, inputs: Object.freeze({ corn: 1, wheat: 1 }), outputId: 'cow_feed',
            yieldQty: 2, baseSell: 9, baseXp: 4, isFeed: true, sprite: 'feed-cow.png'
        }),
        Object.freeze({
            id: 'bee_nectar', workshopId: 'feed_mill', name: 'Bee Nectar Mix', unlockLv: 9,
            craftMs: 2 * MIN, inputs: Object.freeze({ lettuce: 1, strawberry: 1 }), outputId: 'bee_nectar',
            yieldQty: 2, baseSell: 10, baseXp: 5, isFeed: true, sprite: 'feed-bee.png'
        }),
        Object.freeze({
            id: 'duck_feed', workshopId: 'feed_mill', name: 'Golden Duck Feed', unlockLv: 12,
            craftMs: 3 * MIN, inputs: Object.freeze({ corn: 1, pumpkin: 1 }), outputId: 'duck_feed',
            yieldQty: 2, baseSell: 17, baseXp: 6, isFeed: true, sprite: 'feed-duck.png'
        }),

        // Dairy (3 recipes)
        Object.freeze({
            id: 'butter', workshopId: 'dairy', name: 'Butter', unlockLv: 5,
            craftMs: 15 * MIN, inputs: Object.freeze({ milk: 1 }), outputId: 'butter',
            yieldQty: 1, baseSell: 16, baseXp: 7, isFeed: false, sprite: 'prod-butter.png'
        }),
        Object.freeze({
            id: 'cheese', workshopId: 'dairy', name: 'Cheese', unlockLv: 5,
            craftMs: 30 * MIN, inputs: Object.freeze({ milk: 2 }), outputId: 'cheese',
            yieldQty: 1, baseSell: 31, baseXp: 10, isFeed: false, sprite: 'prod-cheese.png'
        }),
        Object.freeze({
            id: 'berry_yogurt', workshopId: 'dairy', name: 'Berry Yogurt', unlockLv: 8,
            craftMs: 45 * MIN, inputs: Object.freeze({ milk: 1, strawberry: 1 }), outputId: 'berry_yogurt',
            yieldQty: 1, baseSell: 27, baseXp: 11, isFeed: false, sprite: 'prod-berry-yogurt.png'
        }),

        // Bakery (4 recipes)
        Object.freeze({
            id: 'country_bread', workshopId: 'bakery', name: 'Country Bread', unlockLv: 6,
            craftMs: 20 * MIN, inputs: Object.freeze({ wheat: 2, egg: 1 }), outputId: 'country_bread',
            yieldQty: 1, baseSell: 22, baseXp: 9, isFeed: false, sprite: 'prod-country-bread.png'
        }),
        Object.freeze({
            id: 'honey_muffin', workshopId: 'bakery', name: 'Honey Muffin', unlockLv: 9,
            craftMs: 40 * MIN, inputs: Object.freeze({ wheat: 1, honey: 1, egg: 1 }), outputId: 'honey_muffin',
            yieldQty: 1, baseSell: 34, baseXp: 13, isFeed: false, sprite: 'prod-honey-muffin.png'
        }),
        Object.freeze({
            id: 'strawberry_cake', workshopId: 'bakery', name: 'Strawberry Cake', unlockLv: 8,
            craftMs: 60 * MIN, inputs: Object.freeze({ wheat: 1, egg: 1, butter: 1, strawberry: 1 }), outputId: 'strawberry_cake',
            yieldQty: 1, baseSell: 48, baseXp: 18, isFeed: false, sprite: 'prod-strawberry-cake.png'
        }),
        Object.freeze({
            id: 'golden_custard_pie', workshopId: 'bakery', name: 'Golden Custard Pie', unlockLv: 12,
            craftMs: 90 * MIN, inputs: Object.freeze({ pumpkin: 1, golden_egg: 1, butter: 1 }), outputId: 'golden_custard_pie',
            yieldQty: 1, baseSell: 80, baseXp: 26, isFeed: false, sprite: 'prod-golden-custard-pie.png'
        }),

        // Juice & Jam Press (6 recipes)
        Object.freeze({
            id: 'carrot_juice', workshopId: 'juice_press', name: 'Carrot Juice', unlockLv: 10,
            craftMs: 20 * MIN, inputs: Object.freeze({ carrot: 2 }), outputId: 'carrot_juice',
            yieldQty: 1, baseSell: 16, baseXp: 8, isFeed: false, sprite: 'prod-carrot-juice.png'
        }),
        Object.freeze({
            id: 'tomato_sauce', workshopId: 'juice_press', name: 'Tomato Sauce', unlockLv: 10,
            craftMs: 30 * MIN, inputs: Object.freeze({ tomato: 2 }), outputId: 'tomato_sauce',
            yieldQty: 1, baseSell: 18, baseXp: 9, isFeed: false, sprite: 'prod-tomato-sauce.png'
        }),
        Object.freeze({
            id: 'berry_jam', workshopId: 'juice_press', name: 'Berry Jam', unlockLv: 10,
            craftMs: 45 * MIN, inputs: Object.freeze({ strawberry: 1, sugarcane: 1 }), outputId: 'berry_jam',
            yieldQty: 1, baseSell: 35, baseXp: 14, isFeed: false, sprite: 'prod-berry-jam.png'
        }),
        Object.freeze({
            id: 'honey_lemonade', workshopId: 'juice_press', name: 'Honey Lemonade', unlockLv: 10,
            craftMs: 45 * MIN, inputs: Object.freeze({ sugarcane: 1, honey: 1 }), outputId: 'honey_lemonade',
            yieldQty: 1, baseSell: 41, baseXp: 15, isFeed: false, sprite: 'prod-honey-lemonade.png'
        }),
        Object.freeze({
            id: 'blueberry_smoothie', workshopId: 'juice_press', name: 'Blueberry Smoothie', unlockLv: 14,
            craftMs: 60 * MIN, inputs: Object.freeze({ blueberry: 1, milk: 1 }), outputId: 'blueberry_smoothie',
            yieldQty: 1, baseSell: 31, baseXp: 14, isFeed: false, sprite: 'prod-blueberry-smoothie.png'
        }),
        Object.freeze({
            id: 'starfruit_elixir', workshopId: 'juice_press', name: 'Starfruit Elixir', unlockLv: 20,
            craftMs: 90 * MIN, inputs: Object.freeze({ starfruit: 1, honey: 1 }), outputId: 'starfruit_elixir',
            yieldQty: 1, baseSell: 42, baseXp: 22, isFeed: false, sprite: 'prod-starfruit-elixir.png'
        })
    ]);

    const LEVEL_THRESHOLDS = Object.freeze([
        0, 75, 180, 330, 540,
        850, 1300, 1950, 2800, 3900,
        5300, 7100, 9300, 12000, 15200,
        19000, 23200, 28000, 33400, 39500,
        46400, 54100, 62600, 71900, 82000
    ]);

    function getLevelUpCoinBonus(level) {
        const lv = Number(level) || 1;
        if (lv <= 1) return 0;
        if (lv <= 5) return 50;
        if (lv <= 10) return 100;
        if (lv <= 15) return 150;
        if (lv <= 20) return 200;
        return 300;
    }

    const DECOR_ITEMS = Object.freeze([
        // 8 Coin Decor items (~15,000 Coins total)
        Object.freeze({ id: 'scarecrow', name: 'Friendly Scarecrow', unlockLv: 1, coinCost: 400, starCost: 0, tier: 'coin', sprite: 'decor-scarecrow.png', desc: 'Wards off Curious Crows across your Farm Yard when placed.' }),
        Object.freeze({ id: 'mailbox', name: 'Painted Farm Mailbox', unlockLv: 2, coinCost: 600, starCost: 0, tier: 'coin', sprite: 'decor-mailbox.png' }),
        Object.freeze({ id: 'wishing_well', name: 'Stone Wishing Well', unlockLv: 4, coinCost: 1200, starCost: 0, tier: 'coin', sprite: 'decor-wishing-well.png' }),
        Object.freeze({ id: 'sunflower_arch', name: 'Sunflower Garden Arch', unlockLv: 6, coinCost: 1600, starCost: 0, tier: 'coin', sprite: 'decor-sunflower-arch.png' }),
        Object.freeze({ id: 'picnic_bench', name: 'Orchard Picnic Bench', unlockLv: 8, coinCost: 2000, starCost: 0, tier: 'coin', sprite: 'decor-picnic-bench.png' }),
        Object.freeze({ id: 'windmill', name: 'Timber Windmill', unlockLv: 10, coinCost: 2800, starCost: 0, tier: 'coin', sprite: 'decor-windmill.png' }),
        Object.freeze({ id: 'koi_lantern', name: 'Koi Garden Lantern', unlockLv: 12, coinCost: 3000, starCost: 0, tier: 'coin', sprite: 'decor-koi-lantern.png' }),
        Object.freeze({ id: 'poppy_bed', name: 'California Poppy Bed', unlockLv: 14, coinCost: 3400, starCost: 0, tier: 'coin', sprite: 'decor-poppy-bed.png' }),

        // 5 Star Prestige Decor items (180 Stars total)
        Object.freeze({ id: 'weathervane', name: 'Golden Weathervane', unlockLv: 5, coinCost: 0, starCost: 25, tier: 'prestige', sprite: 'decor-weathervane.png' }),
        Object.freeze({ id: 'conservatory', name: 'Glass Conservatory', unlockLv: 10, coinCost: 0, starCost: 30, tier: 'prestige', sprite: 'decor-conservatory.png' }),
        Object.freeze({ id: 'treehouse', name: 'Oak Treehouse', unlockLv: 12, coinCost: 0, starCost: 35, tier: 'prestige', sprite: 'decor-treehouse.png' }),
        Object.freeze({ id: 'gazebo', name: 'Sunlit Ranch Gazebo', unlockLv: 15, coinCost: 0, starCost: 40, tier: 'prestige', sprite: 'decor-gazebo.png' }),
        Object.freeze({ id: 'golden_tractor', name: 'Golden Heritage Tractor', unlockLv: 18, coinCost: 0, starCost: 50, tier: 'prestige', sprite: 'decor-golden-tractor.png' })
    ]);

    const BACKDROP_THEMES = Object.freeze([
        Object.freeze({ id: 'valley', name: 'California Valley', desc: 'Sunlit Central Valley orchard & red barn', starCost: 0, sprite: 'bg-valley.jpg' }),
        Object.freeze({ id: 'coast', name: 'Pacific Coast Ranch', desc: 'Breezy ocean cliffs & coastal wildflowers', starCost: 40, sprite: 'bg-coast.jpg' }),
        Object.freeze({ id: 'sierra', name: 'Sierra Pine Meadow', desc: 'High-country evergreens & alpine stream', starCost: 60, sprite: 'bg-sierra.jpg' }),
        Object.freeze({ id: 'starlight', name: 'Starlight Harvest', desc: 'Warm twilight lanterns under glowing stars', starCost: 80, sprite: 'bg-starlight.jpg' })
    ]);

    const NEIGHBORS = Object.freeze([
        Object.freeze({
            id: 'rosa',
            name: 'Sunny Rosa',
            title: 'SoCal Citrus & Flower Grove',
            unlockLv: 1,
            portrait: 'npc-rosa.png',
            backdrop: 'bg-neighbor-rosa.jpg',
            greeting: 'Welcome neighbor! Help me tend my sunlit citrus and flower beds today.',
            chores: Object.freeze([
                Object.freeze({ id: 'water_citrus', label: 'Water Citrus Trees', icon: 'icon-water-can.png', doneText: 'Fresh water keeps citrus leaves glossy!' }),
                Object.freeze({ id: 'shoo_crows', label: 'Shoo Curious Crows', icon: 'icon-crow.png', doneText: 'The friendly crows fluttered off to the fence!' }),
                Object.freeze({ id: 'water_poppies', label: 'Sprinkle Poppy Beds', icon: 'fx-water-drop.png', doneText: 'California poppies are glowing bright orange!' })
            ])
        }),
        Object.freeze({
            id: 'leo',
            name: 'Ranger Leo',
            title: 'Sierra Berry & Bee Meadow',
            unlockLv: 4,
            portrait: 'npc-leo.png',
            backdrop: 'bg-neighbor-leo.jpg',
            greeting: 'Howdy friend! The meadow bees and berry bushes could use a helping hand.',
            chores: Object.freeze([
                Object.freeze({ id: 'water_berries', label: 'Water Berry Bushes', icon: 'icon-water-can.png', doneText: 'Plump berries love cool morning mist!' }),
                Object.freeze({ id: 'tend_hives', label: 'Check Honeybee Hives', icon: 'pen-bee-ready.png', doneText: 'Busy pollinators are humming happily!' }),
                Object.freeze({ id: 'shoo_meadow_crows', label: 'Wave Off Meadow Crows', icon: 'icon-crow.png', doneText: 'The berry patch is safe and peaceful!' })
            ])
        })
    ]);

    const ALMANAC_FACTS = Object.freeze([
        ...CROPS.map((c) => Object.freeze({
            id: `crop_${c.id}`,
            category: 'Crops',
            title: c.name,
            sprite: c.sprite,
            text: c.fact
        })),
        ...ANIMALS.map((a) => Object.freeze({
            id: `animal_${a.id}`,
            category: 'Animals',
            title: a.name,
            sprite: a.readySprite,
            text: a.fact
        })),
        Object.freeze({
            id: 'soil_compost',
            category: 'Soil & Water',
            title: 'Healthy Compost Soil',
            sprite: 'soil-black.png',
            text: 'Earthworms and tiny soil microbes turn fallen leaves into rich compost that holds water and feeds plant roots.'
        }),
        Object.freeze({
            id: 'water_drip',
            category: 'Soil & Water',
            title: 'Smart California Irrigation',
            sprite: 'icon-water-can.png',
            text: 'Watering near the roots in the cool morning saves water by cutting down evaporation in sunny weather.'
        }),
        Object.freeze({
            id: 'livestock_forage_byproducts',
            category: 'Animals',
            title: 'Wheat Straw & Corn Stover',
            sprite: 'crop-wheat.png',
            text: 'After harvesting wheat kernels or corn ears, California dairy farmers recycle leftover wheat straw and corn stover (stalks and leaves) as fiber-rich roughage for cows.'
        })
    ]);

    const LIVESTOCK_CONFIG = Object.freeze({
        MAX_BOND: 100,
        POINTS_PER_HEART: 20,
        SILVER_THRESHOLD: 40,
        GOLD_THRESHOLD: 80,
        PET_BOND: 4,
        WATER_BOND: 2,
        RAW_FEED_BOND: 4,
        FAVORITE_FEED_BOND: 6,
        OTHER_FEED_BOND: 3,
        MILLED_FEED_BOND: 8,
        MILLED_TIME_MULT: 0.75,
        QUALITY_MULT: Object.freeze({ normal: 1.0, silver: 1.25, gold: 1.5 }),
        HARVEST_BYPRODUCTS: Object.freeze({ wheat: 'wheat_straw', corn: 'corn_stover' }),
        LIVESTOCK_IDS: Object.freeze(['chicken', 'cow', 'golden_duck']),
        SPECIES: Object.freeze({
            chicken: Object.freeze({
                babyName: 'Chick',
                growthDays: 2,
                rawFeeds: Object.freeze(['wheat']),
                favoriteFeeds: Object.freeze(['wheat', 'corn', 'strawberry']),
                milledFeed: 'chicken_feed',
                // CC0 Openclipart stand-ins (swap for final storybook PNGs later)
                babySprite: 'animal-chick.svg',
                adultSprite: 'animal-hen.svg',
                effect: 'dust',
                collectMode: 'ground_drop',
                trapezoid: Object.freeze({ minY: 58, maxY: 84, topMinX: 30, topMaxX: 72, botMinX: 18, botMaxX: 78 }),
                bounds: Object.freeze({ minX: 18, maxX: 78, minY: 58, maxY: 84 }),
                dropSlots: Object.freeze([
                    Object.freeze({ x: 34, y: 66 }),
                    Object.freeze({ x: 54, y: 64 }),
                    Object.freeze({ x: 68, y: 74 })
                ]),
                defaultNames: Object.freeze(['Clucky', 'Pip', 'Sunny'])
            }),
            cow: Object.freeze({
                babyName: 'Calf',
                growthDays: 4,
                rawFeeds: Object.freeze(['hay', 'wheat_straw', 'corn_stover']),
                favoriteFeeds: Object.freeze(['hay', 'wheat_straw', 'corn_stover', 'carrot', 'lettuce']),
                milledFeed: 'cow_feed',
                babySprite: 'animal-calf.svg',
                adultSprite: 'animal-cow.svg',
                effect: 'dust',
                collectMode: 'tool',
                ranchTool: Object.freeze({
                    id: 'milk_pail',
                    label: 'Milk Pail',
                    icon: '🪣',
                    actionVerb: 'Milk'
                }),
                trapezoid: Object.freeze({ minY: 54, maxY: 84, topMinX: 40, topMaxX: 70, botMinX: 24, botMaxX: 78 }),
                bounds: Object.freeze({ minX: 24, maxX: 78, minY: 54, maxY: 84 }),
                defaultNames: Object.freeze(['Daisy', 'Buttercup', 'Clover'])
            }),
            golden_duck: Object.freeze({
                babyName: 'Duckling',
                growthDays: 3,
                rawFeeds: Object.freeze(['corn', 'wheat']),
                favoriteFeeds: Object.freeze(['corn', 'lettuce', 'blueberry', 'pumpkin']),
                milledFeed: 'duck_feed',
                babySprite: 'animal-duckling.svg',
                adultSprite: 'animal-duck.svg',
                effect: 'ripple',
                collectMode: 'ground_drop',
                trapezoid: Object.freeze({ minY: 48, maxY: 84, topMinX: 36, topMaxX: 72, botMinX: 22, botMaxX: 78 }),
                bounds: Object.freeze({ minX: 22, maxX: 78, minY: 48, maxY: 84 }),
                dropSlots: Object.freeze([
                    Object.freeze({ x: 24, y: 58 }),
                    Object.freeze({ x: 38, y: 50 }),
                    Object.freeze({ x: 72, y: 56 })
                ]),
                defaultNames: Object.freeze(['Goldie', 'Waddles', 'Daffy'])
            })
        })
    });

    const FORAGE_ITEMS = Object.freeze([
        Object.freeze({
            id: 'hay',
            name: 'Hay',
            kind: 'feed',
            shopCost: 3,
            unlockLv: 1,
            baseSell: 2,
            baseXp: 1,
            sprite: 'crop-wheat.png',
            fact: 'Sun-dried hay is rich in fiber and keeps dairy cows chewing happily all day.'
        }),
        Object.freeze({
            id: 'wheat_straw',
            name: 'Wheat Straw',
            kind: 'feed',
            shopCost: 0,
            unlockLv: 1,
            baseSell: 2,
            baseXp: 1,
            sprite: 'crop-wheat.png',
            fact: 'Wheat straw is the dry golden stalk left after wheat kernels are harvested — great roughage for cows.'
        }),
        Object.freeze({
            id: 'corn_stover',
            name: 'Corn Stover',
            kind: 'feed',
            shopCost: 0,
            unlockLv: 1,
            baseSell: 2,
            baseXp: 1,
            sprite: 'crop-corn.png',
            fact: 'Corn stover is the leftover stalks and leaves after corn harvest, recycled on farms as cow forage.'
        })
    ]);

    const FORAGE_MAP = Object.freeze(Object.fromEntries(FORAGE_ITEMS.map((f) => [f.id, f])));

    const ENERGY_CONFIG = Object.freeze({
        BASE_MAX: 30,
        PER_LEVEL_MAX: 2,
        HAMMOCK_BONUS: 15,
        LEARNING_RUN_RECHARGE: 15,
        DAILY_MEAL_LIMIT: 3,
        DAILY_DRINK_LIMIT: 2,
        COSTS: Object.freeze({
            till: 1,
            plant: 1,
            water: 1,
            feed: 2,
            feedAnimal: 1,
            craft: 2,
            clearEvent: 1
        })
    });

    const PLOT_EVENT_TYPES = Object.freeze([
        Object.freeze({
            id: 'bugs',
            name: 'Garden Bugs',
            actionLabel: 'Shoo Bugs',
            sprite: 'icon-garden-bug.png',
            targetsReady: false
        }),
        Object.freeze({
            id: 'weeds',
            name: 'Wild Weeds',
            actionLabel: 'Pull Weeds',
            sprite: 'icon-wild-weed.png',
            targetsReady: false
        }),
        Object.freeze({
            id: 'crow',
            name: 'Curious Crow',
            actionLabel: 'Shoo Crow',
            sprite: 'icon-crow.png',
            targetsReady: true
        })
    ]);

    const PLOT_EVENT_CONFIG = Object.freeze({
        UNLOCK_LV: 2,
        MAX_ACTIVE: 2,
        ROLL_COOLDOWN_MS: 15 * MIN,
        DURATION_MS: 3 * MIN,
        CLEAR_XP: 5,
        SPAWN_CHANCE: 0.45,
        TYPES: PLOT_EVENT_TYPES,
        TYPE_MAP: Object.freeze(Object.fromEntries(PLOT_EVENT_TYPES.map((t) => [t.id, t])))
    });

    const EDIBLE_ITEMS = Object.freeze({
        // Early-game raw farm snacks (Lv1–5 access)
        carrot: Object.freeze({ id: 'carrot', category: 'meal', energyRestore: 4, tempCapBonus: 0 }),
        tomato: Object.freeze({ id: 'tomato', category: 'meal', energyRestore: 5, tempCapBonus: 0 }),
        strawberry: Object.freeze({ id: 'strawberry', category: 'meal', energyRestore: 6, tempCapBonus: 0 }),
        blueberry: Object.freeze({ id: 'blueberry', category: 'meal', energyRestore: 8, tempCapBonus: 0 }),
        milk: Object.freeze({ id: 'milk', category: 'drink', energyRestore: 8, tempCapBonus: 0 }),

        // Crafted Meals (Dairy & Bakery)
        country_bread: Object.freeze({ id: 'country_bread', category: 'meal', energyRestore: 15, tempCapBonus: 0 }),
        berry_yogurt: Object.freeze({ id: 'berry_yogurt', category: 'meal', energyRestore: 20, tempCapBonus: 0 }),
        honey_muffin: Object.freeze({ id: 'honey_muffin', category: 'meal', energyRestore: 25, tempCapBonus: 0 }),
        strawberry_cake: Object.freeze({ id: 'strawberry_cake', category: 'meal', energyRestore: 32, tempCapBonus: 0 }),
        golden_custard_pie: Object.freeze({ id: 'golden_custard_pie', category: 'meal', energyRestore: 40, tempCapBonus: 15 }),

        // Crafted Drinks (Juice & Jam Press)
        carrot_juice: Object.freeze({ id: 'carrot_juice', category: 'drink', energyRestore: 15, tempCapBonus: 0 }),
        honey_lemonade: Object.freeze({ id: 'honey_lemonade', category: 'drink', energyRestore: 22, tempCapBonus: 0 }),
        blueberry_smoothie: Object.freeze({ id: 'blueberry_smoothie', category: 'drink', energyRestore: 30, tempCapBonus: 0 }),
        starfruit_elixir: Object.freeze({ id: 'starfruit_elixir', category: 'drink', energyRestore: 35, tempCapBonus: 15 })
    });

    const FARM_TOOLS = Object.freeze([
        Object.freeze({
            id: 'sprinkler',
            name: 'Irrigation Sprinkler',
            starCost: 40,
            icon: 'icon-water-can.png',
            toolbarAction: 'waterAll',
            desc: 'Unlocks 1-click Water All in the Yard Toolbar to water every unwatered growing plot at once (0 Energy).'
        }),
        Object.freeze({
            id: 'harvester',
            name: 'Harvest Helper',
            starCost: 60,
            icon: 'icon-coin.png',
            toolbarAction: 'harvestAll',
            desc: 'Unlocks 1-click Harvest All in the Yard Toolbar to harvest every ready crop into your Storage Barn.'
        }),
        Object.freeze({
            id: 'ranchBell',
            name: 'Ranch Bell',
            starCost: 80,
            icon: 'farm-hero.png',
            toolbarAction: 'exteriorCollect',
            desc: 'Tap any Ready bubble on Animal Pens or Workshops in the Farm Yard to collect in 1 tap, and feed animals for 0 Energy.'
        }),
        Object.freeze({
            id: 'cozyHammock',
            name: 'Cozy Hammock',
            starCost: 30,
            icon: 'decor-picnic-bench.png',
            toolbarAction: 'maxEnergy',
            desc: 'Permanently increases your daily Max Farm Energy by +15 and restores +15 Energy right away.'
        })
    ]);

    const LANDMARK_SPRITES = Object.freeze({
        storage_barn: 'building-storage-barn.png',
        order_board: 'building-order-board.png',
        farm_shop: 'building-farm-shop.png'
    });

    const ROOM_SCENES = Object.freeze({
        pen_chicken: Object.freeze({ id: 'pen_chicken', archetype: 'animal', targetId: 'chicken', title: 'Chicken Coop', bg: 'room-pen-chicken.jpg' }),
        pen_cow: Object.freeze({ id: 'pen_cow', archetype: 'animal', targetId: 'cow', title: 'Cow Barn', bg: 'room-pen-cow.jpg' }),
        pen_bee: Object.freeze({ id: 'pen_bee', archetype: 'animal', targetId: 'bee', title: 'Bee Apiary', bg: 'room-pen-bee.jpg' }),
        pen_golden_duck: Object.freeze({ id: 'pen_golden_duck', archetype: 'animal', targetId: 'golden_duck', title: 'Golden Duck Pond', bg: 'room-pen-duck.jpg' }),
        ws_feed_mill: Object.freeze({ id: 'ws_feed_mill', archetype: 'workshop', targetId: 'feed_mill', title: 'Feed Mill', bg: 'room-ws-feed-mill.jpg' }),
        ws_dairy: Object.freeze({ id: 'ws_dairy', archetype: 'workshop', targetId: 'dairy', title: 'Dairy', bg: 'room-ws-dairy.jpg' }),
        ws_bakery: Object.freeze({ id: 'ws_bakery', archetype: 'workshop', targetId: 'bakery', title: 'Bakery', bg: 'room-ws-bakery.jpg' }),
        ws_juice_press: Object.freeze({ id: 'ws_juice_press', archetype: 'workshop', targetId: 'juice_press', title: 'Juice & Jam Press', bg: 'room-ws-juice-press.jpg' }),
        storage_barn: Object.freeze({ id: 'storage_barn', archetype: 'barn', targetId: 'storage_barn', title: 'Storage Barn', bg: 'room-storage-barn.jpg' }),
        order_board: Object.freeze({ id: 'order_board', archetype: 'orders', targetId: 'order_board', title: 'Order Board', bg: 'room-order-board.jpg' }),
        farm_shop: Object.freeze({ id: 'farm_shop', archetype: 'shop', targetId: 'farm_shop', title: 'Farm Shop', bg: 'room-farm-shop.jpg' })
    });

    // Indexed lookup maps for O(1) access
    const CROP_MAP = Object.freeze(Object.fromEntries(CROPS.map((c) => [c.id, c])));
    const ANIMAL_MAP = Object.freeze(Object.fromEntries(ANIMALS.map((a) => [a.id, a])));
    const WORKSHOP_MAP = Object.freeze(Object.fromEntries(WORKSHOPS.map((w) => [w.id, w])));
    const RECIPE_MAP = Object.freeze(Object.fromEntries(RECIPES.map((r) => [r.id, r])));
    const DECOR_MAP = Object.freeze(Object.fromEntries(DECOR_ITEMS.map((d) => [d.id, d])));
    const THEME_MAP = Object.freeze(Object.fromEntries(BACKDROP_THEMES.map((t) => [t.id, t])));
    const NEIGHBOR_MAP = Object.freeze(Object.fromEntries(NEIGHBORS.map((n) => [n.id, n])));
    const FARM_TOOL_MAP = Object.freeze(Object.fromEntries(FARM_TOOLS.map((t) => [t.id, t])));

    // Unified item metadata lookup (crops, animal products, feeds, crafted goods)
    const ITEM_MAP = {};
    CROPS.forEach((c) => {
        ITEM_MAP[c.id] = Object.freeze({
            id: c.id,
            name: c.name,
            kind: 'crop',
            baseSell: c.baseSell,
            baseXp: c.baseXp,
            sprite: c.sprite,
            fact: c.fact
        });
    });
    ANIMALS.forEach((a) => {
        ITEM_MAP[a.productId] = Object.freeze({
            id: a.productId,
            name: a.productName,
            kind: 'animal',
            animalId: a.id,
            quality: 'normal',
            baseProductId: a.productId,
            baseSell: a.productSell,
            baseXp: a.baseXp,
            sprite: a.productSprite,
            fact: a.fact
        });
        if (LIVESTOCK_CONFIG.SPECIES[a.id]) {
            ['silver', 'gold'].forEach((tier) => {
                const qId = `${a.productId}_${tier}`;
                const label = tier === 'silver' ? 'Silver' : 'Gold';
                ITEM_MAP[qId] = Object.freeze({
                    id: qId,
                    name: `${label} ${a.productName}`,
                    kind: 'animal',
                    animalId: a.id,
                    quality: tier,
                    baseProductId: a.productId,
                    baseSell: Math.ceil(a.productSell * LIVESTOCK_CONFIG.QUALITY_MULT[tier]),
                    baseXp: Math.ceil(a.baseXp * (tier === 'gold' ? 1.5 : 1.25)),
                    sprite: a.productSprite,
                    fact: a.fact
                });
            });
        }
    });
    FORAGE_ITEMS.forEach((f) => {
        ITEM_MAP[f.id] = Object.freeze({
            id: f.id,
            name: f.name,
            kind: 'feed',
            baseSell: f.baseSell,
            baseXp: f.baseXp,
            sprite: f.sprite,
            fact: f.fact
        });
    });
    const QUALITY_VARIANTS = Object.freeze({
        egg: Object.freeze(['egg', 'egg_silver', 'egg_gold']),
        milk: Object.freeze(['milk', 'milk_silver', 'milk_gold']),
        golden_egg: Object.freeze(['golden_egg', 'golden_egg_silver', 'golden_egg_gold'])
    });
    RECIPES.forEach((r) => {
        ITEM_MAP[r.outputId] = Object.freeze({
            id: r.outputId,
            name: r.name,
            kind: r.isFeed ? 'feed' : 'crafted',
            workshopId: r.workshopId,
            recipeId: r.id,
            baseSell: r.baseSell,
            baseXp: r.baseXp,
            sprite: r.sprite,
            fact: ''
        });
    });
    Object.freeze(ITEM_MAP);

    global.ArcadeDB = global.ArcadeDB || {};
    global.ArcadeDB.FARM_CATALOG = Object.freeze({
        CONSTANTS,
        ENERGY_CONFIG,
        PLOT_EVENT_CONFIG,
        EDIBLE_ITEMS,
        LIVESTOCK_CONFIG,
        FORAGE_ITEMS,
        FORAGE_MAP,
        QUALITY_VARIANTS,
        SOIL_TIERS,
        CROPS,
        PLOTS,
        ANIMALS,
        WORKSHOPS,
        WORKSHOP_SLOT_STAR_COSTS,
        RECIPES,
        LEVEL_THRESHOLDS,
        getLevelUpCoinBonus,
        DECOR_ITEMS,
        BACKDROP_THEMES,
        NEIGHBORS,
        FARM_TOOLS,
        LANDMARK_SPRITES,
        ROOM_SCENES,
        ALMANAC_FACTS,
        CROP_MAP,
        ANIMAL_MAP,
        WORKSHOP_MAP,
        RECIPE_MAP,
        DECOR_MAP,
        THEME_MAP,
        NEIGHBOR_MAP,
        FARM_TOOL_MAP,
        ITEM_MAP
    });
})(typeof window !== 'undefined' ? window : globalThis);
