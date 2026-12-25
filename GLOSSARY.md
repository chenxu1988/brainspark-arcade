# BrainSpark Arcade (LAUSD Grade 3–5)

A collection of educational arcade games for Grade 3–5 students with shared player profiles, mastery progression, and cross-game review.

## Language

**Missed Item**:
A specific question, fact, or word that a player answered incorrectly during a game and that remains queued for future review until answered correctly.
_Avoid_: Missed fact, missed order, missed word (in cross-game APIs), error log entry

**Smart Review**:
A dedicated game run launched from the arcade hub that prioritizes a player's **Missed Items** ahead of regular questions and awards normal progression on completion.
_Avoid_: Practice mode, missed review, replay mode

**Practice Drill**:
An optional, uncredited post-run retry offered on a game's end screen to immediately re-practice **Missed Items** from that run without awarding duplicate stars or quests.
_Avoid_: Smart review, bonus drill

**Curriculum Standard**:
An official California Grade 3–5 academic standard (CA CCSS, CA NGSS, or CA HSS) identified by a canonical code and used to classify bank items and measure mastery.
_Avoid_: Standard tag, learning objective, skill code

**Content Source**:
An external commercial-safe open resource (Public Domain, CC0, CC BY, or permissive license) or official California framework recorded as provenance for **Curriculum Bank** items.
_Avoid_: Plugin, online feed, scraper source

**Curriculum Bank**:
A static, grade-isolated dataset of questions, words, or passages whose items are tagged with a **Curriculum Standard** and **Content Source**.
_Avoid_: Question pool, trivia list, live API feed

**Standards Catalog**:
The canonical reference list of supported Grade 3–5 **Curriculum Standards** used to validate **Curriculum Bank** items and display human-readable mastery labels.
_Avoid_: Standards dump, taxonomy file, CCSS list

**Attribution Registry**:
The canonical record of approved **Content Sources**, their commercial-safe licenses, and required attribution notices surfaced to users and checked during validation.
_Avoid_: Credits list, license file, source map

**Question Template**:
A parameterized pattern paired with **Curriculum Bank** facts or lexicon entries to generate multiple distinct, standards-aligned questions from a single concept.
_Avoid_: Prompt formula, dynamic macro, math generator

**Mastery Schedule**:
A per-player spaced-repetition progression tracking each item or **Curriculum Standard** from unseen through timed review intervals to mastered.
_Avoid_: Review queue, random shuffle, Leitner array

**Background Music**:
A looping thematic music track played during active gameplay that matches a game's mood and yields to **Voice Narration** via **Audio Ducking**.
_Avoid_: Song, soundtrack, background audio, game sound

**Sound Effect**:
A brief, immediate non-verbal audio cue triggered by player actions, game events, or round outcomes without overlapping **Voice Narration**.
_Avoid_: Sound, bleep, chime, SFX clip

**Voice Narration**:
Spoken read-aloud of questions, words, or feedback delivered to the player, separate from **Background Music** and **Sound Effects**.
_Avoid_: Game audio, voiceover, speech sound

**Audio Ducking**:
Temporary volume reduction of **Background Music** (and softened **Sound Effects**) while **Voice Narration** is speaking so students hear spoken prompts clearly.
_Avoid_: Muting, volume dip, quiet mode

**Reading Passage**:
A short, grade-isolated literary or informational text in a **Curriculum Bank**, segmented into indexed sentences and paired with comprehension questions.
_Avoid_: Story text, article, excerpt, reading card

**Text Evidence**:
A specific sentence within a **Reading Passage** that directly proves the answer to a comprehension question and is selected or highlighted by the player.
_Avoid_: Clue sentence, quote answer, proof line

**Skill Area**:
A tracked curriculum topic (such as Multiplication, Fractions, or Reading Comprehension) that groups related questions across or within games to measure student strength and weakness.
_Avoid_: Sub-skill tag, topic bucket, category key

