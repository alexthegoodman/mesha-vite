Game: The Next Frontier
Genre: 4x / Conquest Strategy / Real-Time
Setting: Distant Future (year 3000)
Visuals: 3D top-down, procedural to start
Framework: None (just uses Mesha CLI and Mesha Scaffolding)

Gameplay Variables:
- Game Time lasts up to 1000 years
- Up to 16 nations at start of map
- 8 difficulty levels (with level 3 being medium)
- Medium difficulty gives each nation similar amount of starting territory
- The nations take after elemental concepts like fire, water, sun, and time
- You play the role of Supreme Leader
- Prime minister and congressional leaders are disposable, even optional
- Technology is not researched, it is discovered by building labs and hiring scientists
- Tech labs have a focus area such as biology, psychology, space, energy
- Technologies are discovered automatically depending on what labs you build and how many scientists you hire in them
- Each tech focus area has its own track of technology, perhaps a couple dozen in each track to start, with 8 tracks to start
- Technologies enable new buildings and units to build in cities
- Each in-game year takes a variable number of real minutes depending on how far along you are in the the game
- Battles happen in swarms
- Humans are cyborgs now, accompied by many robots
- There is currency and population stats
- You do not found cities in this game, as all the territory on the map is already taken and properly distributed at the start of the game, as well as the cities within (however, you can definitely capture cities!)
- You can build improvements on cities as well as units
- Building units always comes in swarms of 4 to 16 per unit
- There is no hexagon tiles, just distance-based limits within certain cooldown periods (along with indication of this status overtop the unit swarm)
- Prime Minister can manage certain tasks automatically alongside a congress, if you choose, otherwise you can manage it all yourself (you can assign and unassign a PM at any time, but there is cooldown / warmup periods)
- There is no conversational diplomacy between nations, but there is trading of technology and resources, which has a clear impact on relations, but is not completely deterministic, to ensure realism
- Resources are not mined, rather they are developed in special factories, and these resources are necessary to build certain things

