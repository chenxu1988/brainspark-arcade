(function (global) {

    'use strict';

    global.ArcadeDB = global.ArcadeDB || {};

const QUEST_BANK = [
    // Context Clues (Grades 3-5)
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'enormous', prompt: 'The enormous elephant shook the ground as it walked. What does "enormous" mean?', choices: ['Very huge', 'Tiny and quiet', 'Fast swimmer', 'Bright yellow'], answer: 'Very huge', explain: 'Shaking the ground gives a clue that enormous means very huge.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'cautious', prompt: 'Mia was cautious when crossing the icy bridge. What does "cautious" mean?', choices: ['Careful', 'Sleepy', 'Angry', 'Silly'], answer: 'Careful', explain: 'An icy bridge requires moving slowly and carefully.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'famished', prompt: 'After hiking all morning without lunch, Leo felt famished. What does "famished" mean?', choices: ['Very hungry', 'Very cold', 'Super excited', 'Ready to sleep'], answer: 'Very hungry', explain: 'Hiking without lunch makes someone very hungry.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 4, mode: 'context', category: 'CONTEXT CLUES', key: 'scarce', prompt: 'Water is scarce in the dry desert, so plants store every drop. What does "scarce" mean?', choices: ['Hard to find', 'Overflowing', 'Frozen solid', 'Bright blue'], answer: 'Hard to find', explain: 'In a dry desert, water is rare and hard to find.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'context', category: 'CONTEXT CLUES', key: 'peculiar', prompt: 'The scientist noticed a peculiar glow coming from the cave. What does "peculiar" mean?', choices: ['Strange or unusual', 'Ordinary', 'Invisible', 'Loud'], answer: 'Strange or unusual', explain: 'A mysterious glow in a cave is unusual or peculiar.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 5, mode: 'context', category: 'CONTEXT CLUES', key: 'resilient', prompt: 'Even after the storm knocked down branches, the resilient tree bloomed again. What does "resilient" mean?', choices: ['Able to recover quickly', 'Easily broken', 'Very ancient', 'Without roots'], answer: 'Able to recover quickly', explain: 'Blooming again after storm damage shows recovery and strength.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'context', category: 'CONTEXT CLUES', key: 'consensus', prompt: 'After debating for an hour, the class reached a consensus on the field trip. What does "consensus" mean?', choices: ['General agreement', 'Loud argument', 'Secret vote', 'Sudden cancel'], answer: 'General agreement', explain: 'Debating until everyone agrees leads to a consensus.', standard: 'L.5.4', source: 'arcade-original' },

    // Synonyms & Antonyms
    { grade: 3, mode: 'synonyms', category: 'SYNONYMS', key: 'happy', prompt: 'Which word is a SYNONYM (same meaning) for "joyful"?', choices: ['Cheerful', 'Gloomy', 'Tired', 'Quiet'], answer: 'Cheerful', explain: 'Joyful and cheerful both mean happy.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 3, mode: 'synonyms', category: 'ANTONYMS', key: 'ancient', prompt: 'Which word is an ANTONYM (opposite) of "ancient"?', choices: ['Modern', 'Old', 'Dusty', 'Broken'], answer: 'Modern', explain: 'Ancient means very old; modern means new.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 4, mode: 'synonyms', category: 'SYNONYMS', key: 'brave', prompt: 'Which word is a SYNONYM for "courageous"?', choices: ['Brave', 'Fearful', 'Greedy', 'Careless'], answer: 'Brave', explain: 'Courageous and brave share the same meaning.', standard: 'L.4.5', source: 'arcade-original' },
    { grade: 4, mode: 'synonyms', category: 'ANTONYMS', key: 'expand', prompt: 'Which word is an ANTONYM of "expand"?', choices: ['Shrink', 'Stretch', 'Multiply', 'Grow'], answer: 'Shrink', explain: 'Expand means get bigger; shrink means get smaller.', standard: 'L.4.5', source: 'arcade-original' },
    { grade: 5, mode: 'synonyms', category: 'SYNONYMS', key: 'authentic', prompt: 'Which word is a SYNONYM for "authentic"?', choices: ['Genuine', 'Fake', 'Fragile', 'Boring'], answer: 'Genuine', explain: 'Authentic and genuine both mean real and original.', standard: 'L.5.5', source: 'arcade-original' },
    { grade: 5, mode: 'synonyms', category: 'ANTONYMS', key: 'scarce', prompt: 'Which word is an ANTONYM of "abundant"?', choices: ['Scarce', 'Plentiful', 'Generous', 'Wealthy'], answer: 'Scarce', explain: 'Abundant means plenty; scarce means very little.', standard: 'L.5.5', source: 'arcade-original' },

    // Parts of Speech
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'verb', prompt: 'In "The rocket zoomed across the sky", what part of speech is "zoomed"?', choices: ['Verb', 'Noun', 'Adjective', 'Pronoun'], answer: 'Verb', explain: '"Zoomed" shows action, so it is a verb.', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'adjective', prompt: 'In "A fluffy kitten slept on the rug", what part of speech is "fluffy"?', choices: ['Adjective', 'Verb', 'Noun', 'Adverb'], answer: 'Adjective', explain: '"Fluffy" describes the noun "kitten", so it is an adjective.', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 4, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'adverb', prompt: 'In "She solved the puzzle quickly", what part of speech is "quickly"?', choices: ['Adverb', 'Adjective', 'Noun', 'Preposition'], answer: 'Adverb', explain: '"Quickly" tells how she solved it, modifying the verb.', standard: 'L.4.1', source: 'arcade-original' },
    { grade: 4, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'pronoun', prompt: 'In "They built a sturdy bridge together", what part of speech is "They"?', choices: ['Pronoun', 'Noun', 'Verb', 'Conjunction'], answer: 'Pronoun', explain: '"They" replaces a group of names, making it a pronoun.', standard: 'L.4.1', source: 'arcade-original' },
    { grade: 5, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'conjunction', prompt: 'In "We packed flashlights because the cave was dark", what is "because"?', choices: ['Conjunction', 'Adjective', 'Interjection', 'Pronoun'], answer: 'Conjunction', explain: '"Because" connects two clauses, acting as a conjunction.', standard: 'L.5.1', source: 'arcade-original' },
    { grade: 5, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'preposition', prompt: 'In "The owl perched beneath the branches", what part of speech is "beneath"?', choices: ['Preposition', 'Verb', 'Adverb', 'Noun'], answer: 'Preposition', explain: '"Beneath" shows position/location relative to the branches.', standard: 'L.5.1', source: 'arcade-original' },

    // Prefixes & Suffixes
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'unhappy', prompt: 'What does the prefix "un-" do to the word "happy" in "unhappy"?', choices: ['Means "not"', 'Means "again"', 'Means "before"', 'Means "full of"'], answer: 'Means "not"', explain: '"Un-" means "not", so unhappy means not happy.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'rebuild', prompt: 'What does "rebuild" mean?', choices: ['Build again', 'Build wrong', 'Never build', 'Build slowly'], answer: 'Build again', explain: 'The prefix "re-" means "again".', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 4, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'fearless', prompt: 'What does the suffix "-less" mean in "fearless"?', choices: ['Without', 'Full of', 'Before', 'Able to'], answer: 'Without', explain: '"-less" means without, so fearless means without fear.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'preview', prompt: 'What does the prefix "pre-" mean in "preview"?', choices: ['Before', 'After', 'Not', 'Under'], answer: 'Before', explain: '"Pre-" means before; a preview is a look before.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 5, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'portable', prompt: 'What does the suffix "-able" mean in "portable"?', choices: ['Able to be', 'Opposite of', 'One who does', 'Without'], answer: 'Able to be', explain: '"-able" means able to be (able to be carried).', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'mislead', prompt: 'What does the prefix "mis-" mean in "mislead"?', choices: ['Wrongly', 'Together', 'Halfway', 'Upward'], answer: 'Wrongly', explain: '"Mis-" means wrongly or badly.', standard: 'L.5.4', source: 'arcade-original' },

    // Additional Grade 3-5 Context Clues
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'generous', prompt: 'Sara was generous and shared half of her strawberries with her friend. What does "generous" mean?', choices: ['Willing to share', 'Selfish', 'Forgetful', 'Noisy'], answer: 'Willing to share', explain: 'Sharing her snack shows Sara is generous.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'fragile', prompt: 'Handle the fragile glass vase with both hands so it does not crack. What does "fragile" mean?', choices: ['Easily broken', 'Very heavy', 'Made of steel', 'Waterproof'], answer: 'Easily broken', explain: 'Warning that it could crack shows fragile means easily broken.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'eager', prompt: 'The puppy wagged its tail, eager to chase the red ball. What does "eager" mean?', choices: ['Excited and ready', 'Afraid', 'Sleepy', 'Bored'], answer: 'Excited and ready', explain: 'Wagging its tail shows the puppy is excited and ready.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 4, mode: 'context', category: 'CONTEXT CLUES', key: 'abundant', prompt: 'Apples were abundant in the orchard, filling every basket to the top. What does "abundant" mean?', choices: ['More than enough', 'Missing', 'Rotten', 'Tiny'], answer: 'More than enough', explain: 'Filling every basket shows there were plenty of apples.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'context', category: 'CONTEXT CLUES', key: 'diligent', prompt: 'Because Marco was diligent and practiced every day, he mastered the piano piece. What does "diligent" mean?', choices: ['Hardworking and steady', 'Lazy and idle', 'Purely lucky', 'Very careless'], answer: 'Hardworking and steady', explain: 'Practicing every day shows Marco was hardworking.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'context', category: 'CONTEXT CLUES', key: 'vivid', prompt: 'The artist painted a vivid sunset with bright orange, pink, and gold. What does "vivid" mean?', choices: ['Bright and clear', 'Dull and gray', 'Blurry', 'Dark'], answer: 'Bright and clear', explain: 'Bright orange, pink, and gold describe vivid colors.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 5, mode: 'context', category: 'CONTEXT CLUES', key: 'ambiguous', prompt: 'The treasure map’s directions were ambiguous, leaving two different paths to guess. What does "ambiguous" mean?', choices: ['Unclear with multiple meanings', 'Crystal clear and simple', 'Drawn in dark ink', 'Short and quick'], answer: 'Unclear with multiple meanings', explain: 'Leaving two possible paths shows the map was unclear.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'context', category: 'CONTEXT CLUES', key: 'collaborate', prompt: 'The two classes will collaborate to plant a school vegetable garden. What does "collaborate" mean?', choices: ['Work together', 'Compete', 'Argue', 'Watch'], answer: 'Work together', explain: 'Two classes planting one garden means working together.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'context', category: 'CONTEXT CLUES', key: 'conserve', prompt: 'Turning off the faucet while brushing helps conserve fresh water. What does "conserve" mean?', choices: ['Save and protect', 'Waste', 'Freeze', 'Pollute'], answer: 'Save and protect', explain: 'Turning off the tap saves water for the future.', standard: 'L.5.4', source: 'arcade-original' },

    // Additional Synonyms & Antonyms
    { grade: 3, mode: 'synonyms', category: 'SYNONYMS', key: 'rapid', prompt: 'Which word is a SYNONYM for "swift"?', choices: ['Fast', 'Slow', 'Heavy', 'Soft'], answer: 'Fast', explain: 'Swift and fast both mean moving quickly.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 3, mode: 'synonyms', category: 'ANTONYMS', key: 'polite', prompt: 'Which word is an ANTONYM of "polite"?', choices: ['Rude', 'Kind', 'Helpful', 'Gentle'], answer: 'Rude', explain: 'Polite and rude are opposites.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 3, mode: 'synonyms', category: 'SYNONYMS', key: 'assist', prompt: 'Which word is a SYNONYM for "assist"?', choices: ['Help', 'Block', 'Ignore', 'Hide'], answer: 'Help', explain: 'To assist someone means to help them.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 4, mode: 'synonyms', category: 'ANTONYMS', key: 'temporary', prompt: 'Which word is an ANTONYM of "permanent"?', choices: ['Temporary', 'Lasting', 'Forever', 'Solid'], answer: 'Temporary', explain: 'Permanent lasts forever; temporary lasts a short time.', standard: 'L.4.5', source: 'arcade-original' },
    { grade: 4, mode: 'synonyms', category: 'SYNONYMS', key: 'peculiar', prompt: 'Which word is a SYNONYM for "unusual"?', choices: ['Peculiar', 'Common', 'Normal', 'Plain'], answer: 'Peculiar', explain: 'Peculiar and unusual both mean out of the ordinary.', standard: 'L.4.5', source: 'arcade-original' },
    { grade: 4, mode: 'synonyms', category: 'ANTONYMS', key: 'confident', prompt: 'Which word is an ANTONYM of "timid"?', choices: ['Bold', 'Shy', 'Nervous', 'Quiet'], answer: 'Bold', explain: 'Timid means shy; bold means confident and brave.', standard: 'L.4.5', source: 'arcade-original' },
    { grade: 5, mode: 'synonyms', category: 'SYNONYMS', key: 'comprehend', prompt: 'Which word is a SYNONYM for "comprehend"?', choices: ['Understand', 'Forget', 'Confuse', 'Refuse'], answer: 'Understand', explain: 'To comprehend something is to understand it.', standard: 'L.5.5', source: 'arcade-original' },
    { grade: 5, mode: 'synonyms', category: 'ANTONYMS', key: 'conceal', prompt: 'Which word is an ANTONYM of "conceal"?', choices: ['Reveal', 'Hide', 'Cover', 'Bury'], answer: 'Reveal', explain: 'Conceal means hide; reveal means show.', standard: 'L.5.5', source: 'arcade-original' },
    { grade: 5, mode: 'synonyms', category: 'SYNONYMS', key: 'beneficial', prompt: 'Which word is a SYNONYM for "beneficial"?', choices: ['Helpful', 'Harmful', 'Useless', 'Dangerous'], answer: 'Helpful', explain: 'Beneficial means helpful or good for you.', standard: 'L.5.5', source: 'arcade-original' },

    // Additional Parts of Speech
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'noun', prompt: 'In "The library has thousands of books", what part of speech is "library"?', choices: ['Noun', 'Verb', 'Adjective', 'Adverb'], answer: 'Noun', explain: '"Library" is a place, so it is a noun.', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'verb', prompt: 'In "Dolphins leap above the ocean waves", what part of speech is "leap"?', choices: ['Verb', 'Noun', 'Adjective', 'Pronoun'], answer: 'Verb', explain: '"Leap" is the action the dolphins do.', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'adjective', prompt: 'In "We saw three bright stars tonight", what part of speech is "bright"?', choices: ['Adjective', 'Verb', 'Noun', 'Preposition'], answer: 'Adjective', explain: '"Bright" describes the noun "stars".', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 4, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'adverb', prompt: 'In "The turtle walked slowly toward the pond", what is "slowly"?', choices: ['Adverb', 'Adjective', 'Noun', 'Pronoun'], answer: 'Adverb', explain: '"Slowly" describes how the turtle walked.', standard: 'L.4.1', source: 'arcade-original' },
    { grade: 4, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'preposition', prompt: 'In "My backpack is beside the desk", what part of speech is "beside"?', choices: ['Preposition', 'Verb', 'Adjective', 'Conjunction'], answer: 'Preposition', explain: '"Beside" shows location relative to the desk.', standard: 'L.4.1', source: 'arcade-original' },
    { grade: 4, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'pronoun', prompt: 'In "She handed the notebook to him", what part of speech is "She"?', choices: ['Pronoun', 'Noun', 'Verb', 'Adverb'], answer: 'Pronoun', explain: '"She" takes the place of a person’s name.', standard: 'L.4.1', source: 'arcade-original' },
    { grade: 5, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'conjunction', prompt: 'In "I wanted to skate, yet it started raining", what is "yet"?', choices: ['Conjunction', 'Preposition', 'Adverb', 'Interjection'], answer: 'Conjunction', explain: '"Yet" is a coordinating conjunction joining two sentences.', standard: 'L.5.1', source: 'arcade-original' },
    { grade: 5, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'interjection', prompt: 'In "Whoa! Look at that glowing meteor!", what part of speech is "Whoa"?', choices: ['Interjection', 'Conjunction', 'Adjective', 'Preposition'], answer: 'Interjection', explain: '"Whoa!" expresses sudden excitement or surprise.', standard: 'L.5.1', source: 'arcade-original' },
    { grade: 5, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'proper noun', prompt: 'In "We visited Sacramento last summer", what type of noun is "Sacramento"?', choices: ['Proper noun', 'Pronoun', 'Adjective', 'Verb'], answer: 'Proper noun', explain: 'A specific city name is a capitalized proper noun.', standard: 'L.5.1', source: 'arcade-original' },

    // Additional Prefixes & Suffixes
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'joyful', prompt: 'What does the suffix "-ful" mean in "joyful"?', choices: ['Full of', 'Without', 'Before', 'Again'], answer: 'Full of', explain: '"-ful" means full of, so joyful means full of joy.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'disagree', prompt: 'What does the prefix "dis-" mean in "disagree"?', choices: ['Not or opposite of', 'Again', 'Before', 'Together'], answer: 'Not or opposite of', explain: '"Dis-" means not or opposite, so disagree means not agree.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'painter', prompt: 'What does the suffix "-er" mean in "painter"?', choices: ['One who does', 'Full of', 'Without', 'Past time'], answer: 'One who does', explain: 'A painter is one who paints.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 4, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'bicycle', prompt: 'What does the prefix "bi-" mean in "bicycle"?', choices: ['Two', 'Three', 'One', 'Half'], answer: 'Two', explain: '"Bi-" means two; a bicycle has two wheels.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'triangle', prompt: 'What does the prefix "tri-" mean in "triangle"?', choices: ['Three', 'Two', 'Four', 'Ten'], answer: 'Three', explain: '"Tri-" means three; a triangle has three sides.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'submarine', prompt: 'What does the prefix "sub-" mean in "submarine"?', choices: ['Under', 'Above', 'Across', 'Between'], answer: 'Under', explain: '"Sub-" means under; a submarine travels under water.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 5, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'biography', prompt: 'What does the root "bio-" mean in "biography"?', choices: ['Life', 'Earth', 'Water', 'Light'], answer: 'Life', explain: '"Bio-" means life; a biography is a story of someone’s life.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'telescope', prompt: 'What does the root "tele-" mean in "telescope"?', choices: ['Far away', 'Small', 'Fast', 'Round'], answer: 'Far away', explain: '"Tele-" means far away (seeing things far away).', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'chronology', prompt: 'What does the root "chron-" mean in "chronology"?', choices: ['Time', 'Color', 'Sound', 'Stone'], answer: 'Time', explain: '"Chron-" means time; chronology orders events by time.', standard: 'L.5.4', source: 'arcade-original' },

    // Expanded Grade 3-5 Bank (10+ per mode & grade)
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'drenched', prompt: 'Without an umbrella in the downpour, Leo got drenched from head to toe. What does "drenched" mean?', choices: ['Soaking wet', 'Completely dry', 'Very warm', 'Lost'], answer: 'Soaking wet', explain: 'Walking in a downpour without an umbrella makes you soaking wet.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'slumber', prompt: 'The tired bear curled up in its cozy cave for a long winter slumber. What does "slumber" mean?', choices: ['Deep sleep', 'Fast run', 'Loud roar', 'Big meal'], answer: 'Deep sleep', explain: 'Curling up in a cozy cave when tired means sleeping.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'glimpse', prompt: 'We caught a quick glimpse of the deer before it vanished into the woods. What does "glimpse" mean?', choices: ['Brief look', 'Long nap', 'Loud sound', 'Soft touch'], answer: 'Brief look', explain: 'A quick look before it vanished is a glimpse.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'sturdy', prompt: 'The sturdy wooden bridge held ten hikers without even creaking. What does "sturdy" mean?', choices: ['Strong and solid', 'Weak and shaky', 'Tiny', 'Invisible'], answer: 'Strong and solid', explain: 'Holding ten hikers without creaking shows it is strong.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 4, mode: 'context', category: 'CONTEXT CLUES', key: 'ascend', prompt: 'Climbers began to ascend the steep mountain trail at sunrise. What does "ascend" mean?', choices: ['Climb up', 'Slide down', 'Rest', 'Turn back'], answer: 'Climb up', explain: 'Climbing a mountain trail means going up.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'context', category: 'CONTEXT CLUES', key: 'fragile', prompt: 'Pack the fragile porcelain plates in bubble wrap so they do not shatter. What does "fragile" mean?', choices: ['Delicate and breakable', 'Heavy solid metal', 'Fully waterproof', 'Springy and bouncy'], answer: 'Delicate and breakable', explain: 'Bubble wrap protects items that can shatter easily.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'context', category: 'CONTEXT CLUES', key: 'drowsy', prompt: 'After a warm bath and a bedtime story, Maya felt drowsy and yawned. What does "drowsy" mean?', choices: ['Sleepy', 'Wide awake', 'Hungry', 'Excited'], answer: 'Sleepy', explain: 'Yawning at bedtime shows Maya felt sleepy.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'context', category: 'CONTEXT CLUES', key: 'observe', prompt: 'Use the magnifying glass to observe the tiny ant carrying a crumb. What does "observe" mean?', choices: ['Watch closely', 'Ignore', 'Squish', 'Hide'], answer: 'Watch closely', explain: 'A magnifying glass helps you look closely at details.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 5, mode: 'context', category: 'CONTEXT CLUES', key: 'inevitable', prompt: 'With dark storm clouds gathering overhead, rain seemed inevitable. What does "inevitable" mean?', choices: ['Certain to happen', 'Impossible', 'Optional', 'Forgotten'], answer: 'Certain to happen', explain: 'Dark storm clouds make rain bound to happen.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'context', category: 'CONTEXT CLUES', key: 'verify', prompt: 'Good reporters verify every fact with two reliable sources before printing. What does "verify" mean?', choices: ['Check for truth', 'Invent', 'Erase', 'Hide'], answer: 'Check for truth', explain: 'Checking with reliable sources confirms facts are true.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'context', category: 'CONTEXT CLUES', key: 'perseverance', prompt: 'Through perseverance, the inventor kept trying after twenty failed prototypes. What does "perseverance" mean?', choices: ['Not giving up', 'Quitting early', 'Guessing', 'Sleeping'], answer: 'Not giving up', explain: 'Keeping at it after twenty tries shows perseverance.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'context', category: 'CONTEXT CLUES', key: 'turbulent', prompt: 'The turbulent river churned with white foam and crashing rapids. What does "turbulent" mean?', choices: ['Wild and rough', 'Calm and still', 'Frozen', 'Shallow'], answer: 'Wild and rough', explain: 'Crashing rapids and churning foam describe rough water.', standard: 'L.5.4', source: 'arcade-original' },

    { grade: 3, mode: 'synonyms', category: 'SYNONYMS', key: 'chilly', prompt: 'Which word is a SYNONYM for "chilly"?', choices: ['Cold', 'Hot', 'Bright', 'Loud'], answer: 'Cold', explain: 'Chilly and cold both describe low temperature.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 3, mode: 'synonyms', category: 'ANTONYMS', key: 'noisy', prompt: 'Which word is an ANTONYM of "noisy"?', choices: ['Quiet', 'Loud', 'Rowdy', 'Busy'], answer: 'Quiet', explain: 'Noisy and quiet are opposites.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 3, mode: 'synonyms', category: 'SYNONYMS', key: 'select', prompt: 'Which word is a SYNONYM for "choose"?', choices: ['Select', 'Drop', 'Lose', 'Break'], answer: 'Select', explain: 'Choose and select both mean pick.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 3, mode: 'synonyms', category: 'ANTONYMS', key: 'empty', prompt: 'Which word is an ANTONYM of "empty"?', choices: ['Full', 'Hollow', 'Blank', 'Open'], answer: 'Full', explain: 'Empty and full are opposites.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 4, mode: 'synonyms', category: 'SYNONYMS', key: 'assemble', prompt: 'Which word is a SYNONYM for "gather"?', choices: ['Assemble', 'Scatter', 'Hide', 'Separate'], answer: 'Assemble', explain: 'Gather and assemble both mean bring together.', standard: 'L.4.5', source: 'arcade-original' },
    { grade: 4, mode: 'synonyms', category: 'ANTONYMS', key: 'victory', prompt: 'Which word is an ANTONYM of "victory"?', choices: ['Defeat', 'Triumph', 'Success', 'Prize'], answer: 'Defeat', explain: 'Victory means winning; defeat means losing.', standard: 'L.4.5', source: 'arcade-original' },
    { grade: 4, mode: 'synonyms', category: 'SYNONYMS', key: 'annual', prompt: 'Which word is a SYNONYM for "yearly"?', choices: ['Annual', 'Daily', 'Hourly', 'Weekly'], answer: 'Annual', explain: 'Annual means happening once every year.', standard: 'L.4.5', source: 'arcade-original' },
    { grade: 4, mode: 'synonyms', category: 'ANTONYMS', key: 'flexible', prompt: 'Which word is an ANTONYM of "flexible"?', choices: ['Rigid', 'Bendy', 'Soft', 'Elastic'], answer: 'Rigid', explain: 'Flexible bends easily; rigid is stiff.', standard: 'L.4.5', source: 'arcade-original' },
    { grade: 5, mode: 'synonyms', category: 'SYNONYMS', key: 'vital', prompt: 'Which word is a SYNONYM for "essential"?', choices: ['Vital', 'Extra', 'Minor', 'Optional'], answer: 'Vital', explain: 'Essential and vital both mean absolutely necessary.', standard: 'L.5.5', source: 'arcade-original' },
    { grade: 5, mode: 'synonyms', category: 'ANTONYMS', key: 'harmony', prompt: 'Which word is an ANTONYM of "harmony"?', choices: ['Conflict', 'Peace', 'Agreement', 'Balance'], answer: 'Conflict', explain: 'Harmony means peaceful agreement; conflict means clash.', standard: 'L.5.5', source: 'arcade-original' },
    { grade: 5, mode: 'synonyms', category: 'SYNONYMS', key: 'diminish', prompt: 'Which word is a SYNONYM for "decrease"?', choices: ['Diminish', 'Expand', 'Double', 'Multiply'], answer: 'Diminish', explain: 'Decrease and diminish both mean grow smaller.', standard: 'L.5.5', source: 'arcade-original' },
    { grade: 5, mode: 'synonyms', category: 'ANTONYMS', key: 'opaque', prompt: 'Which word is an ANTONYM of "transparent"?', choices: ['Opaque', 'Clear', 'See-through', 'Glassy'], answer: 'Opaque', explain: 'Transparent lets light through; opaque blocks light.', standard: 'L.5.5', source: 'arcade-original' },

    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'noun', prompt: 'In "My sister baked warm cookies", what part of speech is "cookies"?', choices: ['Noun', 'Verb', 'Adjective', 'Adverb'], answer: 'Noun', explain: '"Cookies" is a thing, so it is a noun.', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'adjective', prompt: 'In "The tall giraffe ate leaves", what part of speech is "tall"?', choices: ['Adjective', 'Verb', 'Noun', 'Pronoun'], answer: 'Adjective', explain: '"Tall" describes the noun "giraffe".', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'verb', prompt: 'In "Raindrops splashed on the window", what part of speech is "splashed"?', choices: ['Verb', 'Noun', 'Adjective', 'Pronoun'], answer: 'Verb', explain: '"Splashed" tells the action.', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'pronoun', prompt: 'In "He rode a blue scooter", what part of speech is "He"?', choices: ['Pronoun', 'Noun', 'Verb', 'Adjective'], answer: 'Pronoun', explain: '"He" replaces a boy’s name.', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 4, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'adverb', prompt: 'In "The band played loudly at the parade", what is "loudly"?', choices: ['Adverb', 'Adjective', 'Noun', 'Preposition'], answer: 'Adverb', explain: '"Loudly" describes how the band played.', standard: 'L.4.1', source: 'arcade-original' },
    { grade: 4, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'conjunction', prompt: 'In "We can read books or draw comics", what is "or"?', choices: ['Conjunction', 'Pronoun', 'Verb', 'Adjective'], answer: 'Conjunction', explain: '"Or" connects two choices.', standard: 'L.4.1', source: 'arcade-original' },
    { grade: 4, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'preposition', prompt: 'In "The squirrel hid inside the hollow oak", what is "inside"?', choices: ['Preposition', 'Verb', 'Adverb', 'Interjection'], answer: 'Preposition', explain: '"Inside" shows location.', standard: 'L.4.1', source: 'arcade-original' },
    { grade: 4, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'adjective', prompt: 'In "Five shiny coins rolled across the floor", what is "shiny"?', choices: ['Adjective', 'Noun', 'Verb', 'Adverb'], answer: 'Adjective', explain: '"Shiny" describes the coins.', standard: 'L.4.1', source: 'arcade-original' },
    { grade: 5, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'preposition', prompt: 'In "During the storm, we played board games", what is "During"?', choices: ['Preposition', 'Conjunction', 'Verb', 'Adverb'], answer: 'Preposition', explain: '"During" introduces a prepositional phrase of time.', standard: 'L.5.1', source: 'arcade-original' },
    { grade: 5, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'adverb', prompt: 'In "They arrived early for the science fair", what is "early"?', choices: ['Adverb', 'Adjective', 'Noun', 'Preposition'], answer: 'Adverb', explain: '"Early" tells when they arrived, modifying the verb.', standard: 'L.5.1', source: 'arcade-original' },
    { grade: 5, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'conjunction', prompt: 'In "Although it was chilly, we hiked the trail", what is "Although"?', choices: ['Conjunction', 'Preposition', 'Pronoun', 'Interjection'], answer: 'Conjunction', explain: '"Although" is a subordinating conjunction joining clauses.', standard: 'L.5.1', source: 'arcade-original' },
    { grade: 5, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'abstract noun', prompt: 'In "Courage helped the explorer cross the canyon", what is "Courage"?', choices: ['Noun', 'Verb', 'Adverb', 'Preposition'], answer: 'Noun', explain: '"Courage" is an abstract idea, which is a noun.', standard: 'L.5.1', source: 'arcade-original' },

    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'hopeful', prompt: 'What does "hopeful" mean?', choices: ['Full of hope', 'Without hope', 'Before hope', 'Hopeful again'], answer: 'Full of hope', explain: 'The suffix "-ful" means full of.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'reread', prompt: 'What does "reread" mean?', choices: ['Read again', 'Read wrong', 'Never read', 'Read slowly'], answer: 'Read again', explain: 'The prefix "re-" means again.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'careless', prompt: 'What does "careless" mean?', choices: ['Without care', 'Full of care', 'Care again', 'One who cares'], answer: 'Without care', explain: 'The suffix "-less" means without.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'untie', prompt: 'What does "untie" mean?', choices: ['Opposite of tie', 'Tie again', 'Tie tightly', 'Before tying'], answer: 'Opposite of tie', explain: 'The prefix "un-" reverses the action.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 4, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'nonstop', prompt: 'What does the prefix "non-" mean in "nonstop"?', choices: ['Not', 'Before', 'Under', 'Three'], answer: 'Not', explain: '"Non-" means not; nonstop means without stopping.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'kindness', prompt: 'What does the suffix "-ness" mean in "kindness"?', choices: ['State of being', 'Without', 'One who', 'Again'], answer: 'State of being', explain: '"-ness" turns an adjective into a noun meaning state of being.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'midday', prompt: 'What does the prefix "mid-" mean in "midday"?', choices: ['Middle', 'End', 'Before', 'After'], answer: 'Middle', explain: '"Mid-" means middle; midday is the middle of the day.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'oversleep', prompt: 'What does the prefix "over-" mean in "oversleep"?', choices: ['Too much', 'Too little', 'Under', 'Opposite'], answer: 'Too much', explain: '"Over-" means too much or beyond.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 5, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'autograph', prompt: 'What does the root "graph" mean in "autograph"?', choices: ['Write', 'Sound', 'See', 'Move'], answer: 'Write', explain: '"Graph" means write; an autograph is a written signature.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'geology', prompt: 'What does the root "geo-" mean in "geology"?', choices: ['Earth', 'Star', 'Water', 'Air'], answer: 'Earth', explain: '"Geo-" means Earth; geology is the study of Earth.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'thermometer', prompt: 'What does the root "therm-" mean in "thermometer"?', choices: ['Heat', 'Light', 'Speed', 'Sound'], answer: 'Heat', explain: '"Therm-" means heat; a thermometer measures temperature.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'microscope', prompt: 'What does the prefix "micro-" mean in "microscope"?', choices: ['Very small', 'Very large', 'Far away', 'Ancient'], answer: 'Very small', explain: '"Micro-" means tiny or very small.', standard: 'L.5.4', source: 'arcade-original' },

    // Grade 3 Expansion — Context Clues (+20 -> 30 Grade 3 total)
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'daring', prompt: 'The daring squirrel leaped from the tallest oak branch to the roof. What does "daring" mean?', choices: ['Brave and bold', 'Shy and quiet', 'Very sleepy', 'Slow moving'], answer: 'Brave and bold', explain: 'Leaping from the tallest branch shows the squirrel is brave and bold.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'vanish', prompt: 'As the sun rose, the morning fog began to vanish from the valley. What does "vanish" mean?', choices: ['Grow louder', 'Disappear', 'Turn purple', 'Freeze solid'], answer: 'Disappear', explain: 'Sun warming the morning fog makes it disappear.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'fragrant', prompt: 'The fragrant roses filled the whole backyard with a sweet scent. What does "fragrant" mean?', choices: ['Sweet-smelling', 'Sharp and prickly', 'Dry and dusty', 'Heavy to lift'], answer: 'Sweet-smelling', explain: 'Filling the yard with a sweet scent shows fragrant means sweet-smelling.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'clumsy', prompt: 'The clumsy puppy tripped over its own paws and knocked over the water bowl. What does "clumsy" mean?', choices: ['Fast and graceful', 'Awkward and likely to trip', 'Tiny and very quiet', 'Angry and restless'], answer: 'Awkward and likely to trip', explain: 'Tripping over its paws and spilling water shows the puppy is clumsy.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'cozy', prompt: 'Wrapped in a thick quilt by the fireplace, Noah felt warm and cozy. What does "cozy" mean?', choices: ['Cold and soaking wet', 'Snug and comfortable', 'Loud and very crowded', 'Scared and shivering'], answer: 'Snug and comfortable', explain: 'A thick quilt by a warm fireplace creates a snug, comfortable feeling.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'ferocious', prompt: 'The ferocious lion let out a thunderous roar that shook the tall grass. What does "ferocious" mean?', choices: ['Fierce and wild', 'Gentle and tame', 'Sleepy', 'Playful and tiny'], answer: 'Fierce and wild', explain: 'A thunderous roar from a lion shows it is fierce and wild.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'clever', prompt: 'The clever fox figured out how to unlatch the garden gate in seconds. What does "clever" mean?', choices: ['Smart and quick-thinking', 'Very forgetful', 'Lazy and tired', 'Easily confused'], answer: 'Smart and quick-thinking', explain: 'Figuring out how to open the latch quickly shows the fox is smart.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'gleaming', prompt: 'After Dad washed and waxed the red car, its hood was gleaming in the sunlight. What does "gleaming" mean?', choices: ['Shining brightly', 'Covered in mud', 'Rusted and dull', 'Cracked'], answer: 'Shining brightly', explain: 'A freshly waxed car in sunlight shines brightly.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'hastily', prompt: 'Hearing the school bus honk, Elena hastily grabbed her backpack and ran outside. What does "hastily" mean?', choices: ['In a hurry', 'Very slowly', 'With a nap', 'Carefully over hours'], answer: 'In a hurry', explain: 'Running out when the bus honks shows she moved in a hurry.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'timid', prompt: 'The timid bunny hid behind a bush whenever someone walked near the fence. What does "timid" mean?', choices: ['Shy and easily scared', 'Loud and bossy', 'Always hungry', 'Very tall and bold'], answer: 'Shy and easily scared', explain: 'Hiding behind a bush when people walk by shows the bunny is shy.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'boast', prompt: 'Owen liked to boast that he could jump higher than anyone else in third grade. What does "boast" mean?', choices: ['Brag proudly', 'Whisper a secret', 'Ask for help', 'Apologize'], answer: 'Brag proudly', explain: 'Telling everyone you are the best is bragging, or boasting.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'feast', prompt: 'For Thanksgiving, Grandma cooked a huge feast with turkey, corn, yams, and three pies. What does "feast" mean?', choices: ['A large special meal', 'A tiny snack', 'A loud song', 'A long race'], answer: 'A large special meal', explain: 'Turkey, side dishes, and three pies make a large special meal.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'mumble', prompt: 'Because Leo began to mumble with his hand over his mouth, nobody heard his answer. What does "mumble" mean?', choices: ['Speak softly and unclearly', 'Shout loudly', 'Sing a song', 'Write neatly'], answer: 'Speak softly and unclearly', explain: 'Talking behind your hand so others cannot hear is mumbling.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'plunge', prompt: 'On the hot summer afternoon, Maya took a joyful plunge into the cool swimming pool. What does "plunge" mean?', choices: ['Jump or dive in', 'Walk away slowly', 'Sit on a bench', 'Look at a map'], answer: 'Jump or dive in', explain: 'Jumping into a cool pool on a hot day is a plunge.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'shiver', prompt: 'Without a jacket in the icy wind, Carlos began to shiver from head to toe. What does "shiver" mean?', choices: ['Shake from cold', 'Sweat from heat', 'Laugh loudly', 'Fall asleep'], answer: 'Shake from cold', explain: 'Icy wind without a jacket makes your body shake from cold.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'vast', prompt: 'The astronauts gazed out at the vast ocean of stars stretching in every direction. What does "vast" mean?', choices: ['Extremely huge and wide', 'Narrow and short', 'Deep dark green', 'Loud and noisy'], answer: 'Extremely huge and wide', explain: 'Stretching in every direction shows space is huge and wide.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'weary', prompt: 'After carrying heavy boxes up the stairs all afternoon, Uncle Ray felt weary. What does "weary" mean?', choices: ['Very tired', 'Full of energy', 'Cheerful', 'Silly'], answer: 'Very tired', explain: 'Carrying heavy boxes all afternoon makes someone very tired.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'scatter', prompt: 'A sudden gust of wind made the autumn leaves scatter across the whole playground. What does "scatter" mean?', choices: ['Spread in many directions', 'Stack in a neat pile', 'Melt into water', 'Turn bright blue'], answer: 'Spread in many directions', explain: 'Wind blows leaves apart in many directions.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'sparkle', prompt: 'Fresh morning dew made the spiderweb sparkle like tiny diamonds. What does "sparkle" mean?', choices: ['Glitter with light', 'Turn muddy', 'Make a buzz', 'Sink underwater'], answer: 'Glitter with light', explain: 'Comparing dew to tiny diamonds shows it glitters with light.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'gasp', prompt: 'The crowd let out a loud gasp when the acrobat nearly slipped off the high wire. What does "gasp" mean?', choices: ['A sudden sharp breath', 'A long yawn', 'A quiet giggle', 'A gentle clap'], answer: 'A sudden sharp breath', explain: 'People take a sudden breath when surprised or startled.', standard: 'L.3.4', source: 'arcade-original' },

    // Grade 3 Expansion — Synonyms & Antonyms (+21 -> 30 Grade 3 total: 15 SYNONYMS, 15 ANTONYMS)
    { grade: 3, mode: 'synonyms', category: 'SYNONYMS', key: 'brave', prompt: 'Which word is a SYNONYM for "brave"?', choices: ['Fearless', 'Scared', 'Weak', 'Tired'], answer: 'Fearless', explain: 'Brave and fearless both mean showing courage.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 3, mode: 'synonyms', category: 'SYNONYMS', key: 'tiny', prompt: 'Which word is a SYNONYM for "tiny"?', choices: ['Giant', 'Small', 'Heavy', 'Loud'], answer: 'Small', explain: 'Tiny and small both describe little size.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 3, mode: 'synonyms', category: 'SYNONYMS', key: 'begin', prompt: 'Which word is a SYNONYM for "begin"?', choices: ['Start', 'Finish', 'Pause', 'Quit'], answer: 'Start', explain: 'Begin and start both mean to get going.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 3, mode: 'synonyms', category: 'SYNONYMS', key: 'smart', prompt: 'Which word is a SYNONYM for "smart"?', choices: ['Clever', 'Sleepy', 'Silly', 'Slow'], answer: 'Clever', explain: 'Smart and clever both mean quick to learn and think.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 3, mode: 'synonyms', category: 'SYNONYMS', key: 'leap', prompt: 'Which word is a SYNONYM for "leap"?', choices: ['Crawl', 'Jump', 'Sit', 'Nap'], answer: 'Jump', explain: 'Leap and jump both mean springing off the ground.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 3, mode: 'synonyms', category: 'SYNONYMS', key: 'angry', prompt: 'Which word is a SYNONYM for "angry"?', choices: ['Furious', 'Cheerful', 'Calm', 'Gentle'], answer: 'Furious', explain: 'Angry and furious both mean very mad.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 3, mode: 'synonyms', category: 'SYNONYMS', key: 'quiet', prompt: 'Which word is a SYNONYM for "quiet"?', choices: ['Silent', 'Noisy', 'Bright', 'Rough'], answer: 'Silent', explain: 'Quiet and silent both mean making little or no sound.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 3, mode: 'synonyms', category: 'SYNONYMS', key: 'repair', prompt: 'Which word is a SYNONYM for "repair"?', choices: ['Break', 'Fix', 'Drop', 'Hide'], answer: 'Fix', explain: 'Repair and fix both mean making something work again.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 3, mode: 'synonyms', category: 'SYNONYMS', key: 'giant', prompt: 'Which word is a SYNONYM for "giant"?', choices: ['Huge', 'Tiny', 'Short', 'Thin'], answer: 'Huge', explain: 'Giant and huge both mean very big.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 3, mode: 'synonyms', category: 'SYNONYMS', key: 'giggle', prompt: 'Which word is a SYNONYM for "giggle"?', choices: ['Laugh', 'Cry', 'Yawn', 'Frown'], answer: 'Laugh', explain: 'Giggle and laugh both show amusement.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 3, mode: 'synonyms', category: 'ANTONYMS', key: 'bright', prompt: 'Which word is an ANTONYM of "bright"?', choices: ['Dark', 'Shiny', 'Sunny', 'Glowing'], answer: 'Dark', explain: 'Bright and dark are opposites.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 3, mode: 'synonyms', category: 'ANTONYMS', key: 'rough', prompt: 'Which word is an ANTONYM of "rough"?', choices: ['Bumpy', 'Smooth', 'Sharp', 'Hard'], answer: 'Smooth', explain: 'Rough and smooth are opposite textures.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 3, mode: 'synonyms', category: 'ANTONYMS', key: 'heavy', prompt: 'Which word is an ANTONYM of "heavy"?', choices: ['Light', 'Dense', 'Big', 'Solid'], answer: 'Light', explain: 'Heavy and light are opposites in weight.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 3, mode: 'synonyms', category: 'ANTONYMS', key: 'early', prompt: 'Which word is an ANTONYM of "early"?', choices: ['Soon', 'Quick', 'Late', 'First'], answer: 'Late', explain: 'Early and late are opposites in time.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 3, mode: 'synonyms', category: 'ANTONYMS', key: 'strong', prompt: 'Which word is an ANTONYM of "strong"?', choices: ['Weak', 'Tough', 'Mighty', 'Sturdy'], answer: 'Weak', explain: 'Strong and weak are opposites.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 3, mode: 'synonyms', category: 'ANTONYMS', key: 'narrow', prompt: 'Which word is an ANTONYM of "narrow"?', choices: ['Thin', 'Tight', 'Wide', 'Slim'], answer: 'Wide', explain: 'Narrow and wide are opposites in width.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 3, mode: 'synonyms', category: 'ANTONYMS', key: 'shallow', prompt: 'Which word is an ANTONYM of "shallow"?', choices: ['Deep', 'Flat', 'Short', 'Dry'], answer: 'Deep', explain: 'Shallow means not deep, so deep is its opposite.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 3, mode: 'synonyms', category: 'ANTONYMS', key: 'whisper', prompt: 'Which word is an ANTONYM of "whisper"?', choices: ['Shout', 'Murmur', 'Hush', 'Mumble'], answer: 'Shout', explain: 'Whisper is very quiet; shout is very loud.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 3, mode: 'synonyms', category: 'ANTONYMS', key: 'melt', prompt: 'Which word is an ANTONYM of "melt"?', choices: ['Freeze', 'Warm', 'Drip', 'Heat'], answer: 'Freeze', explain: 'Melt turns solid to liquid; freeze turns liquid to solid.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 3, mode: 'synonyms', category: 'ANTONYMS', key: 'arrive', prompt: 'Which word is an ANTONYM of "arrive"?', choices: ['Enter', 'Leave', 'Stay', 'Reach'], answer: 'Leave', explain: 'Arrive means come to a place; leave means go away.', standard: 'L.3.5', source: 'arcade-original' },
    { grade: 3, mode: 'synonyms', category: 'ANTONYMS', key: 'sweet', prompt: 'Which word is an ANTONYM of "sweet"?', choices: ['Sour', 'Sugary', 'Tasty', 'Yummy'], answer: 'Sour', explain: 'Sweet and sour are opposite flavors.', standard: 'L.3.5', source: 'arcade-original' },

    // Grade 3 Expansion — Parts of Speech & Grammar (+21 -> 30 Grade 3 total)
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'noun', prompt: 'In "The playful otter swam in the river", what part of speech is "river"?', choices: ['Noun', 'Verb', 'Adjective', 'Pronoun'], answer: 'Noun', explain: '"River" is a place or thing, so it is a noun.', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'noun', prompt: 'In "Our teacher read an exciting story", what part of speech is "teacher"?', choices: ['Verb', 'Noun', 'Adverb', 'Conjunction'], answer: 'Noun', explain: '"Teacher" names a person, so it is a noun.', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'verb', prompt: 'In "The hungry puppy chewed its rubber bone", what part of speech is "chewed"?', choices: ['Verb', 'Noun', 'Adjective', 'Pronoun'], answer: 'Verb', explain: '"Chewed" tells the action the puppy did.', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'verb', prompt: 'In "Squirrels gather acorns before winter", what part of speech is "gather"?', choices: ['Adjective', 'Noun', 'Verb', 'Adverb'], answer: 'Verb', explain: '"Gather" is the action word in the sentence.', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'adjective', prompt: 'In "Mia wore a purple raincoat to school", what part of speech is "purple"?', choices: ['Adjective', 'Verb', 'Noun', 'Pronoun'], answer: 'Adjective', explain: '"Purple" describes the noun "raincoat".', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'adjective', prompt: 'In "The crunchy apples came from a local farm", what part of speech is "crunchy"?', choices: ['Noun', 'Adjective', 'Verb', 'Conjunction'], answer: 'Adjective', explain: '"Crunchy" describes how the apples feel when eaten.', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'adverb', prompt: 'In "The snail crawled slowly across the leaf", what part of speech is "slowly"?', choices: ['Adverb', 'Noun', 'Verb', 'Pronoun'], answer: 'Adverb', explain: '"Slowly" tells how the snail crawled, so it is an adverb.', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'adverb', prompt: 'In "Leo cheered loudly at the soccer game", what part of speech is "loudly"?', choices: ['Adjective', 'Adverb', 'Noun', 'Conjunction'], answer: 'Adverb', explain: '"Loudly" describes how Leo cheered, modifying the verb.', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'adverb', prompt: 'In "Please speak softly inside the museum", what part of speech is "softly"?', choices: ['Adverb', 'Noun', 'Pronoun', 'Verb'], answer: 'Adverb', explain: '"Softly" tells how to speak, so it is an adverb.', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'pronoun', prompt: 'In "We painted a giant mural for the hallway", what part of speech is "We"?', choices: ['Pronoun', 'Verb', 'Adjective', 'Adverb'], answer: 'Pronoun', explain: '"We" takes the place of a group of names.', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'pronoun', prompt: 'In "Elena found the lost key and gave it to Mom", what part of speech is "it"?', choices: ['Noun', 'Pronoun', 'Verb', 'Adjective'], answer: 'Pronoun', explain: '"It" replaces the noun "key", so it is a pronoun.', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'pronoun', prompt: 'In "She won first place in the spelling bee", what part of speech is "She"?', choices: ['Pronoun', 'Adjective', 'Verb', 'Conjunction'], answer: 'Pronoun', explain: '"She" stands in for a girl’s name.', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'conjunction', prompt: 'In "I packed apples and carrots for lunch", what part of speech is "and"?', choices: ['Conjunction', 'Verb', 'Noun', 'Adjective'], answer: 'Conjunction', explain: '"And" is a conjunction that joins two words together.', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'conjunction', prompt: 'In "We wanted to swim, but the water was icy", what part of speech is "but"?', choices: ['Pronoun', 'Conjunction', 'Adverb', 'Noun'], answer: 'Conjunction', explain: '"But" connects two contrasting ideas as a conjunction.', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'conjunction', prompt: 'In "Would you like pancakes or waffles today?", what part of speech is "or"?', choices: ['Conjunction', 'Verb', 'Adjective', 'Pronoun'], answer: 'Conjunction', explain: '"Or" is a conjunction that joins two choices.', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'plural', prompt: 'Which word is the correct plural form of "fox"?', choices: ['Foxes', 'Foxs', 'Foxies', 'Foxen'], answer: 'Foxes', explain: 'Nouns ending in "x" add "-es" to become plural.', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'plural', prompt: 'Which word is the correct plural form of "child"?', choices: ['Childs', 'Children', 'Childes', 'Childrens'], answer: 'Children', explain: '"Child" has an irregular plural form: "children".', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'plural', prompt: 'Which word is the correct plural form of "puppy"?', choices: ['Puppys', 'Puppies', 'Puppyes', 'Puppes'], answer: 'Puppies', explain: 'Change the "y" after a consonant to "i" and add "-es": puppies.', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'past tense', prompt: 'Which word is the correct past tense of "go"?', choices: ['Goed', 'Went', 'Going', 'Goes'], answer: 'Went', explain: '"Go" is an irregular verb whose past tense is "went".', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'past tense', prompt: 'Which word is the correct past tense of "catch"?', choices: ['Catched', 'Caught', 'Catching', 'Catches'], answer: 'Caught', explain: '"Catch" is an irregular verb whose past tense is "caught".', standard: 'L.3.1', source: 'arcade-original' },
    { grade: 3, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'past tense', prompt: 'In "Yesterday, Noah baked a banana bread", which word is the past-tense verb?', choices: ['Yesterday', 'Noah', 'baked', 'bread'], answer: 'baked', explain: '"Baked" ends in "-ed" and shows an action that already happened.', standard: 'L.3.1', source: 'arcade-original' },

    // Grade 3 Expansion — Prefixes & Suffixes (+21 -> 30 Grade 3 total)
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'unlock', prompt: 'What does "unlock" mean?', choices: ['Open a lock', 'Lock again', 'Before locking', 'Lock tightly'], answer: 'Open a lock', explain: 'The prefix "un-" reverses the action of locking.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'unfair', prompt: 'What does "unfair" mean?', choices: ['Not fair', 'Very fair', 'Fair again', 'Before fair'], answer: 'Not fair', explain: 'The prefix "un-" means not, so unfair means not fair.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'rewrite', prompt: 'What does "rewrite" mean?', choices: ['Write again', 'Stop writing', 'Write wrong', 'Write quickly'], answer: 'Write again', explain: 'The prefix "re-" means again, so rewrite means write again.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'replay', prompt: 'What does "replay" mean?', choices: ['Play again', 'Never play', 'Play before', 'Play quietly'], answer: 'Play again', explain: 'The prefix "re-" means again.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'dishonest', prompt: 'What does "dishonest" mean?', choices: ['Not honest', 'Very honest', 'Honest again', 'One who is honest'], answer: 'Not honest', explain: 'The prefix "dis-" means not or opposite of.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'disappear', prompt: 'What does "disappear" mean?', choices: ['Stop being seen', 'Appear again', 'Appear early', 'Appear brightly'], answer: 'Stop being seen', explain: 'The prefix "dis-" reverses "appear", meaning to vanish from sight.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'preheat', prompt: 'What does "preheat" mean in a recipe?', choices: ['Heat before baking', 'Heat too much', 'Cool down', 'Heat again'], answer: 'Heat before baking', explain: 'The prefix "pre-" means before, so preheat means heat ahead of time.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'preschool', prompt: 'What does "preschool" mean?', choices: ['School before kindergarten', 'School after high school', 'No school at all', 'Going to school again'], answer: 'School before kindergarten', explain: 'The prefix "pre-" means before.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'misspell', prompt: 'What does "misspell" mean?', choices: ['Spell wrongly', 'Spell again', 'Spell before', 'Spell neatly'], answer: 'Spell wrongly', explain: 'The prefix "mis-" means wrongly or badly.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'misplace', prompt: 'What does "misplace" mean?', choices: ['Put in the wrong spot', 'Put away neatly', 'Place again', 'Place before'], answer: 'Put in the wrong spot', explain: 'The prefix "mis-" means wrongly, so misplace means lose by putting in the wrong spot.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'helpful', prompt: 'What does "helpful" mean?', choices: ['Full of help', 'Without help', 'Help again', 'Before help'], answer: 'Full of help', explain: 'The suffix "-ful" means full of.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'colorful', prompt: 'What does "colorful" mean?', choices: ['Full of color', 'Without color', 'One color only', 'Color again'], answer: 'Full of color', explain: 'The suffix "-ful" means full of, so colorful means full of bright colors.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'harmless', prompt: 'What does "harmless" mean?', choices: ['Without harm', 'Full of harm', 'Harm again', 'Able to harm'], answer: 'Without harm', explain: 'The suffix "-less" means without, so harmless means safe.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'spotless', prompt: 'What does "spotless" mean?', choices: ['Without any spots', 'Covered in spots', 'Full of paint', 'Before spotting'], answer: 'Without any spots', explain: 'The suffix "-less" means without, so spotless means super clean.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'quickly', prompt: 'What does the suffix "-ly" mean in "quickly"?', choices: ['In a quick way', 'Not quick', 'Quick again', 'Without speed'], answer: 'In a quick way', explain: 'The suffix "-ly" means "in a certain way".', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'bravely', prompt: 'What does "bravely" mean?', choices: ['In a brave way', 'Without bravery', 'Not brave', 'Before being brave'], answer: 'In a brave way', explain: 'Adding "-ly" to "brave" means acting in a brave way.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'teacher', prompt: 'What does "teacher" mean?', choices: ['One who teaches', 'Without teaching', 'Teach again', 'Full of teaching'], answer: 'One who teaches', explain: 'The suffix "-er" can mean a person who does an action.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'tallest', prompt: 'What does the suffix "-est" mean in "tallest"?', choices: ['The most tall', 'Not tall', 'Tall again', 'A little tall'], answer: 'The most tall', explain: 'The suffix "-est" compares three or more things and means "the most".', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'fastest', prompt: 'What does "fastest" mean?', choices: ['The most fast', 'Very slow', 'Fast before', 'Without speed'], answer: 'The most fast', explain: 'The suffix "-est" means "the most" when comparing.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'washable', prompt: 'What does "washable" mean?', choices: ['Able to be washed', 'Never washed', 'Wash again', 'Without washing'], answer: 'Able to be washed', explain: 'The suffix "-able" means able to be.', standard: 'L.3.4', source: 'arcade-original' },
    { grade: 3, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'happiness', prompt: 'What does "happiness" mean?', choices: ['The state of being happy', 'Not feeling happy', 'Being happy again', 'Without any joy'], answer: 'The state of being happy', explain: 'The suffix "-ness" means the state or quality of being.', standard: 'L.3.4', source: 'arcade-original' },

    // Grade 4 Expansion — Context Clues (+11 -> 20 Grade 4 total)
    { grade: 4, mode: 'context', category: 'CONTEXT CLUES', key: 'navigate', prompt: 'Captain Ruiz used a compass and star chart to navigate the ship across the foggy bay. What does "navigate" mean?', choices: ['Plan and steer a route', 'Drop an anchor', 'Paint the deck', 'Repair a sail'], answer: 'Plan and steer a route', explain: 'Using a compass and star chart helps a captain steer along a route.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'context', category: 'CONTEXT CLUES', key: 'habitat', prompt: 'Wetlands provide a safe habitat where frogs, herons, and turtles find food and shelter. What does "habitat" mean?', choices: ['Natural home environment', 'Deep winter storm', 'Wooden bridge', 'Loud chorus'], answer: 'Natural home environment', explain: 'A place where animals find food and shelter is their habitat.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'context', category: 'CONTEXT CLUES', key: 'migrate', prompt: 'Every autumn, monarch butterflies migrate thousands of miles south to warmer forests. What does "migrate" mean?', choices: ['Hide underground', 'Travel seasonally to another region', 'Change bright colors', 'Build tiny nests'], answer: 'Travel seasonally to another region', explain: 'Flying south every autumn for warmth describes seasonal migration.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'context', category: 'CONTEXT CLUES', key: 'brittle', prompt: 'The dried autumn leaf was so brittle that it snapped into tiny crumbs when Maya touched it. What does "brittle" mean?', choices: ['Soft and rubbery', 'Hard yet easily snapped', 'Soaking wet', 'Heavy like iron'], answer: 'Hard yet easily snapped', explain: 'Snapping into crumbs at a light touch shows the leaf is brittle.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'context', category: 'CONTEXT CLUES', key: 'persuade', prompt: 'Devon wrote a letter with three strong reasons to persuade the principal to add a chess club. What does "persuade" mean?', choices: ['Convince someone to agree', 'Ignore a rule', 'Forget a plan', 'Interrupt a speech'], answer: 'Convince someone to agree', explain: 'Giving strong reasons to get support is trying to persuade.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'context', category: 'CONTEXT CLUES', key: 'descend', prompt: 'After reaching the snowy peak, the hikers began to descend back toward the valley camp. What does "descend" mean?', choices: ['Move downward', 'Climb higher', 'Set up tents', 'Freeze solid'], answer: 'Move downward', explain: 'Heading from the peak back to the valley means going downward.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'context', category: 'CONTEXT CLUES', key: 'swiftly', prompt: 'The hawk swooped swiftly from the pine tree and caught the field mouse in an instant. What does "swiftly" mean?', choices: ['Very slowly', 'With great speed', 'Without sound', 'In wide circles'], answer: 'With great speed', explain: 'Catching the mouse in an instant shows the hawk moved with great speed.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'context', category: 'CONTEXT CLUES', key: 'cautiously', prompt: 'Nora stepped cautiously over the wet stones so she would not slip into the creek. What does "cautiously" mean?', choices: ['Carefully to avoid danger', 'Quickly without looking', 'Loudly and playfully', 'In a sleepy way'], answer: 'Carefully to avoid danger', explain: 'Trying not to slip on wet stones requires moving carefully.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'context', category: 'CONTEXT CLUES', key: 'flourish', prompt: 'With plenty of sunshine, rich soil, and regular rain, the tomato plants began to flourish. What does "flourish" mean?', choices: ['Wilt and dry out', 'Grow strong and healthy', 'Freeze overnight', 'Turn completely white'], answer: 'Grow strong and healthy', explain: 'Sunshine, rich soil, and rain help plants grow strong and healthy.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'context', category: 'CONTEXT CLUES', key: 'ancient', prompt: 'Archaeologists uncovered ancient clay pottery buried beneath the sand for thousands of years. What does "ancient" mean?', choices: ['Brand new', 'Very old from long ago', 'Brightly painted', 'Made of plastic'], answer: 'Very old from long ago', explain: 'Being buried for thousands of years shows the pottery is very old.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'context', category: 'CONTEXT CLUES', key: 'predict', prompt: 'By watching the dark clouds and dropping temperature, the weather reporter could predict snow. What does "predict" mean?', choices: ['Tell what will happen next', 'Stop the wind', 'Measure a puddle', 'Remember last week'], answer: 'Tell what will happen next', explain: 'Using clues like dark clouds and cold air helps forecast what comes next.', standard: 'L.4.4', source: 'arcade-original' },

    // Grade 5 Expansion — Context Clues (+11 -> 20 Grade 5 total)
    { grade: 5, mode: 'context', category: 'CONTEXT CLUES', key: 'eloquent', prompt: 'Her eloquent speech moved the entire auditorium with clear, powerful words. What does "eloquent" mean?', choices: ['Fluent and persuasive in speech', 'Quiet and mumbled', 'Short and rushed', 'Confusing and unclear'], answer: 'Fluent and persuasive in speech', explain: 'Moving an audience with clear, powerful words shows eloquence.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'context', category: 'CONTEXT CLUES', key: 'meticulous', prompt: 'The watchmaker was meticulous, checking every tiny gear twice under a bright lamp. What does "meticulous" mean?', choices: ['Careless and hasty', 'Extremely careful with details', 'Unwilling to help', 'Easily distracted'], answer: 'Extremely careful with details', explain: 'Double-checking every tiny gear shows extreme attention to detail.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'context', category: 'CONTEXT CLUES', key: 'skeptical', prompt: 'Amara felt skeptical when her friend claimed to have seen a real dragon at the park. What does "skeptical" mean?', choices: ['Doubtful and questioning', 'Immediately convinced', 'Very sleepy', 'Deeply grateful'], answer: 'Doubtful and questioning', explain: 'A claim about a real dragon naturally makes someone doubtful.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'context', category: 'CONTEXT CLUES', key: 'innovative', prompt: 'The students built an innovative solar oven from pizza boxes that baked cookies in minutes. What does "innovative" mean?', choices: ['Old-fashioned', 'Creative and original', 'Too heavy to carry', 'Completely broken'], answer: 'Creative and original', explain: 'Turning pizza boxes into a fast solar oven is a creative new idea.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'context', category: 'CONTEXT CLUES', key: 'hypothesize', prompt: 'Before running the experiment, the young scientists hypothesize which soil will drain fastest. What does "hypothesize" mean?', choices: ['Clean the lab tables', 'Form a testable explanation', 'Throw away the notes', 'Copy the final chart'], answer: 'Form a testable explanation', explain: 'Scientists make an educated, testable guess before testing it.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'context', category: 'CONTEXT CLUES', key: 'reluctant', prompt: 'Leo was reluctant to jump off the high diving board and stepped back twice before trying. What does "reluctant" mean?', choices: ['Eager and excited', 'Unwilling or hesitant', 'Certain to win', 'Very careless'], answer: 'Unwilling or hesitant', explain: 'Stepping back twice shows Leo was hesitant to jump.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'context', category: 'CONTEXT CLUES', key: 'substantial', prompt: 'After months of fundraisers, the fifth graders raised a substantial sum for the animal shelter. What does "substantial" mean?', choices: ['Large and meaningful', 'Tiny and unnoticed', 'Borrowed', 'Imaginary'], answer: 'Large and meaningful', explain: 'Months of fundraising produce a large, significant amount.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'context', category: 'CONTEXT CLUES', key: 'plummet', prompt: 'When the cold front arrived overnight, the mountain temperature began to plummet below freezing. What does "plummet" mean?', choices: ['Rise gently', 'Drop steeply and quickly', 'Stay exactly level', 'Glow brightly'], answer: 'Drop steeply and quickly', explain: 'A sudden cold front causes temperatures to fall sharply.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'context', category: 'CONTEXT CLUES', key: 'scrutinize', prompt: 'The detective used a magnifier to scrutinize the muddy footprint for any hidden clues. What does "scrutinize" mean?', choices: ['Glance away', 'Examine very closely', 'Wash clean', 'Cover with leaves'], answer: 'Examine very closely', explain: 'Using a magnifier to search for hidden clues means inspecting closely.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'context', category: 'CONTEXT CLUES', key: 'adversity', prompt: 'Despite facing adversity from a broken arm, Elena learned to paint with her other hand. What does "adversity" mean?', choices: ['Hardship or difficulty', 'A surprise prize', 'Calm weather', 'Extra free time'], answer: 'Hardship or difficulty', explain: 'Dealing with a broken arm is a difficult challenge or hardship.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'context', category: 'CONTEXT CLUES', key: 'unanimous', prompt: 'Every single student voted yes, making the decision to adopt a class turtle unanimous. What does "unanimous" mean?', choices: ['Split down the middle', 'Agreed upon by everyone', 'Canceled early', 'Kept secret'], answer: 'Agreed upon by everyone', explain: 'When every single person votes yes, the decision is unanimous.', standard: 'L.5.4', source: 'arcade-original' },

    // Grade 4 Expansion — Synonyms & Antonyms (+11 -> 20 Grade 4 total: 10 SYNONYMS, 10 ANTONYMS)
    { grade: 4, mode: 'synonyms', category: 'SYNONYMS', key: 'cautious', prompt: 'Which word is a SYNONYM for "cautious"?', choices: ['Careful', 'Reckless', 'Noisy', 'Hasty'], answer: 'Careful', explain: 'Cautious and careful both mean taking care to avoid mistakes.', standard: 'L.4.5', source: 'arcade-original' },
    { grade: 4, mode: 'synonyms', category: 'SYNONYMS', key: 'fortunate', prompt: 'Which word is a SYNONYM for "fortunate"?', choices: ['Unlucky', 'Lucky', 'Worn', 'Gloomy'], answer: 'Lucky', explain: 'Fortunate and lucky both describe having good fortune.', standard: 'L.4.5', source: 'arcade-original' },
    { grade: 4, mode: 'synonyms', category: 'SYNONYMS', key: 'massive', prompt: 'Which word is a SYNONYM for "massive"?', choices: ['Tiny', 'Huge', 'Narrow', 'Light'], answer: 'Huge', explain: 'Massive and huge both mean extremely large.', standard: 'L.4.5', source: 'arcade-original' },
    { grade: 4, mode: 'synonyms', category: 'SYNONYMS', key: 'enraged', prompt: 'Which word is a SYNONYM for "enraged"?', choices: ['Calm', 'Furious', 'Polite', 'Sleepy'], answer: 'Furious', explain: 'Enraged and furious both mean extremely angry.', standard: 'L.4.5', source: 'arcade-original' },
    { grade: 4, mode: 'synonyms', category: 'SYNONYMS', key: 'disappear', prompt: 'Which word is a SYNONYM for "disappear"?', choices: ['Appear', 'Vanish', 'Remain', 'Return'], answer: 'Vanish', explain: 'Disappear and vanish both mean go out of sight.', standard: 'L.4.5', source: 'arcade-original' },
    { grade: 4, mode: 'synonyms', category: 'SYNONYMS', key: 'sturdy', prompt: 'Which word is a SYNONYM for "sturdy"?', choices: ['Fragile', 'Strong', 'Shaky', 'Hollow'], answer: 'Strong', explain: 'Sturdy and strong both describe something solidly built.', standard: 'L.4.5', source: 'arcade-original' },
    { grade: 4, mode: 'synonyms', category: 'ANTONYMS', key: 'generous', prompt: 'Which word is an ANTONYM of "generous"?', choices: ['Kind', 'Selfish', 'Helpful', 'Giving'], answer: 'Selfish', explain: 'Generous means willing to share; selfish means keeping everything.', standard: 'L.4.5', source: 'arcade-original' },
    { grade: 4, mode: 'synonyms', category: 'ANTONYMS', key: 'frequent', prompt: 'Which word is an ANTONYM of "frequent"?', choices: ['Common', 'Regular', 'Rare', 'Steady'], answer: 'Rare', explain: 'Frequent means happening often; rare means happening seldom.', standard: 'L.4.5', source: 'arcade-original' },
    { grade: 4, mode: 'synonyms', category: 'ANTONYMS', key: 'exterior', prompt: 'Which word is an ANTONYM of "exterior"?', choices: ['Outside', 'Surface', 'Interior', 'Border'], answer: 'Interior', explain: 'Exterior is the outside; interior is the inside.', standard: 'L.4.5', source: 'arcade-original' },
    { grade: 4, mode: 'synonyms', category: 'ANTONYMS', key: 'ascend', prompt: 'Which word is an ANTONYM of "ascend"?', choices: ['Climb', 'Rise', 'Descend', 'Soar'], answer: 'Descend', explain: 'Ascend means go up; descend means go down.', standard: 'L.4.5', source: 'arcade-original' },
    { grade: 4, mode: 'synonyms', category: 'ANTONYMS', key: 'artificial', prompt: 'Which word is an ANTONYM of "natural"?', choices: ['Artificial', 'Wild', 'Organic', 'Real'], answer: 'Artificial', explain: 'Natural comes from nature; artificial is human-made.', standard: 'L.4.5', source: 'arcade-original' },

    // Grade 5 Expansion — Synonyms & Antonyms (+11 -> 20 Grade 5 total: 10 SYNONYMS, 10 ANTONYMS)
    { grade: 5, mode: 'synonyms', category: 'SYNONYMS', key: 'accurate', prompt: 'Which word is a SYNONYM for "accurate"?', choices: ['Exact', 'Wrong', 'Vague', 'Rough'], answer: 'Exact', explain: 'Accurate and exact both mean free from error.', standard: 'L.5.5', source: 'arcade-original' },
    { grade: 5, mode: 'synonyms', category: 'SYNONYMS', key: 'hesitant', prompt: 'Which word is a SYNONYM for "hesitant"?', choices: ['Eager', 'Reluctant', 'Certain', 'Bold'], answer: 'Reluctant', explain: 'Hesitant and reluctant both mean unsure or holding back.', standard: 'L.5.5', source: 'arcade-original' },
    { grade: 5, mode: 'synonyms', category: 'SYNONYMS', key: 'persevere', prompt: 'Which word is a SYNONYM for "persevere"?', choices: ['Quit', 'Persist', 'Pause', 'Forget'], answer: 'Persist', explain: 'Persevere and persist both mean keep going despite obstacles.', standard: 'L.5.5', source: 'arcade-original' },
    { grade: 5, mode: 'synonyms', category: 'SYNONYMS', key: 'detailed', prompt: 'Which word is a SYNONYM for "detailed"?', choices: ['Plain', 'Brief', 'Elaborate', 'Simple'], answer: 'Elaborate', explain: 'Detailed and elaborate both describe rich, thorough work.', standard: 'L.5.5', source: 'arcade-original' },
    { grade: 5, mode: 'synonyms', category: 'SYNONYMS', key: 'significant', prompt: 'Which word is a SYNONYM for "significant"?', choices: ['Important', 'Trivial', 'Minor', 'Unnoticed'], answer: 'Important', explain: 'Significant and important both mean having great meaning or value.', standard: 'L.5.5', source: 'arcade-original' },
    { grade: 5, mode: 'synonyms', category: 'ANTONYMS', key: 'optimistic', prompt: 'Which word is an ANTONYM of "optimistic"?', choices: ['Hopeful', 'Pessimistic', 'Cheerful', 'Confident'], answer: 'Pessimistic', explain: 'Optimistic expects good outcomes; pessimistic expects bad ones.', standard: 'L.5.5', source: 'arcade-original' },
    { grade: 5, mode: 'synonyms', category: 'ANTONYMS', key: 'mandatory', prompt: 'Which word is an ANTONYM of "mandatory"?', choices: ['Required', 'Optional', 'Strict', 'Necessary'], answer: 'Optional', explain: 'Mandatory means required; optional means up to choice.', standard: 'L.5.5', source: 'arcade-original' },
    { grade: 5, mode: 'synonyms', category: 'ANTONYMS', key: 'durable', prompt: 'Which word is an ANTONYM of "fragile"?', choices: ['Delicate', 'Brittle', 'Durable', 'Weak'], answer: 'Durable', explain: 'Fragile breaks easily; durable lasts through heavy wear.', standard: 'L.5.5', source: 'arcade-original' },
    { grade: 5, mode: 'synonyms', category: 'ANTONYMS', key: 'vivid', prompt: 'Which word is an ANTONYM of "vivid"?', choices: ['Bright', 'Vibrant', 'Dull', 'Clear'], answer: 'Dull', explain: 'Vivid means bright and lively; dull means faded or plain.', standard: 'L.5.5', source: 'arcade-original' },
    { grade: 5, mode: 'synonyms', category: 'ANTONYMS', key: 'hostile', prompt: 'Which word is an ANTONYM of "hostile"?', choices: ['Fierce', 'Unkind', 'Friendly', 'Harsh'], answer: 'Friendly', explain: 'Hostile means unfriendly or aggressive; friendly is the opposite.', standard: 'L.5.5', source: 'arcade-original' },
    { grade: 5, mode: 'synonyms', category: 'ANTONYMS', key: 'barren', prompt: 'Which word is an ANTONYM of "fertile"?', choices: ['Barren', 'Lush', 'Rich', 'Blooming'], answer: 'Barren', explain: 'Fertile land grows abundant crops; barren land cannot support growth.', standard: 'L.5.5', source: 'arcade-original' },

    // Grade 4 Expansion — Parts of Speech & Grammar (+11 -> 20 Grade 4 total)
    { grade: 4, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'progressive verb', prompt: 'In "The dolphins were leaping beside the ferry", what verb tense is "were leaping"?', choices: ['Past progressive', 'Present progressive', 'Future progressive', 'Simple past'], answer: 'Past progressive', explain: '"Were" + "-ing" shows an ongoing action in the past (past progressive).', standard: 'L.4.1', source: 'arcade-original' },
    { grade: 4, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'progressive verb', prompt: 'In "Maya is designing a solar car right now", what verb tense is "is designing"?', choices: ['Past progressive', 'Present progressive', 'Future progressive', 'Simple future'], answer: 'Present progressive', explain: '"Is" + "-ing" shows an action happening right now (present progressive).', standard: 'L.4.1', source: 'arcade-original' },
    { grade: 4, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'progressive verb', prompt: 'In "Tomorrow we will be hiking up the canyon", what verb tense is "will be hiking"?', choices: ['Simple present', 'Past progressive', 'Future progressive', 'Present progressive'], answer: 'Future progressive', explain: '"Will be" + "-ing" shows an ongoing action in the future (future progressive).', standard: 'L.4.1', source: 'arcade-original' },
    { grade: 4, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'modal auxiliary', prompt: 'In "You must wear a helmet when riding a bike", what kind of verb is "must"?', choices: ['Modal auxiliary', 'Action verb', 'Proper noun', 'Relative adverb'], answer: 'Modal auxiliary', explain: '"Must" is a modal auxiliary verb that expresses necessity.', standard: 'L.4.1', source: 'arcade-original' },
    { grade: 4, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'modal auxiliary', prompt: 'In "Could we visit the planetarium this weekend?", which word is the modal auxiliary?', choices: ['Could', 'visit', 'planetarium', 'weekend'], answer: 'Could', explain: '"Could" is a modal auxiliary verb used to ask permission or show possibility.', standard: 'L.4.1', source: 'arcade-original' },
    { grade: 4, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'modal auxiliary', prompt: 'In "Students should check their work before turning it in", what does the modal "should" show?', choices: ['Past time', 'Advice or duty', 'Physical action', 'Location'], answer: 'Advice or duty', explain: 'The modal auxiliary "should" expresses helpful advice or responsibility.', standard: 'L.4.1', source: 'arcade-original' },
    { grade: 4, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'relative pronoun', prompt: 'In "The scientist who discovered the comet gave a talk", what is "who"?', choices: ['Relative pronoun', 'Preposition', 'Adjective', 'Interjection'], answer: 'Relative pronoun', explain: '"Who" introduces a clause describing "scientist", acting as a relative pronoun.', standard: 'L.4.1', source: 'arcade-original' },
    { grade: 4, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'relative pronoun', prompt: 'In "I borrowed the book that won the Newbery Medal", what is "that"?', choices: ['Verb', 'Relative pronoun', 'Adverb', 'Interjection'], answer: 'Relative pronoun', explain: '"That" connects the clause "won the Newbery Medal" to the noun "book".', standard: 'L.4.1', source: 'arcade-original' },
    { grade: 4, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'relative adverb', prompt: 'In "We visited the town where my grandmother grew up", what is "where"?', choices: ['Relative adverb', 'Modal verb', 'Proper noun', 'Interjection'], answer: 'Relative adverb', explain: '"Where" is a relative adverb introducing a clause about a place.', standard: 'L.4.1', source: 'arcade-original' },
    { grade: 4, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'relative adverb', prompt: 'In "Do you remember the afternoon when the eclipse happened?", what is "when"?', choices: ['Preposition', 'Adjective', 'Relative adverb', 'Noun'], answer: 'Relative adverb', explain: '"When" is a relative adverb introducing a clause about time.', standard: 'L.4.1', source: 'arcade-original' },
    { grade: 4, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'prepositional phrase', prompt: 'In "The red kite soared above the tall eucalyptus trees", which is the prepositional phrase?', choices: ['The red kite soared', 'soared above the', 'above the tall eucalyptus trees', 'kite soared above'], answer: 'above the tall eucalyptus trees', explain: 'A prepositional phrase begins with a preposition ("above") and ends with its object ("trees").', standard: 'L.4.1', source: 'arcade-original' },

    // Grade 5 Expansion — Parts of Speech & Grammar (+11 -> 20 Grade 5 total)
    { grade: 5, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'correlative conjunction', prompt: 'In "Either Mia or Devon will present the volcano model", what are "Either...or"?', choices: ['Correlative conjunctions', 'Relative pronouns', 'Modal auxiliaries', 'Prepositions'], answer: 'Correlative conjunctions', explain: '"Either...or" work together as a pair of correlative conjunctions.', standard: 'L.5.1', source: 'arcade-original' },
    { grade: 5, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'correlative conjunction', prompt: 'In "Neither the rain nor the wind stopped the parade", what are "Neither...nor"?', choices: ['Interjection phrases', 'Correlative conjunctions', 'Modal helping verbs', 'Time or place adverbs'], answer: 'Correlative conjunctions', explain: '"Neither...nor" are paired correlative conjunctions linking two subjects.', standard: 'L.5.1', source: 'arcade-original' },
    { grade: 5, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'correlative conjunction', prompt: 'In "Both the orchestra and the choir performed tonight", what are "Both...and"?', choices: ['Simple prepositions', 'Personal pronouns', 'Correlative conjunctions', 'Descriptive adjectives'], answer: 'Correlative conjunctions', explain: '"Both...and" join two equal parts as correlative conjunctions.', standard: 'L.5.1', source: 'arcade-original' },
    { grade: 5, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'subordinating conjunction', prompt: 'In "We stayed indoors until the lightning passed", what is "until"?', choices: ['Subordinating conjunction', 'Interjection word', 'Personal pronoun', 'Modal verb phrase'], answer: 'Subordinating conjunction', explain: '"Until" joins the dependent clause "until the lightning passed" to the main clause.', standard: 'L.5.1', source: 'arcade-original' },
    { grade: 5, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'subordinating conjunction', prompt: 'In "Unless we water the seedlings, they will wilt", what is "Unless"?', choices: ['Common noun', 'Subordinating conjunction', 'Descriptive adjective', 'Interjection word'], answer: 'Subordinating conjunction', explain: '"Unless" introduces a dependent condition clause, making it a subordinating conjunction.', standard: 'L.5.1', source: 'arcade-original' },
    { grade: 5, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'interjection', prompt: 'In "Yikes! That skateboard nearly hit the mailbox!", what part of speech is "Yikes"?', choices: ['Interjection', 'Conjunction', 'Preposition', 'Adverb'], answer: 'Interjection', explain: '"Yikes!" expresses sudden alarm or surprise, so it is an interjection.', standard: 'L.5.1', source: 'arcade-original' },
    { grade: 5, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'interjection', prompt: 'In "Bravo, you solved the hardest riddle in the book!", what is "Bravo"?', choices: ['Verb', 'Interjection', 'Preposition', 'Pronoun'], answer: 'Interjection', explain: '"Bravo" is an interjection expressing praise or excitement.', standard: 'L.5.1', source: 'arcade-original' },
    { grade: 5, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'perfect tense', prompt: 'In "She has finished three chapter books this month", what verb tense is "has finished"?', choices: ['Present perfect', 'Past perfect', 'Future perfect', 'Simple past'], answer: 'Present perfect', explain: '"Has" + past participle forms the present perfect tense.', standard: 'L.5.1', source: 'arcade-original' },
    { grade: 5, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'perfect tense', prompt: 'In "The train had departed before we reached the station", what verb tense is "had departed"?', choices: ['Present perfect', 'Past perfect', 'Future perfect', 'Present progressive'], answer: 'Past perfect', explain: '"Had" + past participle shows an action completed before another past event.', standard: 'L.5.1', source: 'arcade-original' },
    { grade: 5, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'perfect tense', prompt: 'In "By Friday, the class will have planted fifty trees", what verb tense is "will have planted"?', choices: ['Simple future', 'Present perfect', 'Future perfect', 'Past progressive'], answer: 'Future perfect', explain: '"Will have" + past participle shows an action finished by a future time.', standard: 'L.5.1', source: 'arcade-original' },
    { grade: 5, mode: 'grammar', category: 'PARTS OF SPEECH', key: 'complex modifier', prompt: 'In "Exhausted from the marathon, the runner smiled at the finish line", what does "Exhausted from the marathon" modify?', choices: ['the finish line', 'the runner', 'smiled', 'the marathon'], answer: 'the runner', explain: 'The opening participial phrase describes "the runner", who is exhausted.', standard: 'L.5.1', source: 'arcade-original' },

    // Grade 4 Expansion — Prefixes & Suffixes (+11 -> 20 Grade 4 total)
    { grade: 4, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'interstate', prompt: 'What does the prefix "inter-" mean in "interstate"?', choices: ['Between', 'Under', 'Without', 'Before'], answer: 'Between', explain: '"Inter-" means between or among; an interstate highway connects states.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'transport', prompt: 'What does the prefix "trans-" mean in "transport"?', choices: ['Under', 'Across', 'Again', 'Not'], answer: 'Across', explain: '"Trans-" means across; transport means carry across from place to place.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'antifreeze', prompt: 'What does the prefix "anti-" mean in "antifreeze"?', choices: ['With', 'Against', 'Before', 'Small'], answer: 'Against', explain: '"Anti-" means against; antifreeze works against freezing.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'autopilot', prompt: 'What does the prefix "auto-" mean in "autopilot"?', choices: ['Self', 'Far', 'Earth', 'Water'], answer: 'Self', explain: '"Auto-" means self; autopilot steers a plane by itself.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'nonfiction', prompt: 'What does "nonfiction" mean?', choices: ['Not made-up', 'Written again', 'Too long', 'Full of stories'], answer: 'Not made-up', explain: '"Non-" means not; nonfiction books share real facts rather than fiction.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'subway', prompt: 'What does "subway" mean using the prefix "sub-"?', choices: ['Path under the ground', 'Bridge over water', 'Road between cities', 'Tall tower'], answer: 'Path under the ground', explain: '"Sub-" means under, so a subway runs underground.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'celebration', prompt: 'What does the suffix "-tion" do in "celebration"?', choices: ['Turns a verb into a noun', 'Makes a word opposite', 'Means without', 'Shows past tense'], answer: 'Turns a verb into a noun', explain: 'Adding "-tion" turns the verb "celebrate" into the noun "celebration".', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'enjoyment', prompt: 'What does the suffix "-ment" mean in "enjoyment"?', choices: ['State or result of', 'Without', 'Before', 'Opposite of'], answer: 'State or result of', explain: '"-ment" forms a noun showing the state or result of enjoying.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'flexible', prompt: 'What does the suffix "-ible" mean in "flexible"?', choices: ['Not able', 'Able to be', 'One who does', 'Full of'], answer: 'Able to be', explain: '"-ible" means able to be, so flexible means able to bend.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'dangerous', prompt: 'What does the suffix "-ous" mean in "dangerous"?', choices: ['Without', 'Full of', 'Before', 'Again'], answer: 'Full of', explain: '"-ous" means full of; dangerous means full of danger.', standard: 'L.4.4', source: 'arcade-original' },
    { grade: 4, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'artist', prompt: 'What does the suffix "-ist" mean in "artist"?', choices: ['A person who practices', 'The state of being', 'Without having any', 'Able to be done'], answer: 'A person who practices', explain: '"-ist" names a person who creates or practices something, like art.', standard: 'L.4.4', source: 'arcade-original' },

    // Grade 5 Expansion — Prefixes & Suffixes (+11 -> 20 Grade 5 total)
    { grade: 5, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'biology', prompt: 'What does the suffix "-ology" mean in "biology"?', choices: ['The study of', 'Fear of', 'Written by', 'Instrument for'], answer: 'The study of', explain: '"-ology" means the study of; biology is the study of living things.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'periscope', prompt: 'What does the root "-scope" mean in "periscope"?', choices: ['Sound wave', 'Instrument for viewing', 'Heat gauge', 'Writing tool'], answer: 'Instrument for viewing', explain: '"-scope" means an instrument for looking or viewing.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'photograph', prompt: 'What does the root "-graph" mean in "photograph"?', choices: ['Written or drawn image', 'Loud voice', 'Distant star', 'Small measure'], answer: 'Written or drawn image', explain: '"-graph" means writing or drawing; a photograph is an image drawn with light.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'telegram', prompt: 'What does "tele-" mean in "telegram"?', choices: ['Close by', 'Far away', 'Underneath', 'Slowly'], answer: 'Far away', explain: '"Tele-" means far away; a telegram sends a message across a distance.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'biodiversity', prompt: 'What does "bio-" mean in "biodiversity"?', choices: ['Life', 'Rock', 'Weather', 'Time'], answer: 'Life', explain: '"Bio-" means life; biodiversity is the variety of living species.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'geography', prompt: 'What does "geo-" mean in "geography"?', choices: ['Space', 'Earth', 'Ocean', 'Wind'], answer: 'Earth', explain: '"Geo-" means Earth; geography maps Earth’s landforms and places.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'microchip', prompt: 'What does "micro-" mean in "microchip"?', choices: ['Extremely small', 'Extremely hot', 'Very loud', 'Very old'], answer: 'Extremely small', explain: '"Micro-" means very small; a microchip holds tiny electronic circuits.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'autobiography', prompt: 'What does "auto-" mean in "autobiography"?', choices: ['Another person', 'Self', 'Ancient', 'Against'], answer: 'Self', explain: '"Auto-" means self; an autobiography is a life story written by oneself.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'antibiotic', prompt: 'What does "anti-" mean in "antibiotic"?', choices: ['Toward', 'Against', 'Between', 'Across'], answer: 'Against', explain: '"Anti-" means against; an antibiotic fights against harmful bacteria.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'international', prompt: 'What does "inter-" mean in "international"?', choices: ['Inside one', 'Between or among', 'Below', 'After'], answer: 'Between or among', explain: '"Inter-" means between or among; international involves multiple nations.', standard: 'L.5.4', source: 'arcade-original' },
    { grade: 5, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'transparent', prompt: 'What does "trans-" mean in "transparent"?', choices: ['Across or through', 'Without', 'Against', 'Halfway'], answer: 'Across or through', explain: '"Trans-" means across or through; light passes through transparent glass.', standard: 'L.5.4', source: 'arcade-original' },

    // Pilot OER Batch (Princeton WordNet / Datamuse Lexicon)
    { grade: 3, mode: 'synonyms', category: 'SYNONYMS', key: 'tranquil', standard: 'L.3.5', source: 'princeton-wordnet', prompt: 'Which word is a SYNONYM for "tranquil"?', choices: ['Peaceful', 'Stormy', 'Noisy', 'Restless'], answer: 'Peaceful', explain: 'Tranquil and peaceful both describe a calm, quiet state.' },
    { grade: 3, mode: 'context', category: 'CONTEXT CLUES', key: 'morsel', standard: 'L.3.4', source: 'princeton-wordnet', prompt: 'The tiny mouse carried a single morsel of cheese back to its nest. What does "morsel" mean?', choices: ['A small piece of food', 'A heavy wooden crate', 'A loud squeak at night', 'A deep tunnel under dirt'], answer: 'A small piece of food', explain: 'A tiny mouse carrying cheese indicates a morsel is a small bite or piece of food.' },
    { grade: 3, mode: 'synonyms', category: 'ANTONYMS', key: 'scarce-oer', standard: 'L.3.5', source: 'datamuse-api', prompt: 'Which word is an ANTONYM of "plentiful"?', choices: ['Scarce', 'Abundant', 'Overflowing', 'Generous'], answer: 'Scarce', explain: 'Plentiful means having plenty; scarce means very rare or in short supply.' },
    { grade: 4, mode: 'context', category: 'CONTEXT CLUES', key: 'ponder', standard: 'L.4.4', source: 'princeton-wordnet', prompt: 'Elena sat quietly to ponder both clues before choosing her final answer. What does "ponder" mean?', choices: ['Think carefully about', 'Quickly forget about', 'Shout loudly across', 'Erase completely from'], answer: 'Think carefully about', explain: 'Sitting quietly with clues before answering shows ponder means to think carefully.' },
    { grade: 4, mode: 'synonyms', category: 'SYNONYMS', key: 'valiant', standard: 'L.4.5', source: 'princeton-wordnet', prompt: 'Which word is a SYNONYM for "valiant"?', choices: ['Courageous', 'Cowardly', 'Careless', 'Hesitant'], answer: 'Courageous', explain: 'Valiant and courageous both describe someone who shows bravery.' },
    { grade: 4, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'inspect', standard: 'L.4.4', source: 'datamuse-api', prompt: 'What does the Latin root "spect" mean in "inspect"?', choices: ['Look or examine', 'Listen or hear', 'Carry or lift', 'Write or draw'], answer: 'Look or examine', explain: 'The root "spect" means to look; inspecting means looking closely at something.' },
    { grade: 5, mode: 'context', category: 'CONTEXT CLUES', key: 'frugal', standard: 'L.5.4', source: 'princeton-wordnet', prompt: 'By repairing old tools and saving leftover supplies, the frugal workshop stayed under budget. What does "frugal" mean?', choices: ['Careful with money and resources', 'Wasteful with costly supplies', 'Eager to buy brand-new gear', 'Unaware of monthly expenses'], answer: 'Careful with money and resources', explain: 'Repairing tools and saving supplies shows frugal means avoiding waste.' },
    { grade: 5, mode: 'synonyms', category: 'ANTONYMS', key: 'lethargic', standard: 'L.5.5', source: 'datamuse-api', prompt: 'Which word is an ANTONYM of "lethargic"?', choices: ['Energetic', 'Sluggish', 'Drowsy', 'Weary'], answer: 'Energetic', explain: 'Lethargic means sluggish and low on energy; energetic is its opposite.' },
    { grade: 5, mode: 'affixes', category: 'PREFIXES & SUFFIXES', key: 'audible', standard: 'L.5.4', source: 'princeton-wordnet', prompt: 'What does the Latin root "aud" mean in "audible"?', choices: ['Hear or sound', 'Move or push', 'Light or glow', 'Time or clock'], answer: 'Hear or sound', explain: 'The root "aud" relates to hearing; audible means loud enough to be heard.' }
];

    const pickOne = (arr, rng) => global.ArcadeDB.templateUtils.pickOne(arr, rng);
    const shuffleCopy = (arr, rng) => global.ArcadeDB.templateUtils.shuffleCopy(arr, rng);

    const WORD_QUEST_TEMPLATES = [
        {
            id: 'wq_g3_prefix_meaning',
            grade: 3,
            mode: 'affixes',
            category: 'PREFIXES & SUFFIXES',
            standard: 'L.3.4',
            source: 'arcade-original',
            skillId: 'ela_vocabulary',
            slots: {
                items: [
                    { word: 'unlock', prefix: 'un-', meaning: 'open a lock', distractors: ['lock again', 'lock before', 'lock badly'] },
                    { word: 'reread', prefix: 're-', meaning: 'read again', distractors: ['not read', 'read before', 'stop reading'] },
                    { word: 'preview', prefix: 'pre-', meaning: 'view before', distractors: ['view again', 'not view', 'view slowly'] },
                    { word: 'unfair', prefix: 'un-', meaning: 'not fair', distractors: ['fair again', 'very fair', 'before fair'] },
                    { word: 'rebuild', prefix: 're-', meaning: 'build again', distractors: ['not build', 'build under', 'build badly'] },
                    { word: 'preheat', prefix: 'pre-', meaning: 'heat before', distractors: ['heat again', 'cool down', 'not heat'] },
                    { word: 'untie', prefix: 'un-', meaning: 'undo a knot', distractors: ['tie again', 'tie before', 'tie tightly'] },
                    { word: 'replay', prefix: 're-', meaning: 'play again', distractors: ['never play', 'play before', 'stop playing'] }
                ]
            },
            expand(rng) {
                const it = pickOne(this.slots.items, rng);
                const choices = shuffleCopy([it.meaning, ...it.distractors], rng);
                const explain = `The prefix "${it.prefix}" gives "${it.word}" the meaning "${it.meaning}".`;
                return {
                    id: `${this.id}:${it.word}`,
                    templateId: this.id,
                    grade: this.grade,
                    mode: this.mode,
                    category: this.category,
                    key: it.word,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `Using the prefix "${it.prefix}", what does "${it.word}" mean?`,
                    choices,
                    answer: it.meaning,
                    explain,
                    explanation: explain
                };
            }
        },
        {
            id: 'wq_g3_parts_of_speech',
            grade: 3,
            mode: 'grammar',
            category: 'PARTS OF SPEECH',
            standard: 'L.3.1',
            source: 'arcade-original',
            skillId: 'ela_grammar',
            slots: {
                sentences: [
                    { sentence: 'The bright comet streaked across the sky.', target: 'bright', answer: 'Adjective', explain: '"bright" describes the noun "comet", so it is an adjective.' },
                    { sentence: 'Three dolphins leaped over the warm waves.', target: 'leaped', answer: 'Verb', explain: '"leaped" shows an action, so it is a verb.' },
                    { sentence: 'A quiet owl perched on the oak branch.', target: 'branch', answer: 'Noun', explain: '"branch" names a thing, so it is a noun.' },
                    { sentence: 'Maya painted a colorful mural at school.', target: 'colorful', answer: 'Adjective', explain: '"colorful" describes the noun "mural", so it is an adjective.' },
                    { sentence: 'The train rumbled through the rocky tunnel.', target: 'rumbled', answer: 'Verb', explain: '"rumbled" tells what the train did, so it is a verb.' },
                    { sentence: 'Our class planted sunflowers near the fence.', target: 'sunflowers', answer: 'Noun', explain: '"sunflowers" names living things, so it is a noun.' }
                ]
            },
            expand(rng) {
                const it = pickOne(this.slots.sentences, rng);
                const choices = shuffleCopy(['Noun', 'Verb', 'Adjective', 'Adverb'], rng);
                return {
                    id: `${this.id}:${it.target}`,
                    templateId: this.id,
                    grade: this.grade,
                    mode: this.mode,
                    category: this.category,
                    key: `pos_${it.target}`,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `In "${it.sentence}", what part of speech is "${it.target}"?`,
                    choices,
                    answer: it.answer,
                    explain: it.explain,
                    explanation: it.explain
                };
            }
        },
        {
            id: 'wq_g3_synonym_antonym',
            grade: 3,
            mode: 'synonyms',
            category: 'SYNONYMS',
            standard: 'L.3.5',
            source: 'arcade-original',
            skillId: 'ela_vocabulary',
            slots: {
                pairs: [
                    { kind: 'SYNONYM', word: 'rapid', answer: 'Swift', distractors: ['Sluggish', 'Damp', 'Heavy'] },
                    { kind: 'SYNONYM', word: 'chilly', answer: 'Cold', distractors: ['Warm', 'Loud', 'Flat'] },
                    { kind: 'ANTONYM', word: 'polite', answer: 'Rude', distractors: ['Kind', 'Calm', 'Neat'] },
                    { kind: 'ANTONYM', word: 'shallow', answer: 'Deep', distractors: ['Wide', 'Clear', 'Smooth'] },
                    { kind: 'SYNONYM', word: 'gleaming', answer: 'Shiny', distractors: ['Dusty', 'Soft', 'Narrow'] },
                    { kind: 'ANTONYM', word: 'timid', answer: 'Bold', distractors: ['Shy', 'Quiet', 'Small'] }
                ]
            },
            expand(rng) {
                const it = pickOne(this.slots.pairs, rng);
                const choices = shuffleCopy([it.answer, ...it.distractors], rng);
                const rel = it.kind === 'SYNONYM' ? 'same meaning' : 'opposite meaning';
                const explain = `"${it.answer}" has the ${rel} as "${it.word}".`;
                return {
                    id: `${this.id}:${it.kind.toLowerCase()}_${it.word}`,
                    templateId: this.id,
                    grade: this.grade,
                    mode: this.mode,
                    category: it.kind === 'SYNONYM' ? 'SYNONYMS' : 'ANTONYMS',
                    key: `${it.kind.toLowerCase()}_${it.word}`,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `Which word is a ${it.kind} (${rel}) for "${it.word}"?`,
                    choices,
                    answer: it.answer,
                    explain,
                    explanation: explain
                };
            }
        },
        {
            id: 'wq_g4_affix_root',
            grade: 4,
            mode: 'affixes',
            category: 'PREFIXES & SUFFIXES',
            standard: 'L.4.4',
            source: 'arcade-original',
            skillId: 'ela_vocabulary',
            slots: {
                items: [
                    { word: 'portable', part: 'port', meaning: 'carry', distractors: ['write', 'see', 'hear'] },
                    { word: 'telegraph', part: 'graph', meaning: 'write or draw', distractors: ['listen or hear', 'move or push', 'count or weigh'] },
                    { word: 'spectator', part: 'spect', meaning: 'look or watch', distractors: ['speak or say', 'break or bend', 'build or shape'] },
                    { word: 'disappear', part: 'dis-', meaning: 'opposite of or not', distractors: ['before in time', 'under or below', 'across or over'] },
                    { word: 'misplace', part: 'mis-', meaning: 'wrongly or badly', distractors: ['together with', 'again or back', 'full of or like'] },
                    { word: 'construct', part: 'struct', meaning: 'build', distractors: ['throw', 'pull', 'speak'] }
                ]
            },
            expand(rng) {
                const it = pickOne(this.slots.items, rng);
                const choices = shuffleCopy([it.meaning, ...it.distractors], rng);
                const explain = `In "${it.word}", the root or affix "${it.part}" means "${it.meaning}".`;
                return {
                    id: `${this.id}:${it.word}`,
                    templateId: this.id,
                    grade: this.grade,
                    mode: this.mode,
                    category: this.category,
                    key: it.word,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `What does the word part "${it.part}" mean in "${it.word}"?`,
                    choices,
                    answer: it.meaning,
                    explain,
                    explanation: explain
                };
            }
        },
        {
            id: 'wq_g4_relative_grammar',
            grade: 4,
            mode: 'grammar',
            category: 'PARTS OF SPEECH',
            standard: 'L.4.1',
            source: 'arcade-original',
            skillId: 'ela_grammar',
            slots: {
                items: [
                    { sentence: 'The inventor ___ designed the solar glider won first prize.', answer: 'who', distractors: ['which', 'where', 'whose'], explain: 'Use "who" to refer to a person.' },
                    { sentence: 'We visited the observatory ___ astronomers study distant galaxies.', answer: 'where', distractors: ['who', 'whom', 'whose'], explain: 'Use "where" to refer to a place.' },
                    { sentence: 'The telescope ___ sits on the roof has a wide brass lens.', answer: 'that', distractors: ['who', 'when', 'where'], explain: 'Use "that" or "which" for an object.' },
                    { sentence: 'Remember the morning ___ the eclipse darkened the playground?', answer: 'when', distractors: ['who', 'which', 'whose'], explain: 'Use "when" to refer to a time.' },
                    { sentence: 'The student ___ science poster earned a ribbon thanked her team.', answer: 'whose', distractors: ['when', 'where', 'which'], explain: 'Use "whose" to show possession.' }
                ]
            },
            expand(rng) {
                const it = pickOne(this.slots.items, rng);
                const choices = shuffleCopy([it.answer, ...it.distractors], rng);
                return {
                    id: `${this.id}:${it.answer}`,
                    templateId: this.id,
                    grade: this.grade,
                    mode: this.mode,
                    category: this.category,
                    key: `rel_${it.answer}`,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `Choose the best word to complete the sentence: "${it.sentence}"`,
                    choices,
                    answer: it.answer,
                    explain: it.explain,
                    explanation: it.explain
                };
            }
        },
        {
            id: 'wq_g4_figurative_nuance',
            grade: 4,
            mode: 'synonyms',
            category: 'FIGURATIVE LANGUAGE',
            standard: 'L.4.5',
            source: 'arcade-original',
            skillId: 'ela_vocabulary',
            slots: {
                items: [
                    { phrase: 'as steady as a lighthouse', answer: 'Calm and dependable', distractors: ['Tall and noisy', 'Bright and fragile', 'Cold and distant'] },
                    { phrase: 'a blanket of fresh snow', answer: 'Thick layer covering everything', distractors: ['Warm wool coat indoors', 'Fast melting river stream', 'Tiny patch of dry ice'] },
                    { phrase: 'lightning-fast runner', answer: 'Moves with great speed', distractors: ['Runs only during storms', 'Carries a bright lantern', 'Jumps over high fences'] },
                    { phrase: 'busy as a beehive', answer: 'Full of lively activity', distractors: ['Covered in yellow stripes', 'Quiet during the summer', 'Filled with sweet honey'] },
                    { phrase: 'a heart of gold', answer: 'Very kind and generous', distractors: ['Heavy and hard to lift', 'Shining in bright sunlight', 'Always chasing treasure'] }
                ]
            },
            expand(rng) {
                const it = pickOne(this.slots.items, rng);
                const choices = shuffleCopy([it.answer, ...it.distractors], rng);
                const explain = `Figuratively, "${it.phrase}" means "${it.answer.toLowerCase()}".`;
                return {
                    id: `${this.id}:${it.phrase.slice(0, 18).replace(/\s+/g, '_')}`,
                    templateId: this.id,
                    grade: this.grade,
                    mode: this.mode,
                    category: this.category,
                    key: `fig_${it.phrase.slice(0, 14)}`,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `What does the figurative phrase "${it.phrase}" mean?`,
                    choices,
                    answer: it.answer,
                    explain,
                    explanation: explain
                };
            }
        },
        {
            id: 'wq_g5_greek_latin_roots',
            grade: 5,
            mode: 'affixes',
            category: 'PREFIXES & SUFFIXES',
            standard: 'L.5.4',
            source: 'arcade-original',
            skillId: 'ela_vocabulary',
            slots: {
                items: [
                    { word: 'chronology', root: 'chron', meaning: 'time', distractors: ['water', 'sound', 'earth'] },
                    { word: 'hydroelectric', root: 'hydro', meaning: 'water', distractors: ['light', 'heat', 'air'] },
                    { word: 'thermometer', root: 'therm', meaning: 'heat', distractors: ['weight', 'speed', 'color'] },
                    { word: 'symphony', root: 'phon', meaning: 'sound', distractors: ['star', 'shape', 'life'] },
                    { word: 'astronomy', root: 'astro', meaning: 'star', distractors: ['stone', 'plant', 'wind'] },
                    { word: 'perimeter', root: 'meter', meaning: 'measure', distractors: ['circle', 'build', 'carry'] }
                ]
            },
            expand(rng) {
                const it = pickOne(this.slots.items, rng);
                const choices = shuffleCopy([it.meaning, ...it.distractors], rng);
                const explain = `The Greek root "${it.root}" in "${it.word}" means "${it.meaning}".`;
                return {
                    id: `${this.id}:${it.word}`,
                    templateId: this.id,
                    grade: this.grade,
                    mode: this.mode,
                    category: this.category,
                    key: it.word,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `What does the Greek/Latin root "${it.root}" mean in "${it.word}"?`,
                    choices,
                    answer: it.meaning,
                    explain,
                    explanation: explain
                };
            }
        },
        {
            id: 'wq_g5_correlative_conjunctions',
            grade: 5,
            mode: 'grammar',
            category: 'PARTS OF SPEECH',
            standard: 'L.5.1',
            source: 'arcade-original',
            skillId: 'ela_grammar',
            slots: {
                items: [
                    { sentence: 'Neither the rain ___ the wind stopped the science fair.', answer: 'nor', distractors: ['or', 'and', 'but'], explain: '"Neither" pairs with "nor" as a correlative conjunction.' },
                    { sentence: 'Either we build a bridge ___ we design a sturdy raft.', answer: 'or', distractors: ['nor', 'yet', 'so'], explain: '"Either" pairs with "or" to show two choices.' },
                    { sentence: 'Both the rover ___ the lander collected soil samples.', answer: 'and', distractors: ['or', 'nor', 'but'], explain: '"Both" pairs with "and" to join two items.' },
                    { sentence: 'Not only did she code the robot, ___ she also tested its sensors.', answer: 'but', distractors: ['nor', 'or', 'for'], explain: '"Not only" pairs with "but also".' },
                    { sentence: 'By noon, the explorers ___ already mapped the canyon trail.', answer: 'had', distractors: ['has', 'was', 'are'], explain: 'Past perfect tense uses "had" + past participle ("had mapped").' }
                ]
            },
            expand(rng) {
                const it = pickOne(this.slots.items, rng);
                const choices = shuffleCopy([it.answer, ...it.distractors], rng);
                return {
                    id: `${this.id}:${it.answer}_${it.sentence.slice(0, 10).replace(/\s+/g, '_')}`,
                    templateId: this.id,
                    grade: this.grade,
                    mode: this.mode,
                    category: this.category,
                    key: `g5_conj_${it.answer}`,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `Choose the word that correctly completes the sentence: "${it.sentence}"`,
                    choices,
                    answer: it.answer,
                    explain: it.explain,
                    explanation: it.explain
                };
            }
        },
        {
            id: 'wq_g5_idioms_proverbs',
            grade: 5,
            mode: 'synonyms',
            category: 'FIGURATIVE LANGUAGE',
            standard: 'L.5.5',
            source: 'arcade-original',
            skillId: 'ela_vocabulary',
            slots: {
                items: [
                    { phrase: 'a stitch in time saves nine', answer: 'Fixing small problems early prevents bigger ones', distractors: ['Sewing clothes takes exactly nine minutes', 'Always count stitches before cutting fabric', 'Waiting until later makes repairs easier'] },
                    { phrase: 'back to the drawing board', answer: 'Start a plan over with fresh ideas', distractors: ['Return art supplies to the classroom shelf', 'Draw a picture before reading instructions', 'Copy an older diagram without changing it'] },
                    { phrase: 'actions speak louder than words', answer: 'What you do matters more than promises', distractors: ['Talking quietly is better than shouting', 'Speeches should be read in a loud voice', 'Writing notes is faster than speaking'] },
                    { phrase: 'hit the nail on the head', answer: 'Describe the exact truth or solution', distractors: ['Use a hammer carefully during woodshop', 'Guess an answer without checking facts', 'Miss an easy target on the first try'] }
                ]
            },
            expand(rng) {
                const it = pickOne(this.slots.items, rng);
                const choices = shuffleCopy([it.answer, ...it.distractors], rng);
                const explain = `The expression "${it.phrase}" means: ${it.answer.toLowerCase()}.`;
                return {
                    id: `${this.id}:${it.phrase.slice(0, 16).replace(/\s+/g, '_')}`,
                    templateId: this.id,
                    grade: this.grade,
                    mode: this.mode,
                    category: this.category,
                    key: `idiom_${it.phrase.slice(0, 12)}`,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `What does the idiom or proverb "${it.phrase}" mean?`,
                    choices,
                    answer: it.answer,
                    explain,
                    explanation: explain
                };
            }
        }
    ];

    function expandWordQuestTemplates(grade, count = 12, seed = 101) {
        return global.ArcadeDB.templateUtils.expandTemplates(WORD_QUEST_TEMPLATES, grade, count, seed, 97);
    }

    global.ArcadeDB.wordQuestBank = QUEST_BANK;
    global.ArcadeDB.wordQuestTemplates = WORD_QUEST_TEMPLATES;
    global.ArcadeDB.expandWordQuestTemplates = expandWordQuestTemplates;

})(window);