**Skill Status**:
A student's current performance tier in a **Skill Area** (`strong`, `developing`, `weak`, or `unrated` when below the minimum sample size) computed from recent weighted accuracy.
_Avoid_: Skill grade, mastery band, weakness flag

**Performance Trend**:
The recent direction of a student's accuracy in a **Skill Area** (`improving`, `steady`, or `declining`, or unavailable when below the minimum session floor) based on recent credited sessions, including incomplete runs with answered questions.
_Avoid_: Progress arrow, score delta, learning curve

**Weakness Focus**:
An optional adaptive mode that increases the frequency of questions from a student's weaker **Skill Areas** during normal gameplay, distinct from **Smart Review** which replays specific **Missed Items**.
_Avoid_: Weak strength toggle, drill bias, remedial mode

**Fast Track**:
An adaptive recommendation state triggered when a student achieves `strong` **Skill Status** in a **Skill Area**, nudging them toward **Challenge Tier** or **Vertical Stretch** and highlighting accelerated progress in the Hub and **Parent Report**.
_Avoid_: Fast learner section, gifted mode, skip-grade mode

**Parent Report**:
The Hub summary view for parents and teachers showing a student's strengths, weaknesses, **Performance Trends**, missed items, and adaptive learning controls.
_Avoid_: Parent portal, teacher dashboard, analytics page

**Daylight Theme**:
The bright sky-and-cream visual theme applied to the Hub and shared legal/info pages via a scoped theme attribute (`data-theme="daylight"`), keeping legacy dark-canvas games isolated until they opt in.
_Avoid_: Light mode toggle, global skin, CSS override

**Arcade Farm**:
The persistent, quiz-free farm sanctuary where players spend **Farm Coins** and **Stars** earned from learning games on crops, animals, workshops, orders, and decor.
_Avoid_: Farm mode, garden, meta-game

**Stars**:
The premium learning-only currency (`⭐`) earned from valid game runs, Daily Quests, Daily Chests, and Streak Milestones, spent on Star Shop items, Sticker Board items, and permanent rare unlocks or optional instant speedups in **Arcade Farm**.
_Avoid_: Points, gems, diamonds, gold stars

**Farm Coins**:
The normal soft currency (`🪙`) earned primarily from valid learning runs and Daily Quests plus modest net profit from harvesting and orders, spent on everyday **Arcade Farm** supplies, expansions, and upgrades.
_Avoid_: Coins, gold, farm cash, money

**Fertilizer**:
A consumable **Arcade Farm** item bought with **Farm Coins** to shorten the remaining growth or crafting timer on a single plot, animal, or workshop.
_Avoid_: Run boost, speedup token, timer skip

**Soil Tier**:
A permanent per-plot fertility upgrade in **Arcade Farm** (Normal, Red, Black, or Gold) purchased with **Stars** that speeds up crop growth, increases harvest value, and unlocks exotic crops at the highest tier.
_Avoid_: Plot level, dirt grade, fertile tile

**Animal Pen**:
A dedicated **Arcade Farm** habitat (such as a Chicken Coop, Cow Barn, Bee Apiary, or Golden Duck Pond) housing livestock that produce goods when fed and nap happily without penalty when idle.
_Avoid_: Animal Pasture, barn slot, ranch cage, livestock building

**Living Habitat**:
The unframed, open interior floor or pond scene inside an unlocked livestock **Animal Pen** **Room View** where individual animals walk, run, and rest directly across the illustrated ground with depth perspective, where ground-dropped eggs are picked up directly, and where animals can be tapped for care or harvested with **Ranch Tools**.
_Avoid_: Animal stage, roaming canvas, barn simulator, pen modal, framed animal box

**Favorite Crop**:
A species-preferred raw crop or forage item in **Arcade Farm** that grants bonus **Animal Bond** and a happy reaction when fed to that animal, sitting between **Feed Mill** feed (highest) and other raw crops (lowest).
_Avoid_: Preferred food, snack, treat

