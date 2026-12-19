(function (global) {
    'use strict';

    global.ArcadeDB = global.ArcadeDB || {};

    const GRADE_3_PASSAGES = [
        {
            id: 'g3_rl_01',
            grade: 3,
            genre: 'RL',
            title: 'The Missing Compass',
            source: 'arcade-original',
            sentences: [
                'Maya packed her hiking bag for the Saturday trail walk with her grandfather.',
                'When she reached the porch, she patted her pockets and frowned because her brass compass was gone.',
                'She checked beside her sneakers, inside her jacket, and even under the kitchen table.',
                'Grandpa smiled and pointed to the wooden shelf where Maya kept her field journal.',
                'The shiny compass sat right on top of her sketchbook, where she had drawn a map the night before.',
                'Maya laughed, clipped the compass to her strap, and promised to check her desk first next time.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RL.3.1',
                    prompt: 'Why did Maya leave her compass on the wooden shelf?',
                    choices: [
                        'She had used it while drawing a map in her sketchbook the night before.',
                        'Grandpa hid it there as a birthday surprise.',
                        'Her hiking bag had a hole in the bottom pocket.',
                        'She decided not to go on the Saturday trail walk.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [4],
                    explanation: 'Sentence 5 explains the compass was on top of her sketchbook where she drew a map the night before.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RL.3.1',
                    prompt: 'Select the sentence that shows the exact places Maya searched before Grandpa helped her.',
                    evidenceSentences: [2],
                    explanation: 'Sentence 3 lists the three places Maya checked: beside her sneakers, inside her jacket, and under the kitchen table.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RL.3.2',
                    prompt: 'What is the main message of this story?',
                    choices: [
                        'Retracing what you did last helps you find lost things.',
                        'Hiking trails are dangerous without a paper map.',
                        'Brass compasses break easily if dropped on wood.',
                        'Grandfathers always pack better bags than kids.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [4, 5],
                    explanation: 'Maya found the compass where she last used it and promised to check her desk first next time.'
                }
            ]
        },
        {
            id: 'g3_rl_02',
            grade: 3,
            genre: 'RL',
            title: 'Leo and the Leaky Boat',
            source: 'arcade-original',
            sentences: [
                'Leo built a tiny sailboat out of corks, toothpicks, and a blue paper triangle.',
                'At the park pond, he set the boat on the water and cheered as a breeze pushed it forward.',
                'Suddenly, the paper sail dipped low and water seeped over the flat cork deck.',
                'Instead of giving up, Leo scooped the boat out and studied why it tipped.',
                'He trimmed the tall toothpick mast shorter and taped two extra corks along the sides for balance.',
                'On his second try, the sturdy little boat glided straight across the pond without sinking.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RL.3.1',
                    prompt: 'What caused Leo\'s boat to tip on its first try?',
                    choices: [
                        'The mast was too tall and the base needed more balance.',
                        'A duck bumped into the sailboat in the pond.',
                        'The paper triangle was too heavy to float.',
                        'There was no wind at the park pond.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [2, 4],
                    explanation: 'Leo fixed the tipping problem by shortening the tall mast and adding two corks for balance.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RL.3.1',
                    prompt: 'Select the sentence that proves Leo did not quit when his boat failed.',
                    evidenceSentences: [3],
                    explanation: 'Sentence 4 says that instead of giving up, Leo scooped the boat out and studied why it tipped.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RL.3.2',
                    prompt: 'What lesson does Leo learn in this story?',
                    choices: [
                        'Testing and improving a design can turn a mistake into success.',
                        'Toy boats should only be sailed in a bathtub.',
                        'Blue paper sails are faster than white sails.',
                        'Corks cannot float when taped together.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [3, 4, 5],
                    explanation: 'Leo studied his first mistake, improved his boat, and succeeded on the second try.'
                }
            ]
        },
        {
            id: 'g3_rl_03',
            grade: 3,
            genre: 'RL',
            title: 'The Sharing Garden',
            source: 'arcade-original',
            sentences: [
                'Every afternoon, Priya watered the bright red strawberries growing in her backyard planter.',
                'One Tuesday, she noticed tiny bite marks on three ripe berries near the edge.',
                'Priya peeked behind the lavender bush and spotted a plump brown rabbit twitching its nose.',
                'At first she wanted to chase the rabbit away, but then she noticed its babies huddled nearby.',
                'With her mom\'s help, Priya planted a small patch of clover and lettuce outside the fence.',
                'Soon the rabbit family nibbled the clover happily, and Priya\'s strawberries stayed safe for her family.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RL.3.1',
                    prompt: 'Why did Priya change her mind about chasing the rabbit away?',
                    choices: [
                        'She saw the rabbit had babies nearby and needed food.',
                        'Her mom told her strawberries were not ripe yet.',
                        'The rabbit ran too fast for Priya to catch.',
                        'She did not like eating strawberries anyway.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [3],
                    explanation: 'Sentence 4 explains Priya stopped wanting to chase the rabbit when she saw its babies huddled nearby.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RL.3.1',
                    prompt: 'Select the sentence that shows the solution Priya and her mom created.',
                    evidenceSentences: [4],
                    explanation: 'Sentence 5 describes their solution: planting a small patch of clover and lettuce outside the fence.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RL.3.2',
                    prompt: 'What is the central theme of this story?',
                    choices: [
                        'Kind, creative solutions can help both people and animals.',
                        'Rabbits only eat red berries in the summer.',
                        'Backyard fences never keep wild animals out.',
                        'Lavender bushes grow faster than lettuce.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [4, 5],
                    explanation: 'By planting clover outside the fence, Priya protected her berries while helping the rabbit family.'
                }
            ]
        },
        {
            id: 'g3_rl_04',
            grade: 3,
            genre: 'RL',
            title: 'The Quiet Drummer',
            source: 'arcade-original',
            sentences: [
                'Sam loved tapping rhythms on his desk, but he felt nervous before his first school concert.',
                'Backstage, his hands felt cold as he listened to the crowd fill the auditorium chairs.',
                'His music teacher, Mr. Diaz, knelt beside him and tapped a slow, steady beat on a wooden block.',
                'Mr. Diaz whispered that Sam only needed to listen to the beat and breathe with the music.',
                'When the curtain opened, Sam kept his eyes on the steady drumbeat and played every measure cleanly.',
                'At the final bow, Sam grinned wide as the whole audience clapped along.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RL.3.1',
                    prompt: 'How did Sam feel while waiting backstage?',
                    choices: [
                        'He was anxious and worried about performing in front of people.',
                        'He was angry that Mr. Diaz tapped a wooden block.',
                        'He was bored because the auditorium was empty.',
                        'He was sleepy from practicing too late.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [0, 1],
                    explanation: 'Sentences 1 and 2 show Sam felt nervous and had cold hands as the crowd arrived.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RL.3.1',
                    prompt: 'Select the sentence that gives Mr. Diaz\'s advice to Sam.',
                    evidenceSentences: [3],
                    explanation: 'Sentence 4 tells us Mr. Diaz advised Sam to listen to the beat and breathe with the music.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RL.3.2',
                    prompt: 'What is the main lesson of "The Quiet Drummer"?',
                    choices: [
                        'Focusing on calm breathing and steady steps helps overcome stage fright.',
                        'Drummers should never look at the audience during a concert.',
                        'Wooden blocks sound louder than school drums.',
                        'Concerts are always easier without a curtain.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [3, 4],
                    explanation: 'Following the steady beat and breathing calmly helped Sam play cleanly despite his nerves.'
                }
            ]
        },
        {
            id: 'g3_rl_05',
            grade: 3,
            genre: 'RL',
            title: 'The Library Bookmark',
            source: 'arcade-original',
            sentences: [
                'Nora borrowed a thick dinosaur adventure book from the neighborhood library.',
                'When she opened chapter three at home, a hand-painted watercolor bookmark slipped onto her rug.',
                'On the back, neat cursive letters read, "Property of Elena R., Room 12."',
                'Nora thought the painted galaxy was gorgeous, and part of her wished she could keep it.',
                'Instead, she tucked the bookmark safely into an envelope and walked back to the library desk.',
                'The next week, the librarian handed Nora a thank-you note and a brand-new star bookmark from Elena.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RL.3.1',
                    prompt: 'Why did Nora put the bookmark in an envelope and take it to the library?',
                    choices: [
                        'She wanted to return it to its rightful owner, Elena.',
                        'She wanted to trade it for a different dinosaur book.',
                        'She thought the librarian painted the galaxy.',
                        'She did not like watercolor paintings.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [2, 4],
                    explanation: 'Seeing Elena\'s name on the back, Nora returned the bookmark to the library desk instead of keeping it.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RL.3.1',
                    prompt: 'Select the sentence that shows Nora was tempted to keep the bookmark.',
                    evidenceSentences: [3],
                    explanation: 'Sentence 4 states that Nora thought it was gorgeous and part of her wished she could keep it.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RL.3.2',
                    prompt: 'What moral does this story teach?',
                    choices: [
                        'Doing the honest thing brings kindness back to you.',
                        'Always write your name in thick marker on library books.',
                        'Dinosaur books are the most popular books in Room 12.',
                        'Watercolor paint ruins paper bookmarks.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [4, 5],
                    explanation: 'Nora chose honesty over keeping the bookmark, and Elena repaid her with a kind note and gift.'
                }
            ]
        },
        {
            id: 'g3_rl_06',
            grade: 3,
            genre: 'RL',
            title: 'The Rainy Day Fort',
            source: 'arcade-original',
            sentences: [
                'Heavy rain tapped against the living room windows, canceling Mateo\'s soccer game.',
                'He slumped on the sofa and sighed because the whole afternoon looked ruined.',
                'His younger sister Sofia dragged two checkered blankets and four couch cushions into the middle of the room.',
                'She asked Mateo to be the chief engineer of a giant indoor castle.',
                'Together they clipped blankets over dining chairs, hung a flashlight lantern, and read comic books inside.',
                'By dinner time, Mateo admitted the cozy blanket fort was even better than muddy soccer.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RL.3.1',
                    prompt: 'Why did Sofia ask Mateo to be the "chief engineer"?',
                    choices: [
                        'She wanted to cheer him up and include him in building the fort.',
                        'She did not know how to carry pillows by herself.',
                        'She wanted him to fix the leaky living room window.',
                        'She needed him to coach her soccer team.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [1, 3],
                    explanation: 'Mateo was disappointed about soccer, so Sofia gave him a fun leadership role building the fort.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RL.3.1',
                    prompt: 'Select the sentence that proves Mateo\'s mood completely changed by the end.',
                    evidenceSentences: [5],
                    explanation: 'Sentence 6 shows Mateo admitted the blanket fort was even better than muddy soccer.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RL.3.2',
                    prompt: 'What is the main idea of this story?',
                    choices: [
                        'Imagination and teamwork can turn a rained-out day into fun.',
                        'Soccer should never be played when grass is wet.',
                        'Dining chairs are stronger than sofa cushions.',
                        'Comic books are only fun to read with a flashlight.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [4, 5],
                    explanation: 'Working together on a creative indoor fort turned Mateo\'s disappointment into a great afternoon.'
                }
            ]
        },
        {
            id: 'g3_ri_01',
            grade: 3,
            genre: 'RI',
            title: 'How Sea Otters Stay Warm',
            source: 'arcade-original',
            sentences: [
                'Sea otters spend almost their entire lives floating in the chilly waters of the Pacific Ocean.',
                'Unlike whales and seals, sea otters do not have a thick layer of body fat called blubber.',
                'Instead, they rely on the thickest fur coat of any mammal on Earth.',
                'A single square inch of sea otter fur can hold up to one million tiny hairs.',
                'Otters groom their fur for hours each day to trap a warm layer of air bubbles next to their skin.',
                'Because oil spills ruin this air-trapping fur, scientists work hard to keep coastal waters clean.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RI.3.1',
                    prompt: 'How do sea otters differ from whales and seals?',
                    choices: [
                        'Sea otters stay warm with ultra-thick fur instead of blubber.',
                        'Sea otters live only in warm tropical rivers.',
                        'Sea otters never groom their fur in the water.',
                        'Sea otters sleep on dry desert sand.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [1, 2],
                    explanation: 'Sentences 2 and 3 explain that unlike whales and seals, sea otters have no blubber and rely on thick fur.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RI.3.1',
                    prompt: 'Select the sentence that explains why sea otters spend hours grooming every day.',
                    evidenceSentences: [4],
                    explanation: 'Sentence 5 explains grooming traps a warm layer of air bubbles next to their skin.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RI.3.2',
                    prompt: 'What is the main idea of this article?',
                    choices: [
                        'Sea otters survive cold ocean water because of their special dense fur.',
                        'Whales and seals are better swimmers than sea otters.',
                        'Pacific Ocean water is warmer near the shore.',
                        'Scientists count hairs on every mammal on Earth.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [2, 3, 4],
                    explanation: 'The passage focuses on how dense, air-trapping fur keeps sea otters warm in cold water.'
                }
            ]
        },
        {
            id: 'g3_ri_02',
            grade: 3,
            genre: 'RI',
            title: 'Busy Honeybee Dances',
            source: 'arcade-original',
            sentences: [
                'Honeybees live together in organized hives and share the job of finding sweet flower nectar.',
                'When a scout bee discovers a rich patch of blossoms, it flies straight back to the hive.',
                'Inside the dark hive, the scout performs a special movement called the waggle dance.',
                'The bee walks in a figure-eight pattern and shakes its body to show the direction of the flowers.',
                'A longer waggle tells the other worker bees that the food patch is farther away.',
                'Thanks to this clever dance language, the whole colony can gather food quickly.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RI.3.1',
                    prompt: 'What does a longer waggle during the bee dance mean?',
                    choices: [
                        'The flowers are a greater distance from the hive.',
                        'The nectar tastes sweeter than usual.',
                        'A rainstorm is heading toward the hive.',
                        'The scout bee wants to take a nap.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [4],
                    explanation: 'Sentence 5 directly states that a longer waggle tells worker bees the food patch is farther away.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RI.3.1',
                    prompt: 'Select the sentence that describes the shape of the scout bee\'s movement.',
                    evidenceSentences: [3],
                    explanation: 'Sentence 4 explains the bee walks in a figure-eight pattern and shakes its body.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RI.3.2',
                    prompt: 'What is the main idea of "Busy Honeybee Dances"?',
                    choices: [
                        'Honeybees use a dance to share the location of food with their hive.',
                        'Scout bees are larger than other worker bees.',
                        'Flowers only make nectar inside dark hives.',
                        'Bees dance for fun after collecting honey.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [2, 5],
                    explanation: 'The article explains how the waggle dance communicates flower direction and distance to the colony.'
                }
            ]
        },
        {
            id: 'g3_ri_03',
            grade: 3,
            genre: 'RI',
            title: 'Why Leaves Change Color',
            source: 'arcade-original',
            sentences: [
                'During spring and summer, tree leaves look bright green because they are packed with chlorophyll.',
                'Chlorophyll is a green chemical that helps trees turn sunlight, water, and air into food.',
                'In autumn, the days grow shorter and the air turns cooler.',
                'Trees sense these seasonal changes and slowly stop making fresh chlorophyll for winter rest.',
                'As the green color fades away, hidden yellow and orange pigments that were always inside the leaf appear.',
                'Cool sunny days also create red shades in maple leaves before they drift to the ground.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RI.3.1',
                    prompt: 'Where do the yellow and orange colors in autumn leaves come from?',
                    choices: [
                        'They were already hidden inside the leaves under the green chlorophyll.',
                        'Rainstorms paint the leaves yellow during autumn.',
                        'Trees absorb orange soil through their roots in October.',
                        'Insects chew the green parts off each leaf.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [4],
                    explanation: 'Sentence 5 explains yellow and orange pigments were always inside the leaf and appear once green fades.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RI.3.1',
                    prompt: 'Select the sentence that explains what chlorophyll does for a tree.',
                    evidenceSentences: [1],
                    explanation: 'Sentence 2 states chlorophyll helps trees turn sunlight, water, and air into food.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RI.3.2',
                    prompt: 'What is this passage mainly about?',
                    choices: [
                        'How fading chlorophyll reveals autumn leaf colors as seasons change.',
                        'Why maple trees grow taller than other forest trees.',
                        'How to rake leaves in the backyard.',
                        'Why trees need more water in winter.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [3, 4],
                    explanation: 'The passage explains the process by which trees stop making chlorophyll in fall, revealing other colors.'
                }
            ]
        },
        {
            id: 'g3_ri_04',
            grade: 3,
            genre: 'RI',
            title: 'Giant California Redwoods',
            source: 'arcade-original',
            sentences: [
                'Along the foggy northern coast of California stand the tallest trees on Earth, the coast redwoods.',
                'Some redwoods tower more than 350 feet high, taller than a thirty-story building.',
                'Their thick, reddish bark contains a natural chemical that protects the trunk from insects and forest fires.',
                'Even though redwoods are huge, their roots only grow about six to twelve feet deep.',
                'To stay upright in strong coastal winds, redwood roots spread wide and tangle with neighboring trees.',
                'By holding onto one another underground, whole redwood groves can stand for over two thousand years.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RI.3.1',
                    prompt: 'How do redwood trees stay standing during strong winds if their roots are shallow?',
                    choices: [
                        'Their roots spread out and tangle together with neighboring redwood roots.',
                        'Their branches lean against tall coastal cliffs.',
                        'Park rangers tie steel cables around the trunks.',
                        'They drop all their needles whenever wind blows.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [4, 5],
                    explanation: 'Sentences 5 and 6 explain that redwood roots spread wide and interlock with neighboring trees underground.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RI.3.1',
                    prompt: 'Select the sentence that explains how redwood bark helps the tree survive danger.',
                    evidenceSentences: [2],
                    explanation: 'Sentence 3 explains the thick reddish bark has a natural chemical protecting it from insects and fires.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RI.3.2',
                    prompt: 'What is the main idea of "Giant California Redwoods"?',
                    choices: [
                        'Special bark and interlocking roots help giant redwoods live for millennia.',
                        'Northern California is the foggiest place in the world.',
                        'Thirty-story buildings are built out of redwood lumber.',
                        'Shallow roots are always weaker than deep roots.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [2, 4, 5],
                    explanation: 'The article highlights the adaptations—protective bark and tangled roots—that let giant redwoods survive.'
                }
            ]
        },
        {
            id: 'g3_ri_05',
            grade: 3,
            genre: 'RI',
            title: 'Rovers on the Red Planet',
            source: 'arcade-original',
            sentences: [
                'Because Mars is millions of miles away, NASA sends robotic explorers called rovers to study its surface.',
                'A rover looks like a sturdy six-wheeled car packed with cameras, drills, and weather sensors.',
                'Engineers on Earth cannot steer a rover with a live joystick because radio signals take minutes to travel.',
                'Instead, teams send a careful list of daily instructions each morning.',
                'The rover drives slowly across rocky dust, scoops soil samples, and beams high-resolution photos back home.',
                'These robotic detectives have found dried riverbeds proving liquid water once flowed on Mars.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RI.3.1',
                    prompt: 'Why can\'t NASA engineers steer a Mars rover live like a video game?',
                    choices: [
                        'Radio signals take several minutes to travel across space to Mars.',
                        'Mars rovers do not have wheels or motors.',
                        'Dust storms block all computer screens on Earth.',
                        'NASA only operates rovers at night.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [2],
                    explanation: 'Sentence 3 explains radio signals take minutes to travel between Earth and Mars.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RI.3.1',
                    prompt: 'Select the sentence that tells what important discovery rovers made about ancient Mars.',
                    evidenceSentences: [5],
                    explanation: 'Sentence 6 reports that rovers found dried riverbeds proving liquid water once flowed on Mars.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RI.3.2',
                    prompt: 'What is the main idea of this passage?',
                    choices: [
                        'Robotic rovers follow daily instructions to explore Mars and gather clues.',
                        'Six-wheeled cars are faster than four-wheeled cars on Earth.',
                        'Astronauts already live in Mars riverbeds.',
                        'Weather sensors work better than cameras in space.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [0, 3, 4],
                    explanation: 'The passage explains how NASA uses robotic rovers and daily command lists to study Mars.'
                }
            ]
        },
        {
            id: 'g3_ri_06',
            grade: 3,
            genre: 'RI',
            title: 'The Power of Compost',
            source: 'arcade-original',
            sentences: [
                'Every day, kitchens throw away apple cores, banana peels, and dry leaves that could help gardens grow.',
                'Composting turns these plant scraps into rich, dark soil instead of sending them to crowded landfills.',
                'Inside a compost bin, millions of tiny helpful bacteria and wiggly earthworms go to work.',
                'They munch on the scraps and slowly break them down into soft, crumbly humus.',
                'Turning the pile with a shovel adds fresh oxygen so the helpers stay active and odor-free.',
                'When gardeners mix finished compost into flower beds, plants grow stronger roots and healthier vegetables.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RI.3.1',
                    prompt: 'Why do people turn a compost pile with a shovel?',
                    choices: [
                        'To add oxygen so bacteria and worms stay active without bad smells.',
                        'To bury plastic wrappers deeper in the bin.',
                        'To scare earthworms out of the garden.',
                        'To freeze the apple cores overnight.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [4],
                    explanation: 'Sentence 5 explains turning the pile adds fresh oxygen so helpers stay active and odor-free.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RI.3.1',
                    prompt: 'Select the sentence that names the tiny living helpers inside a compost bin.',
                    evidenceSentences: [2],
                    explanation: 'Sentence 3 identifies millions of tiny helpful bacteria and wiggly earthworms.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RI.3.2',
                    prompt: 'What is the main idea of "The Power of Compost"?',
                    choices: [
                        'Composting recycles plant scraps into nutrient-rich soil for gardens.',
                        'Banana peels take ten years to disappear in landfills.',
                        'Earthworms only eat dry autumn leaves.',
                        'Every kitchen needs two shovels to grow vegetables.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [1, 5],
                    explanation: 'The passage explains how composting turns food and yard scraps into rich soil that helps plants grow.'
                }
            ]
        },
        {
            id: 'g3_rl_07',
            grade: 3,
            genre: 'RL',
            title: 'The Crow and the Pitcher (Aesop)',
            source: 'project-gutenberg',
            sentences: [
                'On a hot summer afternoon, a thirsty crow spotted a tall clay pitcher near a garden wall.',
                'The bird flew down eagerly, only to discover a shallow pool of water resting near the very bottom.',
                'No matter how far the crow stretched its beak, it could not reach a single cool drop.',
                'Instead of flying away in defeat, the crow noticed smooth pebbles scattered along the dry path.',
                'One by one, the crow dropped pebbles into the pitcher until the water rose high enough to drink.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RL.3.1',
                    prompt: "Why did dropping pebbles into the pitcher solve the crow's problem?",
                    choices: [
                        'The pebbles took up space at the bottom and pushed the water higher.',
                        'The pebbles melted inside the warm pitcher to create fresh water.',
                        'The pebbles cracked the clay wall so water spilled onto the path.',
                        'The pebbles frightened away other birds waiting near the garden.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [4],
                    explanation: 'Sentence 5 shows that dropping pebbles into the pitcher caused the water level to rise high enough to reach.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RL.3.1',
                    prompt: 'Select the sentence that explains why the crow could not drink at first.',
                    evidenceSentences: [2],
                    explanation: 'Sentence 3 states that no matter how far the crow stretched its beak, it could not reach the water.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RL.3.2',
                    prompt: 'What central lesson does this Aesop fable teach?',
                    choices: [
                        'Patient thinking and clever effort can solve a tough problem.',
                        'Garden pitchers should always be filled to the top.',
                        'Crows prefer shiny pebbles over cool summer water.',
                        'Hot afternoons make flying faster than walking.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [3, 4],
                    explanation: 'Rather than giving up, the crow thought of a clever plan and worked steadily until it succeeded.'
                }
            ]
        }
    ];

    const GRADE_4_PASSAGES = [
        {
            id: 'g4_rl_01',
            grade: 4,
            genre: 'RL',
            title: 'The Clocktower Key',
            source: 'arcade-original',
            sentences: [
                'Devon helped his aunt clean out the dusty attic above her antique repair shop in downtown Pasadena.',
                'Behind a stack of framed maps, his fingers brushed a heavy iron key tied with a faded green ribbon.',
                'A cardboard tag dangled from the ring with a single date scribbled in pencil: October 14, 1952.',
                'Curious, Devon searched the shop ledger until he found an old note about the town library\'s brass clock.',
                'The note explained that the clock had stopped chiming decades ago after its winding key vanished during a move.',
                'When Devon and his aunt carried the key down the street, the head librarian gasped as it slid smoothly into the lock.',
                'Minutes later, the restored gears clicked to life, and warm chimes echoed across the plaza for the first time in seventy years.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RL.4.1',
                    prompt: 'How did Devon figure out what the iron key unlocked?',
                    choices: [
                        'He matched the clue on the tag to an entry in the old shop ledger.',
                        'The head librarian called his aunt asking for a missing key.',
                        'The ribbon had the library\'s street address printed on it.',
                        'He tried the key in every door along the plaza.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [2, 3, 4],
                    explanation: 'Devon used the date tag and searched the shop ledger to uncover the note about the library\'s brass clock.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RL.4.1',
                    prompt: 'Select the sentence that proves the iron key actually belonged to the library clock.',
                    evidenceSentences: [5, 6],
                    explanation: 'Sentence 6 shows the key slid smoothly into the lock, and Sentence 7 shows the clock gears clicked back to life.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RL.4.2',
                    prompt: 'Which statement best summarizes the theme of "The Clocktower Key"?',
                    choices: [
                        'Curiosity and careful research can reconnect a community with its history.',
                        'Antique shops should throw away old ledgers every ten years.',
                        'Iron keys last longer than brass clocks in dusty attics.',
                        'Libraries should never move their furniture.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [3, 6],
                    explanation: 'Devon\'s curiosity and careful search through old records restored a treasured piece of town history.'
                }
            ]
        },
        {
            id: 'g4_rl_02',
            grade: 4,
            genre: 'RL',
            title: 'The Science Fair Bridge',
            source: 'arcade-original',
            sentences: [
                'Keiko and Jordan had two days left before the fourth-grade bridge-building showcase, and their designs could not have been more different.',
                'Keiko wanted to build a sleek, lightweight span using thin triangles made from craft sticks.',
                'Jordan insisted on gluing thick bundles of sticks flat across the gap because heavier wood felt stronger to him.',
                'When they tested Jordan\'s flat beam with metal washers, the center sagged and snapped under just six weights.',
                'Instead of arguing over who was right, Keiko suggested combining Jordan\'s sturdy deck with her triangular side trusses.',
                'They spent the whole afternoon measuring angles, clamping joints, and letting the glue dry completely overnight.',
                'At the showcase, their combined bridge held twenty-eight washers without bending, earning a huge cheer from both partners.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RL.4.1',
                    prompt: 'What can you infer about why the partners\' final bridge succeeded?',
                    choices: [
                        'Combining the strengths of both ideas made the structure far stronger than either design alone.',
                        'They switched from craft sticks to steel bars at the last minute.',
                        'The judges used lighter washers during the final showcase.',
                        'Jordan gave up and let Keiko build the entire bridge herself.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [4, 6],
                    explanation: 'By pairing Jordan\'s sturdy deck with Keiko\'s triangular trusses, their bridge held twenty-eight washers.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RL.4.1',
                    prompt: 'Select the sentence that shows the exact result of testing Jordan\'s first design.',
                    evidenceSentences: [3],
                    explanation: 'Sentence 4 reports that Jordan\'s flat beam sagged in the center and snapped under just six weights.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RL.4.2',
                    prompt: 'What is the central theme of "The Science Fair Bridge"?',
                    choices: [
                        'Listening to teammates and blending ideas solves tough problems.',
                        'Heavier materials always break faster than thin paper.',
                        'Science fairs should give students more than two days.',
                        'Triangles are only useful in fourth-grade math class.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [4, 5, 6],
                    explanation: 'Instead of arguing, Keiko and Jordan blended their designs and succeeded as a team.'
                }
            ]
        },
        {
            id: 'g4_rl_03',
            grade: 4,
            genre: 'RL',
            title: 'Lanterns Over the Creek',
            source: 'arcade-original',
            sentences: [
                'When Lin moved to a new neighborhood in August, the quiet creek behind her house felt lonely compared to her old city block.',
                'Every evening she folded yellow paper lanterns on the porch, remembering the autumn festival she used to celebrate with her cousins.',
                'One Friday, her neighbor Caleb leaned over the wooden fence and asked how she got the paper pleats so crisp.',
                'Lin hesitated for a second, then handed him a fresh square of paper and showed him the accordion fold.',
                'By sunset, three more kids from the cul-de-sac had gathered on the porch steps with scissors, string, and battery tea lights.',
                'When they hung the glowing row of paper lanterns along the creek rail, warm golden reflections danced across the dark water.',
                'Watching her new neighbors laugh beneath the lights, Lin realized home was something she could help build anywhere.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RL.4.1',
                    prompt: 'Why was Lin folding yellow paper lanterns by herself at the start of the story?',
                    choices: [
                        'She missed her cousins and the autumn festival traditions from her old home.',
                        'She was trying to sell paper crafts to buy a bicycle.',
                        'Her teacher assigned paper folding as summer homework.',
                        'The streetlights in her new neighborhood were broken.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [0, 1],
                    explanation: 'Sentences 1 and 2 show Lin felt lonely and made lanterns while remembering her old festival with her cousins.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RL.4.1',
                    prompt: 'Select the sentence that marks the turning point when Lin begins welcoming her neighbors.',
                    evidenceSentences: [3],
                    explanation: 'Sentence 4 shows Lin moving past her hesitation to hand Caleb paper and teach him the fold.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RL.4.2',
                    prompt: 'Which statement best captures the theme of "Lanterns Over the Creek"?',
                    choices: [
                        'Sharing your traditions with others can turn a new place into home.',
                        'Moving to a quiet neighborhood is always better than city life.',
                        'Paper lanterns should only be hung near running water.',
                        'Battery tea lights are brighter than real candles.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [4, 6],
                    explanation: 'By sharing her lantern craft with neighbors, Lin built new friendships and a sense of home.'
                }
            ]
        },
        {
            id: 'g4_rl_04',
            grade: 4,
            genre: 'RL',
            title: 'The Relay Baton',
            source: 'arcade-original',
            sentences: [
                'Tessa was the fastest sprinter on the Oakwood track team, and she always expected to run the final anchor leg of the relay.',
                'Before Saturday\'s championship meet, Coach Rivera surprised the squad by placing Tessa on the second leg instead.',
                'At first, Tessa bit her lip and stared at the red track, wondering if Coach thought she had slowed down.',
                'Coach explained that their toughest rival always pulled ahead on the back straightaway, where Tessa\'s explosive speed could close the gap.',
                'During the race, Oakwood trailed by four strides when Tessa grabbed the silver baton and surged past two runners down the straightaway.',
                'Her clean handoff gave the team\'s anchor runner a comfortable lead all the way through the finish tape.',
                'Hugging her teammates afterward, Tessa understood that the most important role is the one the team needs most.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RL.4.1',
                    prompt: 'Why did Tessa bite her lip and stare at the track when Coach announced the lineup?',
                    choices: [
                        'She felt disappointed and worried Coach no longer trusted her speed.',
                        'She had twisted her ankle during warmups.',
                        'She did not know where the second leg started.',
                        'She wanted to switch to the long jump event.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [0, 2],
                    explanation: 'Tessa expected the anchor leg and wondered if Coach thought she had slowed down.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RL.4.1',
                    prompt: 'Select the sentence that explains Coach Rivera\'s strategic reason for moving Tessa.',
                    evidenceSentences: [3],
                    explanation: 'Sentence 4 explains the toughest rival pulled ahead on the back straightaway where Tessa\'s speed could close the gap.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RL.4.2',
                    prompt: 'What is the central theme of "The Relay Baton"?',
                    choices: [
                        'True teamwork means embracing the role that helps the whole group succeed.',
                        'The anchor leg is always the easiest part of a relay race.',
                        'Track coaches should never change lineups before a championship.',
                        'Silver batons are easier to pass than plastic ones.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [5, 6],
                    explanation: 'Tessa learned that helping her team win from the second leg mattered more than running the spotlight anchor leg.'
                }
            ]
        },
        {
            id: 'g4_rl_05',
            grade: 4,
            genre: 'RL',
            title: 'The Borrowed Telescope',
            source: 'arcade-original',
            sentences: [
                'When Uncle Ray lent Mateo his brass backyard telescope for the meteor shower, he gave one strict rule: always cap the lens before bringing it inside.',
                'Mateo stayed awake until midnight sketching Jupiter\'s four tiny moons in his astronomy binder.',
                'Sleepy and shivering, he hurried indoors and accidentally set the telescope near the warm kitchen radiator without snapping on the cap.',
                'The next morning, Mateo spotted a faint foggy smear of condensation across the glass eyepiece and his stomach dropped.',
                'Instead of hiding the telescope in its canvas case, Mateo called Uncle Ray immediately and confessed his mistake.',
                'Uncle Ray thanked him for speaking up quickly, because trapping moisture inside the case could have permanently damaged the coated glass.',
                'Together they carefully dried the lens with a microfiber blower, and Mateo taped a bright reminder note right onto the tripod leg.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RL.4.1',
                    prompt: 'What would likely have happened if Mateo had hidden the telescope in its case?',
                    choices: [
                        'Trapped moisture could have caused permanent damage to the lens coating.',
                        'Uncle Ray would have forgotten he ever lent the telescope.',
                        'The warm radiator would have dried the glass safely inside the case.',
                        'Jupiter\'s moons would have disappeared from his binder.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [5],
                    explanation: 'Sentence 6 explains that trapping moisture inside the canvas case could have permanently damaged the coated glass.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RL.4.1',
                    prompt: 'Select the sentence that shows Mateo taking responsibility instead of covering up his error.',
                    evidenceSentences: [4],
                    explanation: 'Sentence 5 states that instead of hiding the telescope, Mateo called Uncle Ray immediately and confessed.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RL.4.2',
                    prompt: 'What lesson does "The Borrowed Telescope" teach?',
                    choices: [
                        'Admitting a mistake right away builds trust and prevents bigger problems.',
                        'Stargazing should only happen during warm summer afternoons.',
                        'Never borrow expensive tools from family members.',
                        'Brass telescopes work better than plastic binoculars.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [4, 5, 6],
                    explanation: 'Mateo\'s prompt honesty saved the lens from permanent damage and led to a helpful habit.'
                }
            ]
        },
        {
            id: 'g4_rl_06',
            grade: 4,
            genre: 'RL',
            title: 'The Storm at Pelican Pier',
            source: 'arcade-original',
            sentences: [
                'Dark slate clouds rolled over Pelican Pier faster than the afternoon weather forecast had predicted.',
                'Eleven-year-old Rosa and her father hurried to coil the fishing lines before the first fat raindrops splattered the wooden planks.',
                'Near the bait shack, Rosa noticed a tangled nylon net pinning a frightened brown pelican against the railing.',
                'Every time the bird flapped its broad wings, the slippery cord pulled tighter around its ankle.',
                'Rosa\'s father draped his rain jacket gently over the pelican\'s eyes to calm it while Rosa snipped the nylon strands with blunt bait scissors.',
                'The moment the last loop fell away, they stepped back and lifted the jacket.',
                'The pelican shook its feathers, glided safely beneath the pier pilings out of the wind, and Rosa smiled through the pouring rain.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RL.4.1',
                    prompt: 'Why did Rosa\'s father drape his rain jacket over the pelican\'s eyes?',
                    choices: [
                        'Covering its eyes kept the frightened bird calm so Rosa could safely cut the net.',
                        'He wanted to keep the pelican\'s feathers completely dry.',
                        'He planned to carry the bird home in his coat.',
                        'The jacket was used to untie the fishing lines.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [3, 4],
                    explanation: 'Sentence 5 explains he draped the jacket gently over the pelican\'s eyes to calm it while Rosa snipped the strands.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RL.4.1',
                    prompt: 'Select the sentence that explains why the pelican could not free itself.',
                    evidenceSentences: [3],
                    explanation: 'Sentence 4 shows that every time the bird flapped its wings, the cord pulled tighter around its ankle.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RL.4.2',
                    prompt: 'Which summary best fits this story?',
                    choices: [
                        'Calm, careful teamwork lets Rosa and her father rescue a trapped pelican during a sudden storm.',
                        'Weather forecasts at Pelican Pier are always wrong in the afternoon.',
                        'Brown pelicans prefer hiding under piers instead of flying in rain.',
                        'Blunt scissors should never be kept near a bait shack.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [4, 6],
                    explanation: 'Rosa and her father stayed calm in the storm and worked together to free the tangled pelican safely.'
                }
            ]
        },
        {
            id: 'g4_ri_01',
            grade: 4,
            genre: 'RI',
            title: 'How Earthquakes Shape California',
            source: 'arcade-original',
            sentences: [
                'Earth\'s outer shell is not one solid piece; instead, it is broken into giant interlocking slabs called tectonic plates.',
                'Along California\'s famous San Andreas Fault, the Pacific Plate and the North American Plate slowly grind past each other.',
                'Most of the time, rough rock edges lock together tightly even while the plates keep pushing at about two inches per year.',
                'Over decades, enormous pressure builds along the locked rocks like a stretched rubber band.',
                'When the rocks finally slip past one another, stored energy shoots outward in seismic waves that shake the ground.',
                'Although earthquakes can damage buildings, engineers now design flexible steel frames and base isolators that sway safely during tremors.',
                'Practicing "Drop, Cover, and Hold On" also helps California students stay prepared whenever the ground rumbles.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RI.4.1',
                    prompt: 'Why does the author compare locked rocks along a fault to a stretched rubber band?',
                    choices: [
                        'To show how pressure builds up slowly and then releases all at once.',
                        'To prove that tectonic plates are made of soft rubber.',
                        'To explain why steel frames snap during earthquakes.',
                        'To show that plates move faster than two inches per second.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [3, 4],
                    explanation: 'Sentences 4 and 5 show pressure builds over decades and suddenly releases as seismic waves when the rock slips.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RI.4.1',
                    prompt: 'Select the sentence that explains how modern engineers protect buildings from shaking.',
                    evidenceSentences: [5],
                    explanation: 'Sentence 6 describes flexible steel frames and base isolators that let buildings sway safely.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RI.4.2',
                    prompt: 'What is the main idea of "How Earthquakes Shape California"?',
                    choices: [
                        'Grinding tectonic plates cause California earthquakes, and engineering plus safety drills help people stay safe.',
                        'The Pacific Plate is much larger than the North American Plate.',
                        'Rubber bands are the best model for building bridges.',
                        'Earthquakes only happen in northern California.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [1, 4, 5],
                    explanation: 'The article explains both what causes California earthquakes and how engineering and drills reduce danger.'
                }
            ]
        },
        {
            id: 'g4_ri_02',
            grade: 4,
            genre: 'RI',
            title: 'The Great Monarch Migration',
            source: 'arcade-original',
            sentences: [
                'Every autumn, millions of orange-and-black monarch butterflies launch one of nature\'s most astonishing journeys across North America.',
                'Weighing less than a paper clip, these delicate insects travel up to three thousand miles to escape freezing northern winters.',
                'Monarchs living west of the Rocky Mountains glide to mild eucalyptus and pine groves along the California coast.',
                'Scientists have discovered that monarchs use the angle of the sun and an internal biological clock in their antennae to steer southwest.',
                'Surprisingly, no single butterfly makes the entire round trip; it takes three or four generations each spring to reach northern meadows again.',
                'Because monarchs depend entirely on milkweed plants to lay their eggs and feed hungry caterpillars, shrinking habitats threaten their numbers.',
                'Today, schools and backyard gardeners plant native milkweed patches to act as safe refueling stations along the migration route.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RI.4.1',
                    prompt: 'Why is planting native milkweed especially critical for monarch survival?',
                    choices: [
                        'Monarch caterpillars cannot grow without milkweed, and adults rely on it to lay eggs.',
                        'Milkweed is the only tall tree where monarchs can sleep in California.',
                        'Milkweed helps monarchs calculate the angle of the sun.',
                        'Paper clips are made from milkweed fibers.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [5, 6],
                    explanation: 'Sentence 6 states monarchs depend entirely on milkweed to lay eggs and feed caterpillars.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RI.4.1',
                    prompt: 'Select the sentence that explains how monarch butterflies navigate toward their winter homes.',
                    evidenceSentences: [3],
                    explanation: 'Sentence 4 explains they use the angle of the sun and an internal biological clock in their antennae.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RI.4.2',
                    prompt: 'Which sentence best summarizes the main idea of this passage?',
                    choices: [
                        'Monarch butterflies complete a remarkable multi-generation migration that people can protect by planting milkweed.',
                        'Monarchs only live in California eucalyptus groves year-round.',
                        'Every monarch butterfly flies six thousand miles in a single lifetime.',
                        'Caterpillars migrate faster than adult butterflies.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [0, 4, 6],
                    explanation: 'The passage covers the monarchs\' incredible migration, how they navigate across generations, and how milkweed helps protect them.'
                }
            ]
        },
        {
            id: 'g4_ri_03',
            grade: 4,
            genre: 'RI',
            title: 'From Gold Rush to Boomtown',
            source: 'arcade-original',
            sentences: [
                'In January 1848, carpenter James Marshall spotted shiny metallic flakes in a shallow river channel at Sutter\'s Mill in California.',
                'Although the mill owners tried to keep the discovery quiet, news of gold raced across the country and around the globe.',
                'By 1849, more than eighty thousand newcomers—nicknamed forty-niners—arrived by covered wagon, horseback, and crowded sailing ships.',
                'San Francisco transformed almost overnight from a quiet coastal settlement of a few hundred residents into a bustling port city.',
                'Most miners worked grueling days panning icy streams and found very little gold, yet merchants who sold sturdy boots, shovels, and denim pants grew wealthy.',
                'The sudden population surge sped up California\'s admission as the thirty-first U.S. state in 1850.',
                'However, rapid mining also scarred riverbeds and displaced Native California communities whose lands were overrun.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RI.4.1',
                    prompt: 'Why did merchants often become wealthier than gold miners during the Gold Rush?',
                    choices: [
                        'Every miner needed to buy supplies like boots and shovels even when they found no gold.',
                        'Merchants were the only people allowed to pan in California rivers.',
                        'Sailing ships refused to carry miners to San Francisco.',
                        'Gold was worth less than denim pants in 1848.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [4],
                    explanation: 'Sentence 5 explains most miners found little gold while merchants selling essential supplies grew wealthy.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RI.4.1',
                    prompt: 'Select the sentence that describes the negative costs of rapid Gold Rush mining.',
                    evidenceSentences: [6],
                    explanation: 'Sentence 7 explains rapid mining scarred riverbeds and displaced Native California communities.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RI.4.2',
                    prompt: 'What is the main idea of this historical article?',
                    choices: [
                        'The 1848 gold discovery rapidly reshaped California\'s population, economy, statehood, and environment.',
                        'James Marshall became the richest mayor of San Francisco.',
                        'Covered wagons were faster than sailing ships in 1849.',
                        'Sutter\'s Mill kept its gold discovery secret for ten years.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [2, 3, 5, 6],
                    explanation: 'The article traces how the Gold Rush sparked massive growth, statehood, commerce, and serious human and environmental impacts.'
                }
            ]
        },
        {
            id: 'g4_ri_04',
            grade: 4,
            genre: 'RI',
            title: 'Bioluminescence in the Deep Sea',
            source: 'arcade-original',
            sentences: [
                'More than three thousand feet below the ocean surface lies the midnight zone, where zero sunlight can ever reach.',
                'To survive in pitch blackness, roughly three out of four deep-sea creatures create their own living light through a chemical reaction called bioluminescence.',
                'Inside specialized organs, a molecule named luciferin mixes with oxygen to produce a cool blue-green glow without generating heat.',
                'Different animals use this underwater light show for completely different survival strategies.',
                'The deep-sea anglerfish dangles a glowing lure above its jaws to attract curious prey straight into its mouth.',
                'Meanwhile, certain squid squirt clouds of glowing mucus to dazzle predators while they jet away into the dark.',
                'Marine biologists study these natural light chemicals to develop safer medical tools that help doctors track living cells.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RI.4.1',
                    prompt: 'Why is producing light without heat helpful to deep-sea animals?',
                    choices: [
                        'Their own glowing organs will not burn their bodies in the dark ocean.',
                        'Heat would make the ocean boil in the midnight zone.',
                        'Cold light travels slower than sunlight.',
                        'Anglerfish need ice to attract squid.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [2],
                    explanation: 'Sentence 3 notes that the chemical reaction produces a cool glow inside specialized body organs without generating heat.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RI.4.1',
                    prompt: 'Select the sentence that shows how squid use bioluminescence for defense.',
                    evidenceSentences: [5],
                    explanation: 'Sentence 6 explains squid squirt clouds of glowing mucus to dazzle predators while escaping.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RI.4.2',
                    prompt: 'What is the main idea of "Bioluminescence in the Deep Sea"?',
                    choices: [
                        'Deep-sea animals make chemical light to hunt and escape in total darkness, inspiring human science.',
                        'Sunlight reaches four thousand feet deep in tropical oceans.',
                        'Anglerfish are the only animals that live in the midnight zone.',
                        'All squid glow bright red to warn marine biologists.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [1, 3, 6],
                    explanation: 'The passage explains how bioluminescence works, how deep-sea animals use it to survive, and how scientists apply it.'
                }
            ]
        },
        {
            id: 'g4_ri_05',
            grade: 4,
            genre: 'RI',
            title: 'How Solar Panels Capture Sunlight',
            source: 'arcade-original',
            sentences: [
                'Every hour, the sun beams more energy onto Earth than all of humanity uses in an entire year.',
                'Rooftop solar panels harvest a slice of that clean, renewable energy using thin wafers made from a common sand mineral called silicon.',
                'Each wafer is a photovoltaic cell, meaning it converts packets of sunlight directly into flowing electric current.',
                'When sunlight strikes the silicon layers, tiny particles called electrons are knocked loose and guided along thin metal grid lines.',
                'Because panels produce direct current while home appliances run on alternating current, a device called an inverter translates the power smoothly.',
                'Extra electricity generated on bright afternoons can charge home batteries or flow back into the neighborhood power grid.',
                'Unlike coal or oil plants, solar panels generate electricity silently with zero smoke or air pollution.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RI.4.1',
                    prompt: 'Why is an inverter necessary in a solar-powered home?',
                    choices: [
                        'It converts the panels\' direct current into alternating current that household appliances can use.',
                        'It cleans sand and dust off the silicon wafers.',
                        'It blocks extra sunlight on bright afternoons.',
                        'It burns coal when the neighborhood grid is full.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [4],
                    explanation: 'Sentence 5 explains the inverter translates direct current from the panels into alternating current for appliances.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RI.4.1',
                    prompt: 'Select the sentence that explains what happens to extra solar power made on sunny afternoons.',
                    evidenceSentences: [5],
                    explanation: 'Sentence 6 states extra electricity can charge home batteries or flow back into the neighborhood power grid.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RI.4.2',
                    prompt: 'What is the main idea of "How Solar Panels Capture Sunlight"?',
                    choices: [
                        'Solar panels use silicon cells and inverters to turn sunlight into clean, usable electricity.',
                        'Silicon is rarer than gold and oil.',
                        'Home batteries only work during rainy winters.',
                        'Alternating current comes straight from beach sand.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [1, 2, 6],
                    explanation: 'The article explains how silicon photovoltaic cells and inverters convert sunlight into clean electricity.'
                }
            ]
        },
        {
            id: 'g4_ri_06',
            grade: 4,
            genre: 'RI',
            title: 'The Clever Architecture of Termite Mounds',
            source: 'arcade-original',
            sentences: [
                'Across the hot grasslands of Africa and Australia, tiny blind termites construct towering clay mounds up to twenty feet tall.',
                'For years, people assumed the insects simply piled up dirt randomly, yet slicing a mound open reveals a masterpiece of natural engineering.',
                'Deep underground, termites farm a spongy fungus garden that requires steady warmth and fresh air to survive.',
                'To prevent the nest from overheating in blistering daytime sun, termites build a honeycomb network of vertical chimneys and outer vents.',
                'Warm stale air rises up the central shaft and escapes through porous walls while cooler fresh air sinks into lower tunnels.',
                'Inspired by these self-cooling mounds, architects in Zimbabwe designed an office center that stays comfortable using a fraction of normal air-conditioning energy.',
                'Nature\'s smallest builders proved that smart airflow can beat brute-force machines.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RI.4.1',
                    prompt: 'Why must termites carefully regulate temperature and airflow inside their mounds?',
                    choices: [
                        'Their underground fungus food garden needs steady warmth and fresh air to stay alive.',
                        'Termites want to attract tourists from Australia.',
                        'Cold wind turns clay walls into glass.',
                        'Blind termites cannot dig tunnels without bright sunlight.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [2, 3],
                    explanation: 'Sentence 3 explains their fungus garden requires steady warmth and fresh air, so termites prevent overheating.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RI.4.1',
                    prompt: 'Select the sentence that shows how human builders copied termite mound design.',
                    evidenceSentences: [5],
                    explanation: 'Sentence 6 describes architects in Zimbabwe designing a low-energy office center inspired by self-cooling mounds.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RI.4.2',
                    prompt: 'What is the main idea of "The Clever Architecture of Termite Mounds"?',
                    choices: [
                        'Termite mounds use natural airflow engineering to stay cool and have inspired energy-saving human buildings.',
                        'Termites are the tallest insects living in Africa and Australia.',
                        'Office centers in Zimbabwe are built entirely out of clay.',
                        'Fungus gardens only grow above twenty feet high.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [1, 4, 5],
                    explanation: 'The passage highlights the natural ventilation engineering of termite mounds and its real-world architectural impact.'
                }
            ]
        },
        {
            id: 'g4_rl_07',
            grade: 4,
            genre: 'RL',
            title: 'The North Wind and the Sun (Aesop)',
            source: 'project-gutenberg',
            sentences: [
                'The North Wind and the Sun argued over which of them possessed greater strength across the open valley.',
                'Below them, a traveler walked along a winding road wearing a thick wool cloak fastened around his shoulders.',
                'They agreed that whoever could persuade the traveler to remove his cloak first would be declared the stronger.',
                'The North Wind went first, roaring through the trees with freezing gusts that rattled every branch.',
                'Yet the harder the wind blew, the more tightly the shivering traveler wrapped the heavy cloak around himself.',
                'Next, the Sun stepped from behind a cloud and sent gentle, steady warmth down onto the road.',
                'Soon the traveler grew comfortable, unfastened his heavy cloak, and carried it draped over one arm.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RL.4.1',
                    prompt: "Why did the North Wind's fierce gusts fail to remove the traveler's cloak?",
                    choices: [
                        'The freezing wind made the traveler cold, so he held the cloak even closer.',
                        'The traveler tied his cloak to a tall oak tree beside the winding road.',
                        'The North Wind blew only at night when the traveler was indoors.',
                        'The wool cloak was too heavy for any wind to lift off the ground.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [4],
                    explanation: 'Sentence 5 explains that the harder the wind blew, the more tightly the shivering traveler wrapped his cloak.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RL.4.1',
                    prompt: 'Select the sentence that shows the exact rule the Wind and the Sun agreed on.',
                    evidenceSentences: [2],
                    explanation: 'Sentence 3 states they agreed whoever made the traveler remove his cloak first was stronger.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RL.4.2',
                    prompt: 'What theme best summarizes this classic fable?',
                    choices: [
                        'Gentle persuasion succeeds where harsh force only meets resistance.',
                        'Wool cloaks are useful only during winter mountain storms.',
                        'The Sun and the Wind never share the same sky.',
                        'Travelers should avoid winding valley roads in afternoon.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [4, 5, 6],
                    explanation: 'Forceful gusts made the traveler resist, while gentle warmth convinced him to take off his cloak.'
                }
            ]
        }
    ];

    const GRADE_5_PASSAGES = [
        {
            id: 'g5_rl_01',
            grade: 5,
            genre: 'RL',
            title: 'The Cedar Violin',
            source: 'arcade-original',
            sentences: [
                'When fifth-grader Marcus inherited his great-grandmother\'s cedar violin, its varnish was dull and two strings hung curled like loose ribbons.',
                'Several classmates urged him to trade it for a gleaming factory instrument before orchestra auditions began in November.',
                'Instead, Marcus carried the battered case to Ms. Sato\'s tiny violin workshop on Fifth Street and asked if the wood still had a voice.',
                'Ms. Sato tapped the cedar belly gently with her knuckle, listening closely before announcing that the century-old spruce soundpost remained completely solid.',
                'Over four Saturday mornings, Marcus watched her plane a new maple bridge, polish the pegs, and tighten fresh steel strings one careful turn at a time.',
                'When Marcus finally drew his horsehair bow across the A string, a rich, honey-warm tone floated through the quiet shop.',
                'Walking into auditions that Friday, Marcus felt steadier than ever, knowing he was carrying both his own hard practice and four generations of music.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RL.5.1',
                    prompt: 'Why did Marcus refuse his classmates\' advice to trade the old violin for a gleaming new one?',
                    choices: [
                        'He valued his family\'s heirloom and believed its older wood could be restored to play beautifully.',
                        'Factory violins were banned from November orchestra auditions.',
                        'Ms. Sato told him new violins cannot use steel strings.',
                        'He did not plan to attend the orchestra auditions.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [2, 6],
                    explanation: 'Marcus asked whether the old wood still had a voice and felt proud carrying four generations of family music.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RL.5.1',
                    prompt: 'Select the sentence that provides the exact quote or detail showing how Ms. Sato checked the violin\'s condition.',
                    evidenceSentences: [3],
                    explanation: 'Sentence 4 details how Ms. Sato tapped the cedar belly with her knuckle and verified the century-old spruce soundpost was solid.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RL.5.2',
                    prompt: 'Which two themes work together in "The Cedar Violin"?',
                    choices: [
                        'Patience and craftsmanship can restore hidden value, and honoring family heritage builds confidence.',
                        'Brand-new tools always outperform antiques, and auditions should be held on Saturdays.',
                        'Violin shops are quieter than schools, and maple wood is softer than cedar.',
                        'Classmates rarely give helpful advice, and orchestra is harder than solo music.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [4, 5, 6],
                    explanation: 'The story weaves together patient restoration of hidden value and the confidence Marcus draws from his family heritage.'
                }
            ]
        },
        {
            id: 'g5_rl_02',
            grade: 5,
            genre: 'RL',
            title: 'The Tidepool Mapmakers',
            source: 'arcade-original',
            sentences: [
                'At six in the morning, low tide exposed a glittering labyrinth of basalt pools along the rocky headland at Crystal Cove.',
                'Zara and her older brother Eli stepped carefully around mossy ledges, clutching waterproof clipboards for their citizen-science survey.',
                'Zara raced ahead, eager to tally more purple sea stars than last summer\'s record, until Eli called her back to a shadowed crevice.',
                'Kneeling beside the pool, Eli pointed out a translucent decorator crab camouflaged with tiny sprigs of pink coralline algae.',
                'He reminded Zara that rushing for a high count meant missing the quiet details that told scientists whether the reef was truly healthy.',
                'Slowing her pace, Zara sketched each pool\'s water temperature, kelp cover, and tiny hermit crabs in neat ink columns.',
                'By the time the rising surf nudged them toward the dry sand, her notebook held far fewer hurried tallies—and twice as many meaningful discoveries.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RL.5.1',
                    prompt: 'How did Zara\'s approach to the tidepool survey change between the beginning and the end?',
                    choices: [
                        'She shifted from rushing for a big count to observing carefully and recording rich scientific details.',
                        'She stopped collecting data and decided to swim in the rising surf.',
                        'She focused only on counting purple sea stars faster than Eli.',
                        'She left her waterproof clipboard on the basalt ledges.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [2, 5, 6],
                    explanation: 'At first Zara raced to beat a tally record, but after Eli\'s reminder she slowed down and captured meaningful reef details.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RL.5.1',
                    prompt: 'Select the sentence that accurately explains why Eli warned Zara not to rush.',
                    evidenceSentences: [4],
                    explanation: 'Sentence 5 explains rushing for a high count meant missing quiet details showing whether the reef was truly healthy.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RL.5.2',
                    prompt: 'What central theme does this story express?',
                    choices: [
                        'Slow, attentive observation reveals deeper understanding than chasing quick numbers.',
                        'Older brothers always know more marine biology than younger sisters.',
                        'Low tide at Crystal Cove is too dangerous for fifth graders.',
                        'Purple sea stars are rarer than decorator crabs.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [4, 6],
                    explanation: 'Zara discovered that slowing down yielded far richer, more meaningful scientific observations than hurried counting.'
                }
            ]
        },
        {
            id: 'g5_rl_03',
            grade: 5,
            genre: 'RL',
            title: 'The Debate Over Oak Park',
            source: 'arcade-original',
            sentences: [
                'When the city council proposed paving half of Oak Park for an extra commuter parking lot, fifth-grade reporter Hannah decided to investigate both sides.',
                'At the neighborhood bakery, shop owners explained that customers struggled to find parking on busy weekday mornings and worried sales would drop.',
                'Across the street at the community garden, parents and elders countered that the century-old oak canopy cooled the entire block during scorching August heatwaves.',
                'Instead of writing an angry one-sided editorial, Hannah printed interviews from both groups side by side in the school\'s civic newsletter.',
                'She also included a map she found on the city website showing an empty municipal lot just two blocks east that only needed crosswalk signs and evening lighting.',
                'At Tuesday\'s council meeting, residents from both sides held up Hannah\'s newsletter and rallied around renovating the east lot instead.',
                'Walking home under the rustling oaks, Hannah realized that fair reporting does not just spotlight a conflict—it can illuminate common ground.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RL.5.1',
                    prompt: 'Why did both shop owners and park defenders support Hannah\'s solution at the council meeting?',
                    choices: [
                        'Renovating the empty east lot solved the parking shortage while preserving the shady oak trees.',
                        'Hannah promised the bakery free advertising in every school newsletter.',
                        'The city council canceled all weekday morning traffic.',
                        'The elders agreed to cut down half of the oak trees.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [1, 2, 4, 5],
                    explanation: 'Using the empty east lot with safe crosswalks and lighting met merchants\' parking needs without paving Oak Park.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RL.5.1',
                    prompt: 'Select the sentence that states the alternative solution Hannah uncovered through research.',
                    evidenceSentences: [4],
                    explanation: 'Sentence 5 details the empty municipal lot two blocks east needing only crosswalk signs and evening lighting.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RL.5.2',
                    prompt: 'What is the central theme of "The Debate Over Oak Park"?',
                    choices: [
                        'Listening fairly to every perspective and researching facts can unite a community around creative solutions.',
                        'School newsletters have more legal power than city councils.',
                        'Parking lots are always less important than bakeries.',
                        'August heatwaves only happen near community gardens.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [3, 6],
                    explanation: 'Hannah\'s balanced journalism and factual research helped opposing neighbors find common ground.'
                }
            ]
        },
        {
            id: 'g5_rl_04',
            grade: 5,
            genre: 'RL',
            title: 'The Midnight Greenhouse',
            source: 'arcade-original',
            sentences: [
                'When a surprise March frost warning flashed across the evening news, Amara remembered the forty tender tomato seedlings sitting inside the school courtyard greenhouse.',
                'Because the thermostat heater had broken earlier that week, freezing midnight air would blacken every stem before sunrise.',
                'Amara called her science partner Ben, and both families drove back to campus with flashlights, clean milk jugs, and old fleece blankets.',
                'Following a trick from their thermal-energy unit, they filled the plastic jugs with hot tap water and arranged them tightly around the seedling trays.',
                'Then they draped fleece blankets over the PVC hoops to trap the rising warmth inside like a miniature thermos.',
                'At seven the next morning, frost sparkled across the courtyard grass while the thermometer inside the blanket tent still read a cozy forty-eight degrees.',
                'Seeing every green leaf standing tall, Ben grinned and said their science notes had officially earned an A in real life.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RL.5.1',
                    prompt: 'How did the hot water jugs and fleece blankets work together to save the seedlings?',
                    choices: [
                        'The hot water released heat slowly while the blankets insulated the tent and trapped that warmth.',
                        'The plastic jugs froze solid to block the wind from entering the courtyard.',
                        'The fleece blankets powered the broken electric thermostat heater.',
                        'The flashlights gave the tomatoes enough sunlight to grow overnight.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [3, 4],
                    explanation: 'Sentences 4 and 5 show the hot water provided thermal energy and the blankets trapped the rising warmth like a thermos.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RL.5.1',
                    prompt: 'Select the sentence that provides measurable proof that their overnight rescue worked.',
                    evidenceSentences: [5],
                    explanation: 'Sentence 6 contrasts the frost outside with the 48-degree thermometer reading inside the blanket tent.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RL.5.2',
                    prompt: 'Which statement best captures the theme of this story?',
                    choices: [
                        'Applying classroom science with quick teamwork can solve real-world emergencies.',
                        'School greenhouses should never grow tomato seedlings in March.',
                        'Thermostat heaters are less reliable than plastic milk jugs.',
                        'Weather forecasts are only useful for farmers.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [3, 6],
                    explanation: 'Amara and Ben turned their thermal-energy science lesson into a practical, team-powered rescue.'
                }
            ]
        },
        {
            id: 'g5_rl_05',
            grade: 5,
            genre: 'RL',
            title: 'The Chessboard in the Plaza',
            source: 'arcade-original',
            sentences: [
                'Every Sunday afternoon, retired postal carrier Mr. Okafor set up a worn wooden chessboard beside the fountain in Echo Park.',
                'Fifth-grader Owen had won three trophies in his school chess club, so he assumed he could beat the quiet older man in ten minutes flat.',
                'Instead, Mr. Okafor calmly sacrificed a pawn on move six, lured Owen\'s queen into a crowded corner, and declared checkmate five moves later.',
                'Stung by the quick defeat, Owen nearly stomped off, until Mr. Okafor reset the pieces and invited him to replay just the last four turns together.',
                'For the next month, Owen returned every Sunday, losing seven games in a row while learning to spot hidden forks and protect his king before attacking.',
                'On the fifth Sunday, Owen finally forced a hard-fought draw, and Mr. Okafor shook his hand with a proud nod.',
                'Owen packed away his notebook of chess diagrams, realizing that one humbling mentor was worth more than a shelf of easy trophies.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RL.5.1',
                    prompt: 'What caused Owen to lose his very first game against Mr. Okafor so quickly?',
                    choices: [
                        'Overconfidence led him to chase a sacrificed pawn and trap his own queen.',
                        'He had never played chess before visiting Echo Park.',
                        'Mr. Okafor moved two pieces during a single turn.',
                        'Noise from the plaza fountain distracted Owen.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [1, 2],
                    explanation: 'Owen assumed an easy win, took the bait of a sacrificed pawn, and let his queen get trapped in a corner.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RL.5.1',
                    prompt: 'Select the sentence that shows Owen\'s perseverance after losing repeatedly.',
                    evidenceSentences: [4],
                    explanation: 'Sentence 5 shows Owen returned every Sunday for a month despite losing seven straight games so he could learn.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RL.5.2',
                    prompt: 'What central theme does Owen discover by the end of the story?',
                    choices: [
                        'Humble persistence and learning from tough opponents lead to true growth.',
                        'School chess trophies are meaningless unless won in a park.',
                        'Sacrificing a pawn always guarantees checkmate in five moves.',
                        'A draw in chess is better than ever winning a game.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [4, 6],
                    explanation: 'Owen grew by setting aside ego, studying his losses with a skilled mentor, and persisting through setbacks.'
                }
            ]
        },
        {
            id: 'g5_rl_06',
            grade: 5,
            genre: 'RL',
            title: 'The Paper Crane Mural',
            source: 'arcade-original',
            sentences: [
                'When fifth-graders planned a hallway mural to welcome new transfer students, everyone voted to hang one thousand folded paper cranes across the main stairwell.',
                'By Wednesday afternoon, however, the art table held only two hundred cranes, and several students groaned that their fingers ached from folding tiny squares.',
                'Project captain Chloe felt panic rising because the welcome assembly was scheduled for Friday morning.',
                'Studying the tangled pile of half-folded paper, Chloe realized each student was starting from scratch on every single crease instead of working like an assembly line.',
                'She reorganized the club into four stations: precise valley-folders, wing-shapers, thread-stringers, and quality checkers who rescued crumpled birds.',
                'Almost immediately, laughter replaced groans as finished cranes streamed smoothly down the table and rose in shimmering rainbow arcs above the stairs.',
                'At Friday\'s assembly, the new students gazed up in wonder, while Chloe learned that smart organization can make an overwhelming goal achievable.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RL.5.1',
                    prompt: 'Why did the crane project suddenly speed up after Chloe reorganized the club?',
                    choices: [
                        'Splitting the work into specialized stations let each student repeat one step smoothly and accurately.',
                        'Chloe folded the remaining eight hundred cranes by herself overnight.',
                        'They lowered their goal from one thousand cranes to two hundred.',
                        'The welcome assembly was postponed until the next month.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [3, 4, 5],
                    explanation: 'Moving from individual scratch folding to four specialized assembly-line stations eliminated bottlenecks and boosted morale.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RL.5.1',
                    prompt: 'Select the sentence that lists the exact four roles Chloe created for her team.',
                    evidenceSentences: [4],
                    explanation: 'Sentence 5 names all four stations: valley-folders, wing-shapers, thread-stringers, and quality checkers.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RL.5.2',
                    prompt: 'What is the central theme of "The Paper Crane Mural"?',
                    choices: [
                        'Smart systems and shared roles can turn an overwhelming group task into joyful success.',
                        'Origami cranes should only be folded by fifth-grade art captains.',
                        'Rainbow colors look better in stairwells than single-color murals.',
                        'Assemblies should never be scheduled on Friday mornings.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [4, 5, 6],
                    explanation: 'Chloe discovered that thoughtful organization and divided teamwork made a massive project achievable and fun.'
                }
            ]
        },
        {
            id: 'g5_ri_01',
            grade: 5,
            genre: 'RI',
            title: 'The Underground Web of Forests',
            source: 'arcade-original',
            sentences: [
                'Walking through an ancient forest, visitors see tall trunks standing apart, yet beneath the soil those trees are tightly linked in a living network.',
                'Threadlike underground fungi called mycorrhizae wrap around tree roots, trading soil minerals like phosphorus and nitrogen for sweet carbon sugars made by sunlit leaves.',
                'Because a single fungal mat can connect dozens of neighboring trees, ecologists have nicknamed this subterranean system the "Wood Wide Web."',
                'In controlled isotope experiments, forest scientists tracked carbon moving from towering sunlit Douglas firs through fungal threads straight into shaded saplings struggling below.',
                'The network also carries chemical warning signals: when beetles attack one tree, connected neighbors receive the alert and ramp up bitter defensive compounds in their needles.',
                'However, clear-cutting old hub trees can sever these underground highways, making it much harder for young forests to recover after droughts or storms.',
                'Understanding this hidden cooperation is reshaping how foresters protect whole ecosystems rather than treating each tree as a lone island.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RI.5.1',
                    prompt: 'Why is the relationship between trees and mycorrhizal fungi considered mutually beneficial?',
                    choices: [
                        'Fungi deliver soil minerals to trees, while trees supply the fungi with carbon sugars from photosynthesis.',
                        'Fungi shade tall Douglas firs from bright sunlight.',
                        'Trees eat the fungi whenever beetles attack their needles.',
                        'Clear-cutting makes both trees and fungi grow faster.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [1],
                    explanation: 'Sentence 2 explains fungi trade soil minerals (phosphorus and nitrogen) for sweet carbon sugars made by sunlit leaves.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RI.5.1',
                    prompt: 'Select the sentence that provides experimental proof that older trees share nutrients with young shaded trees.',
                    evidenceSentences: [3],
                    explanation: 'Sentence 4 cites controlled isotope experiments tracking carbon moving from sunlit Douglas firs into shaded saplings.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RI.5.2',
                    prompt: 'Which two main ideas are developed in this article?',
                    choices: [
                        'Underground fungal networks let trees share nutrients and pest warnings, and protecting old hub trees keeps whole forests resilient.',
                        'Douglas firs are the only trees with roots, and beetles prefer bitter needles.',
                        'Forests grow better without sunlight, and soil minerals come from rainstorms.',
                        'Ecologists invented the internet, and young saplings never need phosphorus.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [3, 4, 5, 6],
                    explanation: 'The article develops both how the fungal network shares nutrients/warnings and why protecting hub trees matters for ecosystem health.'
                }
            ]
        },
        {
            id: 'g5_ri_02',
            grade: 5,
            genre: 'RI',
            title: 'How the U.S. Constitution Balances Power',
            source: 'arcade-original',
            sentences: [
                'When delegates gathered in Philadelphia in 1787 to draft the U.S. Constitution, they wanted a government strong enough to unite thirteen states yet unable to become a tyranny.',
                'To prevent any single ruler or group from seizing total control, the framers divided federal authority among three distinct branches: legislative, executive, and judicial.',
                'Congress, the legislative branch, writes national laws and controls government spending, while the president leads the executive branch that carries those laws out.',
                'The Supreme Court and federal courts form the judicial branch, interpreting the Constitution and deciding whether laws violate citizens\' rights.',
                'Each branch also holds built-in checks and balances over the others: the president can veto a bill, Congress can override a veto with a two-thirds vote, and courts can strike down unconstitutional laws.',
                'Although this system can make lawmaking slower than a single ruler\'s decree, the framers viewed careful debate and compromise as vital armor for liberty.',
                'More than two centuries later, that balance of separated powers still guides how Americans govern themselves.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RI.5.1',
                    prompt: 'Why did the framers accept a slower lawmaking process instead of giving one leader total authority?',
                    choices: [
                        'They believed debate, compromise, and shared checks were essential to prevent tyranny and protect liberty.',
                        'They did not have enough paper in Philadelphia to write faster laws.',
                        'The thirteen states refused to elect a president.',
                        'The Supreme Court only met once every two centuries.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [0, 1, 5],
                    explanation: 'Sentences 1, 2, and 6 explain the framers designed separated powers and debate as protection against tyranny.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RI.5.1',
                    prompt: 'Select the sentence that gives specific examples of how the three branches check each other\'s power.',
                    evidenceSentences: [4],
                    explanation: 'Sentence 5 lists presidential vetoes, two-thirds congressional overrides, and judicial review striking down unconstitutional laws.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RI.5.2',
                    prompt: 'Which two main ideas best summarize this passage?',
                    choices: [
                        'The Constitution divides government into three specialized branches, and checks and balances protect liberty by preventing abuse of power.',
                        'Philadelphia was the largest city in 1787, and Congress writes more bills than the president.',
                        'Vetoes happen every week, and judges are elected by thirteen states.',
                        'Slow lawmaking stops all compromise, and the executive branch controls spending.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [1, 4, 5],
                    explanation: 'The passage centers on both the three-branch division of duties and how checks and balances safeguard liberty.'
                }
            ]
        },
        {
            id: 'g5_ri_03',
            grade: 5,
            genre: 'RI',
            title: 'Engineering the Panama Canal',
            source: 'arcade-original',
            sentences: [
                'Before 1914, a cargo ship sailing from New York to San Francisco had to brave eight thousand extra miles of stormy seas around the southern tip of South America.',
                'Carving a fifty-mile waterway across the narrow Isthmus of Panama promised to slice that voyage nearly in half, yet early French builders were defeated by landslides and deadly tropical diseases.',
                'When American engineers took over in 1904, chief sanitary officer Dr. William Gorgas first attacked the root medical crisis by draining stagnant swamps and screening homes against disease-carrying mosquitoes.',
                'Once yellow fever and malaria were brought under control, tens of thousands of workers—primarily from the Caribbean—excavated millions of tons of rock through the rugged Culebra Cut.',
                'Rather than digging the entire canal at sea level, engineers built massive concrete chambers called locks that use gravity-fed lake water to lift ships eighty-five feet over the continental divide and lower them back down.',
                'Since opening in August 1914, the Panama Canal has transformed global trade, though modern droughts now challenge engineers to conserve every gallon of lock water.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RI.5.1',
                    prompt: 'Why was Dr. William Gorgas\'s mosquito-control campaign essential before major digging could succeed?',
                    choices: [
                        'Stopping yellow fever and malaria kept the huge workforce healthy enough to finish the excavation.',
                        'Mosquitoes were chewing through the concrete lock gates.',
                        'Draining swamps automatically carved the fifty-mile waterway.',
                        'Ships could not sail around South America during mosquito season.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [1, 2, 3],
                    explanation: 'Tropical diseases had defeated earlier builders; controlling mosquitoes allowed tens of thousands of workers to excavate the canal.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RI.5.1',
                    prompt: 'Select the sentence that explains how the canal moves ships over the high terrain without digging to sea level.',
                    evidenceSentences: [4],
                    explanation: 'Sentence 5 explains massive concrete locks use gravity-fed lake water to lift ships 85 feet over the divide and lower them down.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RI.5.2',
                    prompt: 'Which two main ideas are supported by this passage?',
                    choices: [
                        'Building the Panama Canal required both public-health breakthroughs and clever lock engineering, and it still shapes global trade today.',
                        'French engineers finished the canal in 1904, and South America has no storms.',
                        'Gravity cannot move ships uphill, and Caribbean workers only built homes.',
                        'Sea-level canals need more droughts, and New York is closer to Panama than San Francisco.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [2, 4, 5],
                    explanation: 'The passage highlights both the medical/engineering breakthroughs that built the canal and its lasting global trade impact.'
                }
            ]
        },
        {
            id: 'g5_ri_04',
            grade: 5,
            genre: 'RI',
            title: 'The James Webb Space Telescope',
            source: 'arcade-original',
            sentences: [
                'Orbiting a million miles beyond Earth, the James Webb Space Telescope acts like a cosmic time machine peering back toward the universe\'s earliest stars.',
                'Because light from distant galaxies has stretched into invisible infrared wavelengths during its billions-of-years journey, Webb\'s instruments are tuned specifically to detect heat-like infrared glow.',
                'To capture faint signals, engineers crafted a twenty-one-foot primary mirror from eighteen gold-coated hexagons that folded neatly inside a rocket fairing like origami.',
                'Because stray warmth from the Sun or Earth would blind infrared sensors, Webb deploys a tennis-court-sized, five-layer sunshield that keeps its mirrors near minus 380 degrees Fahrenheit.',
                'Unlike the Hubble Space Telescope, Webb orbits far too distant for astronauts to visit for repairs, so every hinge, latch, and mirror motor had to unfold flawlessly on the first try.',
                'Since delivering its first crisp images in 2022, Webb has revealed ancient galaxies, analyzed exoplanet atmospheres, and opened a bold new chapter in astronomy.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RI.5.1',
                    prompt: 'Why did Webb\'s engineers build a five-layer sunshield as large as a tennis court?',
                    choices: [
                        'Without extreme cold, heat from the Sun and Earth would overwhelm Webb\'s infrared detectors.',
                        'Astronauts needed shade while repairing the gold hexagons in orbit.',
                        'The sunshield acts like a sail to push the telescope back to Earth.',
                        'Gold mirrors melt instantly at minus 380 degrees Fahrenheit.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [1, 3],
                    explanation: 'Sentence 4 explains stray warmth from the Sun or Earth would blind Webb\'s heat-sensing infrared instruments.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RI.5.1',
                    prompt: 'Select the sentence that explains why every unfolding mechanism on Webb had to work perfectly without a second chance.',
                    evidenceSentences: [4],
                    explanation: 'Sentence 5 explains Webb orbits too far for astronaut repair visits, so every hinge, latch, and motor had to work on the first try.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RI.5.2',
                    prompt: 'Which two main ideas best summarize this article?',
                    choices: [
                        'Webb uses specialized infrared optics and extreme-cold engineering to study distant space, and its design succeeded despite being too far for repairs.',
                        'Hubble is larger than a tennis court, and origami rockets fly faster than light.',
                        'Gold is colder than space, and exoplanets only exist near Earth.',
                        'Astronauts repaired Webb in 2022, and infrared light is brighter than sunlight.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [1, 2, 3, 5],
                    explanation: 'The article explains both Webb\'s infrared/sunshield engineering and how its flawless deployment unlocked new cosmic discoveries.'
                }
            ]
        },
        {
            id: 'g5_ri_05',
            grade: 5,
            genre: 'RI',
            title: 'How Kelp Forests Guard the Coast',
            source: 'arcade-original',
            sentences: [
                'Just offshore from California\'s sandy beaches, towering underwater stands of giant kelp grow up to two feet in a single sunny day, creating lush marine forests.',
                'Instead of roots, kelp anchors itself to rocky reefs with tangled structures called holdfasts, while tiny gas-filled bladders keep its golden blades floating toward sunlight.',
                'Hundreds of species—from leopard sharks and rockfish to harbor seals—depend on this swaying canopy for shelter, nurseries, and food.',
                'Kelp forests also serve as natural coastal shock absorbers by slowing pounding ocean swells before they erode cliffs and beaches, while absorbing dissolved carbon dioxide from seawater.',
                'Yet this delicate food web depends heavily on predators like sea otters and sunflower sea stars that keep spiny purple sea urchins from multiplying out of control.',
                'When predator populations plummet, hungry urchin swarms can mow down entire kelp beds into barren rock floors within months.',
                'Today, marine scientists and volunteer divers work together to protect predators and replant kelp spores so California\'s underwater forests stay thriving.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RI.5.1',
                    prompt: 'What happens to a kelp forest ecosystem if sea otters and sea stars disappear from a reef?',
                    choices: [
                        'Unchecked purple sea urchin swarms overgraze the kelp and turn the forest into barren rock.',
                        'Kelp holdfasts float away because gas bladders stop working.',
                        'Leopard sharks begin planting kelp spores along the cliffs.',
                        'Ocean swells immediately stop reaching California beaches.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [4, 5],
                    explanation: 'Sentences 5 and 6 explain that without predators, purple sea urchins multiply and mow down entire kelp beds into barren rock.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RI.5.1',
                    prompt: 'Select the sentence that explains two ways kelp forests benefit coastlines and the planet beyond housing sea animals.',
                    evidenceSentences: [3],
                    explanation: 'Sentence 4 notes kelp slows pounding swells to prevent erosion and absorbs dissolved carbon dioxide from seawater.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RI.5.2',
                    prompt: 'Which two main ideas are developed in "How Kelp Forests Guard the Coast"?',
                    choices: [
                        'Kelp forests provide vital marine habitat and coastal protection, and keeping predator-prey balance is essential to save them from urchin barrens.',
                        'Kelp uses deep roots to grow in sand, and purple sea urchins make ocean swells stronger.',
                        'Volunteer divers only work in winter, and rockfish eat carbon dioxide.',
                        'California cliffs never erode, and gas bladders sink kelp blades.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [2, 3, 4, 6],
                    explanation: 'The article covers both the ecological/coastal benefits of kelp forests and why balanced predators are vital to their survival.'
                }
            ]
        },
        {
            id: 'g5_ri_06',
            grade: 5,
            genre: 'RI',
            title: 'The Science of Sourdough Bread',
            source: 'arcade-original',
            sentences: [
                'Long before grocery stores sold packets of instant yeast, ancient bakers discovered that a simple jar of flour and water left on the counter could magically rise into crusty bread.',
                'That living bubbly mixture, called a sourdough starter, is actually a thriving microscopic ecosystem of wild yeasts and friendly lactic acid bacteria.',
                'As bakers feed the starter fresh flour, wild yeasts feast on starch sugars and exhale tiny pockets of carbon dioxide gas that puff up the stretchy gluten dough.',
                'At the same time, lactic acid bacteria produce mild organic acids that give sourdough its signature tangy flavor while naturally keeping harmful mold from spoiling the loaf.',
                'Slow fermentation—often lasting twelve to twenty-four hours in a cool kitchen—also breaks down complex grain molecules, making minerals easier for our bodies to absorb.',
                'When the shaped dough enters a scorching hot oven, trapped gas bubbles expand rapidly in a burst bakers call "oven spring," setting the airy crumb inside a crackling golden crust.',
                'Every slice of sourdough is proof that everyday cooking is really delicious microbiology in action.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RI.5.1',
                    prompt: 'How do wild yeasts and lactic acid bacteria play different roles in a sourdough starter?',
                    choices: [
                        'Wild yeasts create carbon dioxide bubbles that lift the dough, while bacteria add tangy flavor and help prevent mold.',
                        'Wild yeasts cool the oven, while bacteria turn flour into instant grocery packets.',
                        'Bacteria make the crust golden, while yeasts remove all minerals from the grain.',
                        'Both microbes only begin working after the bread is sliced.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [2, 3],
                    explanation: 'Sentence 3 explains yeasts exhale carbon dioxide to puff the dough, while Sentence 4 explains bacteria create tangy acids that block mold.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RI.5.1',
                    prompt: 'Select the sentence that explains the exact cause of "oven spring" during baking.',
                    evidenceSentences: [5],
                    explanation: 'Sentence 6 states trapped gas bubbles expand rapidly in the scorching oven, creating "oven spring" and an airy crumb.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RI.5.2',
                    prompt: 'Which two main ideas best capture this article?',
                    choices: [
                        'Sourdough relies on cooperation between wild yeasts and bacteria to rise and flavor dough, and slow fermentation plus oven heat create nutritious, airy bread.',
                        'Instant yeast was invented in ancient times, and mold makes bread taste tangy.',
                        'Cool kitchens stop fermentation completely, and gluten dissolves in hot ovens.',
                        'Grocery stores refuse to sell flour starters, and sourdough takes ten minutes to bake.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [1, 2, 4, 5],
                    explanation: 'The passage explains both the yeast-bacteria partnership and how slow fermentation and oven heat shape sourdough bread.'
                }
            ]
        },
        {
            id: 'g5_rl_07',
            grade: 5,
            genre: 'RL',
            title: 'The Bundle of Sticks (Aesop)',
            source: 'project-gutenberg',
            sentences: [
                'An elderly woodcarver noticed that his three apprentices spent more time arguing over tools than helping one another finish orders.',
                'One evening, he gathered a dozen slender birch sticks, tied them tightly together with twine, and placed the bundle on the workbench.',
                'He challenged each apprentice to snap the tied bundle across his knee using all his strength.',
                'The first apprentice strained with red cheeks, the second tried bracing his shoulder, and the third pulled with both hands, yet the bundle barely bent.',
                'Without saying a word, the woodcarver untied the twine and handed each apprentice four single sticks from the pile.',
                'With a light flick of their wrists, the apprentices snapped every single stick in half within seconds.',
                'The woodcarver smiled and explained that people, like birch sticks, are easily broken when divided but remarkably strong when united.'
            ],
            questions: [
                {
                    id: 'q1',
                    skill: 'inference',
                    type: 'mcq',
                    standard: 'RL.5.1',
                    prompt: 'Why did the woodcarver wait until after all three apprentices failed before untying the bundle?',
                    choices: [
                        'He wanted them to experience how strong the sticks were together before seeing how fragile one stick was alone.',
                        'He forgot where he had placed the workshop knife needed to cut the twine.',
                        'He hoped the third apprentice would injure his knee on the thick birch wood.',
                        'He needed the apprentices to break the sticks into kindling for the stove.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [3, 4, 6],
                    explanation: 'By letting them test the tied bundle first and the single sticks second, the woodcarver made the contrast unforgettable.'
                },
                {
                    id: 'q2',
                    skill: 'evidence',
                    type: 'evidence',
                    standard: 'RL.5.1',
                    prompt: 'Select the sentence that describes the problem in the workshop before the lesson.',
                    evidenceSentences: [0],
                    explanation: 'Sentence 1 explains that the three apprentices spent more time arguing over tools than helping one another.'
                },
                {
                    id: 'q3',
                    skill: 'main_idea',
                    type: 'mcq',
                    standard: 'RL.5.2',
                    prompt: 'Which theme best captures the message of the story?',
                    choices: [
                        'Cooperation gives a group strength that individuals working against one another cannot match.',
                        'Birch wood should never be tied with twine before carving furniture.',
                        'Apprentices learn faster when they work alone in separate rooms.',
                        'Older craftspeople are always physically stronger than younger workers.'
                    ],
                    answerIndex: 0,
                    evidenceSentences: [5, 6],
                    explanation: 'The woodcarver compares the apprentices to the sticks: fragile when divided, strong when united.'
                }
            ]
        }
    ];

    function createReadingRng(seed) {
        let s = (Number(seed) >>> 0) || 1;
        return function nextRand() {
            s = (s + 0x6D2B79F5) >>> 0;
            let t = Math.imul(s ^ (s >>> 15), 1 | s);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function pickReading(arr, rng) {
        return arr[Math.floor(rng() * arr.length) % arr.length];
    }

    function shuffleReading(arr, rng) {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            const tmp = copy[i];
            copy[i] = copy[j];
            copy[j] = tmp;
        }
        return copy;
    }

    const READING_TEMPLATES = [
        {
            id: 'rd_g3_rl_central_message',
            grade: 3,
            genre: 'RL',
            standard: 'RL.3.2',
            source: 'arcade-original',
            skillId: 'ela_reading',
            slots: {
                cases: [
                    {
                        scenario: 'Leo practiced tying his hiking boots every evening until he could help his younger sister tie hers on camp day.',
                        answer: 'Steady practice helps you grow and support others.',
                        distractors: ['Hiking boots are always too tight at camp.', 'Older brothers should never go camping.', 'Learning a new skill happens in one second.']
                    },
                    {
                        scenario: 'When rain flooded the garden path, Maya and her neighbors laid flat stones together so everyone could reach the tomatoes.',
                        answer: 'Working together solves problems for the whole community.',
                        distractors: ['Tomatoes only grow during heavy rainstorms.', 'Flat stones should stay hidden under mud.', 'Neighbors should garden alone on sunny days.']
                    },
                    {
                        scenario: 'Sam returned a lost library book he found on the bench, and the librarian thanked him for protecting a story others wanted to read.',
                        answer: 'Honesty and care help everyone share resources fairly.',
                        distractors: ['Library benches are only for holding heavy books.', 'Stories disappear if left outside overnight.', 'Librarians prefer buying brand-new benches.']
                    }
                ]
            },
            expand(rng) {
                const c = pickReading(this.slots.cases, rng);
                const choices = shuffleReading([c.answer, ...c.distractors], rng);
                const explain = `The characters' actions show the central message: ${c.answer}`;
                return {
                    id: `${this.id}:${c.scenario.slice(0, 16).replace(/\s+/g, '_')}`,
                    templateId: this.id,
                    grade: this.grade,
                    genre: this.genre,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `Read: "${c.scenario}" What is the central message of this story?`,
                    choices,
                    answer: c.answer,
                    answerIndex: choices.indexOf(c.answer),
                    explain,
                    explanation: explain
                };
            }
        },
        {
            id: 'rd_g3_ri_key_detail',
            grade: 3,
            genre: 'RI',
            standard: 'RI.3.1',
            source: 'arcade-original',
            skillId: 'ela_reading',
            slots: {
                cases: [
                    {
                        scenario: 'Sea otters wrap themselves in giant kelp fronds before napping so ocean currents do not carry them away.',
                        question: 'Why do sea otters wrap themselves in kelp before napping?',
                        answer: 'To keep ocean currents from carrying them away',
                        distractors: ['To hide from bright midday sunlight', 'To catch flying seabirds near shore', 'To make the cold water warmer']
                    },
                    {
                        scenario: 'Honeybees perform a figure-eight waggle dance inside the hive to tell other bees the direction and distance to blooming flowers.',
                        question: 'What information does a honeybee waggle dance share?',
                        answer: 'The direction and distance to blooming flowers',
                        distractors: ['The temperature of winter snow outside', 'The weight of every honeycomb cell', 'The age of the oldest bee in the hive']
                    },
                    {
                        scenario: 'Desert kangaroo rats get almost all the moisture they need from the seeds they eat and rarely drink liquid water.',
                        question: 'How do kangaroo rats get most of the water they need?',
                        answer: 'From the seeds that they eat in the desert',
                        distractors: ['By swimming in deep desert lakes', 'By collecting morning rain in jars', 'By drinking salty ocean water']
                    }
                ]
            },
            expand(rng) {
                const c = pickReading(this.slots.cases, rng);
                const choices = shuffleReading([c.answer, ...c.distractors], rng);
                const explain = `The text explicitly states: ${c.answer.toLowerCase()}.`;
                return {
                    id: `${this.id}:${c.scenario.slice(0, 16).replace(/\s+/g, '_')}`,
                    templateId: this.id,
                    grade: this.grade,
                    genre: this.genre,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `Read: "${c.scenario}" ${c.question}`,
                    choices,
                    answer: c.answer,
                    answerIndex: choices.indexOf(c.answer),
                    explain,
                    explanation: explain
                };
            }
        },
        {
            id: 'rd_g4_rl_inference',
            grade: 4,
            genre: 'RL',
            standard: 'RL.4.1',
            source: 'arcade-original',
            skillId: 'ela_reading',
            slots: {
                cases: [
                    {
                        scenario: 'Nora checked her compass twice, tightened her pack straps, and smiled as the fog lifted off the mountain trail.',
                        answer: 'Nora feels prepared and eager to begin her hike.',
                        distractors: ['Nora forgot her map at home and wants to quit.', 'Nora is afraid of walking on clear trails.', 'Nora plans to stay inside the cabin all day.']
                    },
                    {
                        scenario: 'Devon glanced at the ticking gym clock, took a slow breath, and dribbled calmly past the defender before passing to an open teammate.',
                        answer: 'Devon stays composed under pressure and trusts his team.',
                        distractors: ['Devon wants to keep the ball to himself.', 'Devon does not notice the remaining time.', 'Devon prefers watching from the bench.']
                    },
                    {
                        scenario: 'Grandma taped every faded postcard into a linen scrapbook and wrote each city name carefully underneath.',
                        answer: 'Grandma treasures her travel memories and wants to preserve them.',
                        distractors: ['Grandma plans to throw the old postcards away.', 'Grandma dislikes writing down place names.', 'Grandma lost all of her vacation photos.']
                    }
                ]
            },
            expand(rng) {
                const c = pickReading(this.slots.cases, rng);
                const choices = shuffleReading([c.answer, ...c.distractors], rng);
                const explain = `The specific actions in the passage support this inference: ${c.answer}`;
                return {
                    id: `${this.id}:${c.scenario.slice(0, 16).replace(/\s+/g, '_')}`,
                    templateId: this.id,
                    grade: this.grade,
                    genre: this.genre,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `Read: "${c.scenario}" Which inference is best supported by the details?`,
                    choices,
                    answer: c.answer,
                    answerIndex: choices.indexOf(c.answer),
                    explain,
                    explanation: explain
                };
            }
        },
        {
            id: 'rd_g4_ri_main_idea',
            grade: 4,
            genre: 'RI',
            standard: 'RI.4.2',
            source: 'arcade-original',
            skillId: 'ela_reading',
            slots: {
                cases: [
                    {
                        scenario: 'California coast redwoods absorb fog through their needles, store water in thick bark, and grow taller than thirty-story buildings.',
                        answer: 'Coast redwoods have specialized traits that help them thrive and grow huge.',
                        distractors: ['Coast redwoods only grow in dry desert sand.', 'Tall city buildings are made entirely of redwood bark.', 'Ocean fog disappears whenever redwood trees are near.']
                    },
                    {
                        scenario: 'Solar panels on school roofs turn sunlight into electricity, lower monthly power bills, and teach students about clean energy.',
                        answer: 'School solar panels provide clean power, savings, and hands-on learning.',
                        distractors: ['School roofs cannot hold lightweight solar panels.', 'Clean energy only works during cloudy winter nights.', 'Students must climb onto roofs to read power bills.']
                    }
                ]
            },
            expand(rng) {
                const c = pickReading(this.slots.cases, rng);
                const choices = shuffleReading([c.answer, ...c.distractors], rng);
                const explain = `All details in the excerpt combine to support the main idea: ${c.answer}`;
                return {
                    id: `${this.id}:${c.scenario.slice(0, 16).replace(/\s+/g, '_')}`,
                    templateId: this.id,
                    grade: this.grade,
                    genre: this.genre,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `Read: "${c.scenario}" Which sentence best states the main idea?`,
                    choices,
                    answer: c.answer,
                    answerIndex: choices.indexOf(c.answer),
                    explain,
                    explanation: explain
                };
            }
        },
        {
            id: 'rd_g5_rl_theme_response',
            grade: 5,
            genre: 'RL',
            standard: 'RL.5.2',
            source: 'arcade-original',
            skillId: 'ela_reading',
            slots: {
                cases: [
                    {
                        scenario: 'After her prototype bridge collapsed under the test weight, Priya measured the weak joint, redesigned the trusses, and tested again until it held.',
                        answer: 'Treating setbacks as data leads to stronger solutions.',
                        distractors: ['Bridges should never be tested with heavy weights.', 'First drafts always succeed without any changes.', 'Measuring weak joints wastes valuable build time.']
                    },
                    {
                        scenario: 'Though nervous about speaking to the town council, Mateo rehearsed his notes on bike lanes and spoke clearly on behalf of his neighborhood.',
                        answer: 'Courage and preparation empower young people to improve their community.',
                        distractors: ['Town councils never listen to student speakers.', 'Bike lanes are easier to build without planning.', 'Public speaking requires no practice at all.']
                    }
                ]
            },
            expand(rng) {
                const c = pickReading(this.slots.cases, rng);
                const choices = shuffleReading([c.answer, ...c.distractors], rng);
                const explain = `The character's response to a challenge reveals the theme: ${c.answer}`;
                return {
                    id: `${this.id}:${c.scenario.slice(0, 16).replace(/\s+/g, '_')}`,
                    templateId: this.id,
                    grade: this.grade,
                    genre: this.genre,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `Read: "${c.scenario}" Which theme is best developed by the character's response?`,
                    choices,
                    answer: c.answer,
                    answerIndex: choices.indexOf(c.answer),
                    explain,
                    explanation: explain
                };
            }
        },
        {
            id: 'rd_g5_ri_quote_evidence',
            grade: 5,
            genre: 'RI',
            standard: 'RI.5.1',
            source: 'arcade-original',
            skillId: 'ela_reading',
            slots: {
                cases: [
                    {
                        scenario: 'Wetlands act like natural sponges by soaking up floodwater during heavy storms and filtering mud before water reaches the bay.',
                        answer: 'Wetlands reduce flooding and improve water quality at the same time.',
                        distractors: ['Wetlands increase mud flow during calm summer days.', 'Stormwater bypasses wetlands completely on its way to bays.', 'Natural sponges are harvested from coastal bays.']
                    },
                    {
                        scenario: 'Space telescopes orbit high above Earth\'s atmosphere so clouds and city lights cannot blur distant starlight.',
                        answer: 'Orbiting above the atmosphere allows space telescopes to capture sharper images.',
                        distractors: ['City lights shine brighter in deep outer space.', 'Clouds help ground telescopes magnify distant stars.', 'Space telescopes only photograph Earth\'s weather.']
                    }
                ]
            },
            expand(rng) {
                const c = pickReading(this.slots.cases, rng);
                const choices = shuffleReading([c.answer, ...c.distractors], rng);
                const explain = `The informational text directly supports this conclusion: ${c.answer}`;
                return {
                    id: `${this.id}:${c.scenario.slice(0, 16).replace(/\s+/g, '_')}`,
                    templateId: this.id,
                    grade: this.grade,
                    genre: this.genre,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `Read: "${c.scenario}" Which conclusion is best supported by the text?`,
                    choices,
                    answer: c.answer,
                    answerIndex: choices.indexOf(c.answer),
                    explain,
                    explanation: explain
                };
            }
        }
    ];

    function expandReadingTemplates(grade, count = 6, seed = 202) {
        const g = Number(grade);
        const matching = READING_TEMPLATES.filter((t) => t.grade === g);
        if (matching.length === 0) return [];
        const rng = createReadingRng(seed + g * 131);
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

    global.ArcadeDB.readingBank = {
        3: GRADE_3_PASSAGES,
        4: GRADE_4_PASSAGES,
        5: GRADE_5_PASSAGES
    };
    global.ArcadeDB.readingTemplates = READING_TEMPLATES;
    global.ArcadeDB.expandReadingTemplates = expandReadingTemplates;
})(typeof window !== 'undefined' ? window : globalThis);