1. The passage of time
This is probably one of the most important systems to understand.
Does the game run continuously in real time, or can players pause it?
Players can pause.
What determines how many real-world minutes an in-game year takes?
We want an average game to last 8 hours, but they can win early, and we want different options for how long a year takes. So maybe anywhere from 2 hours to 214 hours depending on setting.
Does the passage of time gradually accelerate as the game progresses, or does it depend on other factors?
It gradually progresses.
Can the player change the game speed?
Yes.
Does the 1,000-year limit mean every game eventually ends, or can a player win before then?
You can win before.
Do nations, cities, and populations evolve independently even when the player isn't interacting with them?
They do not evolve much yet.
Are there major historical eras or milestones that naturally emerge during the 1,000 years?
Nope. There are no milestones, eras, or stages.
2. Nations and territories
Are the 16 nations generated randomly, or are there predetermined nations with unique characteristics?
They are predetermined.
Do elemental concepts (Fire, Water, Sun, Time, etc.) give nations actual gameplay advantages?
Yes, it correlates to their special qualities and units and buildings. Even the color scheme is different.
Can nations collapse, fragment, or disappear entirely?
No, they may become poor, but they will not have rebellion or waste away.
Can new nations emerge during gameplay?
Nope.
Does capturing a city automatically transfer its surrounding territory?
Yes.
Can territories change ownership without a city being captured?
Nope.
Are there geographical barriers, such as oceans, mountains, or impassable terrain?
Yes, we want variable terrain features that impact movement.
3. Cities and construction
What determines a city's population?
Population goes up more quickly when you have the correct buildings in play.
Can population grow naturally, or must the player actively invest in population growth?
You invest, but it has a lower bar too.
Does every city have its own construction queue?
Yes.
Can multiple buildings be constructed simultaneously in one city?
No.
Are there limitations on how many buildings a city can support?
No. You can make your city as large as you want.
Can buildings be destroyed, damaged, upgraded, or replaced?
Certainly. They can be sold or pillaged.
Do cities have different characteristics, such as industrial capacity, scientific potential, or population density?
This is defined more by the buildings and assigned scientists or workers within that cities zone.
Can cities specialize in certain industries?
Sort of, organically based on what players choose.
When you capture an enemy city, do you inherit its existing buildings, infrastructure, and population?
Yes. But population goes down by 25%.
4. Technology and scientific discovery
One of the most interesting mechanics
Do scientists have individual attributes, such as intelligence, specialization, or experience?
No, and scientists are hidden units, like workers, as they work inside the buildings, rather than move around tha map.
Are scientists hired permanently, or do they have salaries and ongoing maintenance costs?
Scientists have ongoing cost. You must earn money to hire them.
Does having more scientists increase discovery speed linearly, or are there diminishing returns?
It is linear, so get as many as you can.
Can a nation discover technologies that another nation hasn't discovered yet?
Absolutely.
Are discoveries completely automatic, or can the player influence which technology gets discovered next?
It's automatic based on the focus area / track.
Can technologies be traded, stolen, or acquired through espionage?
Not yet.
Are there prerequisites between different technology tracks?
No, they're not interconnected.
Can discoveries in one field accelerate discoveries in another?
No.
Are technologies ever obsolete, or do they remain useful indefinitely?
They are always useful, although players may opt for the newer unlocked items.
Can scientists be transferred between laboratories?
No.
Can enemy nations develop technologies that your nation hasn't even come close to discovering?
Of course.
Can two nations reach completely different technological futures?
Definitely.
5. Economy and resources
What generates a nation's currency?
Taxes.
Is taxation involved?
Yes.
Do cities generate income independently?
Not sure yet honestly.
Are there recurring costs for maintaining buildings, armies, and scientists?
Yes, for units, but not for buildings. Buildings just need to be built once.
Can a nation go bankrupt?
No, it just needs to implement austerity measures. With no money, you have to let go of scientists and workers.
Are resources produced at specialized factories, and can those factories be constructed in any city?
Factories are constructed within your territory / city zone, but are not considered improvements to the city itself.
Are resources produced continuously or in batches?
Continuously.
Can factories experience shortages, production inefficiencies, or interruptions?
Not yet.
Are resources consumed when constructing buildings and units?
Yes.
Can resources be stockpiled indefinitely?
Yes.
Are there rare or strategically important resources that only certain nations can produce efficiently?
Sure, we can have rare resources!
6. Military and warfare
Critical to the conquest gameplay
What determines the size of a swarm? Is it determined by the unit type, available resources, or player choice?
All of the above.
Does each swarm operate as one entity, or are its individual units simulated independently?
The swarm operates like somewhat like a flock, but more intelligent than just birds, and some of them exhibit different swarm behaviors such as flanking, spreading out, etc.
Can different unit types be combined into mixed swarms?
If they are nearby, they will naturally mix.
Do swarms have individual commanders or leaders?
No.
What determines the outcome of a battle: numerical superiority, technology, unit composition, positioning, or some combination?
Each component of a swarm fights and each component has its own health. The swarm as a unit is defeated once all of its components have been defeated.
Can units defend cities automatically?
Cities are defended by swarm units located either around or on top of the city, as swarms can move around through buildings and cities.
Can the player establish defensive formations or assign patrol areas?
Later.
What exactly determines the distance-based movement limitations and cooldowns?
Depends on the unit.
Are there air, ground, naval, and potentially space-based units?
Absolutely.
Can units be upgraded as technology advances?
Not yet.
Are battles resolved continuously in real time, or through periodic combat calculations?
Continuously. Real-time battles.
7. Government and automation
This is another mechanic that could distinguish the game from traditional 4X titles.
What responsibilities can the Prime Minister manage?
He does not manage war, but can manage domestic affairs.
Can the player assign specific responsibilities to the Prime Minister rather than handing over everything?
It's either on or off for now.
Does the Prime Minister make decisions independently, or follow policies established by the Supreme Leader?
He follows historical precedent.
Can the Prime Minister make decisions that negatively affect the player's strategic objectives?
Technically yes, but not intentionally.
What exactly does Congress control?
It is simply a factor you can view which tells you how the people feel about policies, but its influenced by your historical precedent. It's like a window into the PM's decision making. Can be represented like a mini map.
Do congressional leaders represent different political interests or factions?
Yes, but it all centers around historical precedent. Historical precedent is defined by the players previous actions in-game.
Can congressional leaders disagree with one another?
It's not that detailed.
Can the Prime Minister or congressional leaders become corrupt, incompetent, or disloyal?
No.
What happens during the PM's cooldown or warmup period?
He cannot be turned off and on too frequently, and requires some time to get working at full pace.
Can the player override automated decisions at any time?
Sure.
One thing I'm especially curious about: Does government automation sacrifice efficiency for convenience, or can a well-managed government actually outperform direct player management?
The idea is that players will be distracted with war, and want to delegate domestic affairs for a temporary period. However, they can leverage the mechanic in any strategic way they like.

8. Diplomacy and international relations
Does trading technology improve relations more than trading ordinary resources?
Yes.
Can nations independently initiate trade offers?
Yes.
Can trade agreements be canceled?
Yes.
Can nations impose trade restrictions or embargoes?
They can try.
Can nations form temporary alliances?
It is implied based on trade activity.
Does a nation remember previous wars and betrayals?
For at least 20 years and up to 100 years, yes.
Can nations become increasingly hostile without any direct player interaction?
Sure.
Can nations trade with enemies while simultaneously fighting them?
No.
I'm also curious whether relations influence AI behavior directly, such as making hostile nations more likely to attack.
Yes, they are more likely depending on trade relations and other factors.
9. Population and society
Are populations separated into different demographic categories?
No.
Does population growth depend on food, housing, healthcare, and other necessities?
Yes.
Can populations migrate between cities?
No.
Does war cause population losses?
Yes, somewhat.
Can population become dissatisfied with the government?
No.
Does technological advancement change population needs?
Not necessarily.
Are cyborgs and robots included in population statistics, or tracked separately?
That's just part of background and lore.
Can cities experience overpopulation?
No.
10. Victory, defeat, and progression
What are the actual victory conditions?
To win, you must dominate the entire map.
Is total world domination the primary objective?
Yes.
Can a nation win through technological superiority?
No.
Can a nation win through economic dominance?
No.
Are there achievements or historical milestones?
No.
Can the player lose their capital without immediately losing the game?
Yes.
Can a defeated nation be completely eliminated?
Yes.
Does the game generate a historical summary of the player's 1,000-year reign?
Yes.