**Workshop**:
A processing station in **Arcade Farm** (such as a Feed Mill, Dairy, Bakery, or Juice & Jam Press) that transforms harvested crops and animal products into feed or higher-value goods through a queued crafting timer.
_Avoid_: Factory, machine, crafting bench

**Order Board**:
The **Arcade Farm** NPC delivery board where players fulfill unlocked crop and **Workshop** product requests for bonus **Farm Coins** and primary **Farm Level** progression.
_Avoid_: Quest board, truck orders, mission board

**Farm Level**:
A player's overall progression rank in **Arcade Farm**, earned through harvesting, animal care, **Workshop** crafting, and **Order Board** deliveries to unlock new plots, crops, **Animal Pens**, **Workshops**, and decor.
_Avoid_: Sanctuary rank, farmer grade, farm tier

**Neighbor Farm**:
An offline, kid-safe NPC farm (such as Sunny Rosa's or Ranger Leo's) that a player can visit daily to complete zero-stealing help chores for bonus **Farm Coins**, **Farm Level** XP, and **Fertilizer**.
_Avoid_: Friend farm, social visit, raid

**Farm Almanac**:
An optional, non-blocking reference tab inside **Arcade Farm** that displays fun California plant and animal science facts alongside unlocked items without interrupting gameplay.
_Avoid_: Encyclopedia popup, science quiz, wiki

**Farm Yard**:
The fixed, single-screen interactive 2.5D exterior of **Arcade Farm** where players tend crop plots and click homestead landmarks—**Animal Pens**, **Workshops**, the **Storage Barn**, the **Order Board**, and scenic decor—directly in the world.
_Avoid_: Main screen, farm list, overworld map, ranch sidebar

**Room View**:
A full-stage illustrated interior scene opened by clicking a landmark in the **Farm Yard**, giving each **Animal Pen**, **Workshop**, **Storage Barn**, **Order Board**, and **Farm Shop** its own background art and tactile layout with a return path to the **Farm Yard**.
_Avoid_: Building modal, workbench drawer, popup tab

**Room Host**:
An **Arcade Farm** NPC who staffs one or more **Room Views**, reacts to player actions and learning milestones with expression portraits and contextual dialogue, and builds friendship through visits and gifts.
_Avoid_: Building NPC, room character, shopkeeper (as generic term)

**Heart Floor**:
The permanent minimum friendship tier for a **Room Host** that absence drift and mismatched gifts can never drop below once earned.
_Avoid_: Friendship lock, minimum hearts, decay cap

**Farm Mailbox**:
The non-blocking `📬` **Farm Yard** header modal where players open **Friend Letters** from **Room Hosts** and **Seasonal Holiday** postcards to claim level-safe care gifts.
_Avoid_: Inbox, mail popup, gift tray, letter drawer

**Storage Barn**:
The single **Arcade Farm** inventory landmark where bought **Seeds**, harvested crops, animal products, feed, and crafted goods are stored by category, and where harvested or crafted goods are sold for **Farm Coins**, distinct from **Animal Pens**.
_Avoid_: Inventory tab, backpack, seed pouch, animal barn, warehouse

**Seeds**:
Pre-bought plantable packets purchased in the **Farm Shop**, stored in the **Storage Barn** (plant-only, non-sellable), and consumed when planting on tilled **Farm Yard** plots via the **Hand Tools** seed picker.
_Avoid_: Seed stock, seed bag, instant seed

**Farm Shop**:
The **Arcade Farm** commerce landmark and **Room View** where players spend **Farm Coins** (and **Stars** for exotic unlocks) to purchase **Seeds** and livestock before planting crops or raising animals in unlocked **Animal Pens**.
_Avoid_: Seed store, animal store, market popup, upgrade shop

