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
An accelerated challenge path for a student's strong **Skill Areas** that surfaces harder tiers or next-grade content from existing **Curriculum Banks** and highlights accelerated progress in the Hub and **Parent Report**.
_Avoid_: Fast learner section, gifted mode, skip-grade mode

**Parent Report**:
The Hub summary view for parents and teachers showing a student's strengths, weaknesses, **Performance Trends**, missed items, and adaptive learning controls.
_Avoid_: Parent portal, teacher dashboard, analytics page

**Daylight Theme**:
The bright sky-and-cream visual theme applied to the Hub and shared legal/info pages via a scoped theme attribute (`data-theme="daylight"`), keeping legacy dark-canvas games isolated until they opt in.
_Avoid_: Light mode toggle, global skin, CSS override