**Farm Tools**:
Permanent **Stars**-unlocked automation upgrades in **Arcade Farm** (Irrigation Sprinkler for Water All, Harvest Helper for Harvest All, and Ranch Bell for exterior one-tap collection) that reward learning-game progression after a hands-on early game.
_Avoid_: Fast harvest, auto-farm, free bulk buttons

**Hand Tools**:
The free manual plot tools in **Arcade Farm** (Hoe, Seeds, Watering Can, and Sickle) used directly on **Farm Yard** plots to clear stubble, till soil, plant, water, and harvest crops.
_Avoid_: Farm tools (for manual tools), plot buttons, cursor modes

**Ranch Tools**:
The free in-room livestock harvest tools inside **Living Habitat** **Room Views** (such as the Milk Pail in the Cow Barn, or future Shears) used to collect goods directly from ready animals whose products do not drop on the ground, distinct from **Hand Tools** and **Stars**-unlocked **Farm Tools**.
_Avoid_: Farm tools, hand tools, shop buckets, consumable tools

**Field-as-Answer**:
An arcade interaction pattern where candidate answers appear as live, interactive entities in the playfield so performing the core game mechanic directly submits an answer, without pausing for modal multiple-choice popups.
_Avoid_: In-arena quiz, live choices, action multiple-choice

**Graphics Mode**:
A player preference (`Rich` or `Performance`) that controls whether full visual effects and ambient motion play or degrade to lightweight feedback, defaulting to `Performance` when the device requests reduced motion.
_Avoid_: Quality toggle, animation flag, potato mode, low-power mode

**Visual Effects Layer**:
The shared, non-gameplay presentation system that renders celebratory bursts, floating reward callouts, reward flights to counters, element reactions, and optional ambient motion across arcade games without altering rules or scoring.
_Avoid_: Particle library, juice script, animation helper

**Zone**:
A themed multi-act speed-runner course in **Spark Dash** mapped to a curriculum subject or Mixed Track, with its own visual palette and parallax environment.
_Avoid_: World, biome, level pack, stage theme

**Focus Cruise**:
The automatic speed deceleration approaching a fork in **Spark Dash** so players can read the prompt and choose an answer tier before reaching the decision gate.
_Avoid_: Slow-mo, quiz pause, crawl mode, reading stop

**Mach-Boost**:
A high-speed burst and reward multiplier triggered by committing to the correct answer tier at a fork in **Spark Dash**.
_Avoid_: Turbo mode, nitro, speed streak, super boost

**Homing Dash**:
An instant snap-to-tier movement triggered by pressing a number shortcut (`1–4`) or clicking an answer tier during a fork in **Spark Dash**, preserving keyboard and mouse parity with manual jumping.
_Avoid_: Teleport, auto-jump, quick select, lane snap

**Clankbot**:
A mechanical track hazard deployed by **Dr. Static** between forks in **Spark Dash** that can be defeated with a spin-attack or scatters rings on collision without interrupting a question.
_Avoid_: Badnik, enemy robot, minion, spike bot

**Armory Blast Door**:
An in-world answer gate along the arena wall in **Math Tanks** that opens after clearing a combat wave so the player drives through the matching answer to fortify the Star Base, claim a wave power-up, and advance without modal popups or stray-bullet false misses.
_Avoid_: Quiz door, answer portal, bonus gate, shield pad

**Diagnostic Log**:
An anonymous, first-party record of runtime errors, device context, gameplay funnel events, and optional friend-submitted debug snapshots collected to debug and balance arcade games without storing student personal information.
_Avoid_: Player logs, telemetry, tracking data, analytics events

**Chill Mode**:
The untimed pacing mode (default for reasoning and turn-based games) that removes countdown pressure so students can focus on accuracy, multi-step thinking, and reading explanations.
_Avoid_: Relaxed mode, practice timer, no-timer mode, casual mode

**Timed Mode**:
An optional, clock-driven pacing mode that adds a countdown timer in exchange for bonus points, leaving core mastery and star eligibility accessible in **Chill Mode**.
_Avoid_: Speed mode, rush mode, timed-mode-toggle, challenge clock

**Challenge Tier**:
An opt-in horizontal depth setting (`Standard` or `Challenge`) within any grade level that presents deeper reasoning tasks (DOK 3–4 and LAUSD GATE Depth & Complexity lenses) without requiring students to leave their grade band.
_Avoid_: Gifted mode, hard mode, bonus difficulty, expert toggle

**Vertical Stretch**:
Advancing a student to content from a higher supported grade level in a game's **Curriculum Bank** (scaling across K–12 as grade bands ship), orthogonal to **Challenge Tier**.
_Avoid_: Skip-grade mode, Grade 6 mode, grade jump

**Farm Energy**:
The daily stamina pool in **Arcade Farm** spent on active field, ranch, and workshop chores, restored to full at local midnight, recharged by valid learning game runs, and topped up via edible goods in the **Lunchbox**.
_Avoid_: Stamina bar, farm mana, AP, action points

**Fullness Limit**:
The per-day intake cap (`3 Meals` and `2 Drinks` per local day) governing how many edible items a player can consume in **Arcade Farm** to restore **Farm Energy**, encouraging healthy moderation and preventing infinite snack loops.
_Avoid_: Hunger meter, stomach gauge, caffeine cap, food cooldown

**Lunchbox**:
The compact HUD popover opened from the **Farm Energy** pill in **Arcade Farm** where players view their daily **Fullness Limit** and eat eligible raw or crafted food and drinks directly from the **Storage Barn**.
_Avoid_: Snack bag, kitchen menu, picnic modal, energy shop

**Plot Event**:
An active-session field hazard (**Garden Bugs**, **Curious Crows**, or **Wild Weeds**) on a planted **Farm Yard** plot that clears on tap for **Farm Level** XP using **Farm Energy** and withers non-Exotic crops if ignored past its active-play countdown.
_Avoid_: Crop pest, farm bug, random disaster, weed alert

**Ring**:
A collectible golden track pickup in **Spark Dash** (also awarded in bursts by **Mach-Boost**) that adds **Score**, shields Bolt from **Clankbot** hits, and counts toward **Golden Aura** and the end-of-run **Ring Bonus**.
_Avoid_: Coin, spark ring, halo, token

**Ring Scatter**:
The non-collectible visual spill of held **Rings** triggered when Bolt takes grounded, non-spinning contact from a **Clankbot**, providing brief invulnerability without causing instant defeat.
_Avoid_: Ring drop, ring loss burst, death spill

**Ring Bonus**:
An end-of-run **Score** award added on completed **Zone** runs and victories based on the **Rings** Bolt still holds at the finish.
_Avoid_: Ring payout, coin bonus, finish bonus

**Golden Aura**:
A cosmetic glow state activated in **Spark Dash** while Bolt holds enough **Rings**, signaling high ring protection without altering **Stars** or **Farm Coins**.
_Avoid_: Super mode, gold shield, hyper glow

**Animal Bond**:
A per-animal friendship level (`0–5` hearts) built through daily feeding, watering, and petting inside livestock **Animal Pens**, with zero decay and zero sickness on missed days.
_Avoid_: Pet level, happiness meter, NPC friendship (reserved for **Room Hosts**)

**Product Quality**:
The value tier (`Normal`, `Silver`, or `Gold`) of a collected livestock good in **Arcade Farm**, determined by the producing animal's **Animal Bond** and stored as distinct items in the **Storage Barn**.
_Avoid_: Item rarity, star grade, crop tier

**Ranch Chore Shift**:
A daily hireable **Arcade Farm** service offered directly through **Ranger Leo**'s **Room Host** presence (`25` **Farm Coins**/day, waived by **Ranch Bell**) that automatically feeds, waters, and pets all unlocked livestock pens at `0` **Farm Energy** using available feed in the **Storage Barn**.
_Avoid_: Care all button, auto-feeder, farmhand subscription, detached shift banner
