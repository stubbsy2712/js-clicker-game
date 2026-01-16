//scenarios level dependant in a json file
//xp required to level up for each level in a json file

//gain gold passively, improve gear enchantments to upgrade that

//attack enemies to gain loot from them (clicker aspect)
//better weapons will enable you to do more damage to enemies
//learning and upgrading spells will upgrade what damage you do of those elemental schools
//enemies have multipliers for what magnitude of damage they take from what element

//you can switch weapon enchantment rune to change a portion of what kind of damage your weapon does
//and you can upgrade the rune to give more control over your weapon's damage type
//extra hands to hold other types of weapons
//upgrade the materials of the different weapons

//Should I be making classes for this sort of thing? Probably...
//classes:
//ScenarioInstance - No because instances are just the list of instantiated enemies in the current
// enemies array plus data like the scenario name in the currentScenario object
//Scenario - yeah
//Enemy - yeah
//Weapon - yeah
//Armour - yeah
//Upgrade - maybe, weapon and armour should be subclasses of this, alternatively we could do a
// shopItem class which is the thing you see in the shop with the requirements but the upgrade
// itself i.e. armour, weapon, rune, spell? is a thing attached to the shopItem

//The game is in scenarios (dungeons) split into fights with enemies
//get loot for defeating enemies, get loot for clearing a dungeon (and xp)

var WEAPON_TYPES = await (await fetch("./data/weaponTypes.json")).json();
var ENEMIES = await (await fetch("./data/enemies.json")).json();
var SCENARIOS = await (await fetch("./data/scenarios.json")).json();
var SPELLS = await (await fetch("./data/spells.json")).json();
var WEAPONS = await (await fetch("./data/weapons.json")).json();
var RUNES = await (await fetch("./data/runes.json")).json();
var ARMOUR = await (await fetch("./data/armour.json")).json();
var LEVELS = await (await fetch("./data/levels.json")).json();

// console.log(SCENARIOS);
// console.log(WEAPONS);
//import XP_REQUIRED from "./data/levels.json" assert{type:'json'};

import Ticker from "./timer.js";

function deepEqual(a, b) {
	// console.log("testing equality between: ", a, " and ", b);
	if (a === b) {
		// console.log("the same reference");
		return true;
	}
	if (typeof a !== typeof b) {
		// console.log("different type of data");
		return false;
	}	
	// if (typeof a !== 'object' || a === null || b === null) return false;	
	if (Array.isArray(a) !== Array.isArray(b)) {
		// console.log("one is an array the other is not");
		return false;
	}	
	const aKeys = Object.keys(a);
	const bKeys = Object.keys(b);	
	if (aKeys.length !== bKeys.length) return false;	
	for (const key of aKeys) {
		if (!bKeys.includes(key)) return false;
		if (!deepEqual(a[key], b[key])) return false;
	}
	// console.log("objects with the same content");
	return true;
}

export function Game() {

	this.getLuck = function() {
		//from helmet
	}

	this.getAttackSpeed = function() {
		//This affects auto-attacks, not clicked ones
		//from gauntlets
	}

	this.tickPassiveGold = function() {
		//from chest piece
	}

	this.getBonusAttackDamage = function() {
		//from boots
	}

	this.getXPUpgradeForLevel = function (level) {
		let previousLevelObj;
		let levelObj;
		for (let i = 0; i <= LEVELS.length; i++) {
			if (i == 0) {
				previousLevelObj = LEVELS[0];
			}
			levelObj = LEVELS[i];
			if (levelObj["level"] == level) {
				return levelObj["xpPerLevel"];
			}
			if (levelObj["level"] > level) {
				return previousLevelObj["xpPerLevel"];
			}
			previousLevelObj = LEVELS[i];
		}
	}

	this.constructXPArray = function () {
		let xpArray = [];
		for (let i = 0; i <= MAX_PLAYER_LEVEL; i++) {
			 if (i == 0) {
				xpArray[0] = this.getXPUpgradeForLevel(0);
			 } else {
				let xpToAdd = this.getXPUpgradeForLevel(i);
				// console.log("xpToAdd: ", xpToAdd);
				xpArray[i] = xpArray[i - 1] + xpToAdd;
			}
		}
		return xpArray;
	}

	const DAMAGE_TYPES = ["fire", "lightning", "ice"];
	const MAX_PLAYER_LEVEL = 20;
	const ALL_UPGRADES = [...WEAPONS, ...SPELLS, ...RUNES, ...ARMOUR];
	const XP_REQUIRED = this.constructXPArray();
	//This is an array so we can track the number of enemies AND their data
	let enemiesInCurrentScenario = [];
	let currentScenario;
	let currentEnemy;
	let playerLevel;//player starts at 1, the xp gotten from the json is the amount ot go to next, i.e. level 1 xp is the amount to get from 1 to 2.
	let playerXp;//This isn't total xp, it goes up, then comes down when the player levels up
	let purchasedUpgrades;
	let autoSlots = [];//This is an array, each object in the array has a ticker, slotName, and weapon
	let weaponSlotCooldowns = {};//do the slots in milliseconds, give them names

	let lastFrameEnemyName;
	let lastFramePurhcaseableUpgrades;
	let lastFramePurchasedUpgrades;

	this.loadWeaponSlotCooldowns = function() {
		//grab the data from weapontypes
		for(let i=0; i<=WEAPON_TYPES.length; i++) {
			weaponSlotCooldowns[WEAPON_TYPES[i].name] = WEAPON_TYPES[i].baseAttackTime;
		}
		weaponSlotCooldowns;
	}

	this.findEquippedWeapon = function(slot) {
		let bestInSlot;
		//all weapons are expected to have a "tier" and a "slot" ("level" is the level requirement)
		for (let i = 0; i < this.purchasedUpgrades.length; i++) {
			if (this.purchasedUpgrades[i].slot === slot) {
				if (bestInSlot != undefined) {
					if (this.purchasedUpgrades[i].tier > bestInSlot.tier) {
						bestInSlot = this.purchasedUpgrades[i];
					}
				} else {
					bestInSlot = this.purchasedUpgrades[i];
				}
			}
		}
		return bestInSlot;
	}

	this.generateTicker = function(baseClickTime, speedMultipliers=[]) {
		//use the weapon time taken then divide by speed multipliers
		// console.log("generateTicker vars: ", baseClickTime, ", ", speedMultipliers);
		let timeToClick = baseClickTime;
		for(let i=0;i<speedMultipliers.length;i++) {
			timeToClick /= speedMultipliers[i];
		}
		// console.log("timeToClick: ", timeToClick)
		let newTicker = new Ticker();
		newTicker.MillisecondsBetweenClicks = timeToClick * 1000;
		newTicker.MillisecondsUntilNextClick = newTicker.MillisecondsBetweenClicks;
		newTicker.clicksSinceLastTick = 0;
		// console.log("MillisecondsBetweenClicks: ", newTicker.MillisecondsBetweenClicks);
		return newTicker;
	}

	this.bestInEachSlot = function() {
		//This is for weapons and armour
		//Assign them an autoSlot for each
		// console.log("refreshing best in each slot");
		autoSlots = [];
		for (let i=0;i<WEAPON_TYPES.length;i++) {
			let autoSlot = {};
			// console.log("WEAPON_TYPE: ", WEAPON_TYPES[i]);
			autoSlot.slotName = WEAPON_TYPES[i].name;
			autoSlot.weapon = this.findEquippedWeapon(autoSlot.slotName);
			autoSlot.ticker = this.generateTicker(WEAPON_TYPES[i].baseAttackTime);
			autoSlots.push(autoSlot);
		}
	}

	this.instantiateEnemy = function(name) {
		//calculate gold drop, xp drop, loot?
		for(let i=0; i<ENEMIES.length;i++) {
			const enemy = ENEMIES[i];
			if (enemy.name == name) {
				//first determine level, other bits can follow from there
				let enemyInstance = {};
				enemyInstance.name = enemy.name;
				if (this.playerLevel >= enemy.maxLevel) {
					enemyInstance.level = enemy.maxLevel;
				}
				else if (this.playerLevel <= enemy.minLevel) {
					enemyInstance.level = enemy.minLevel;
				}
				//max health is health per level * level, plus or minus the range
				let health = enemy.healthPerLevel * enemyInstance.level;
				let healthModifier = Math.floor(Math.random() * enemy.healthRange);
				//NOW do a 50/50 to either plus or minus the amount, then assign it.
				let plusOrMinusHealth = Boolean(Math.random() < 0.5);
				// console.log("enemy.healthRange: ", enemy.healthRange);
				// console.log("plusOrMinusHealth: ", plusOrMinusHealth);
				// console.log("health: ", health);
				// console.log("healthModifier: ", healthModifier);
				if (plusOrMinusHealth) {
					enemyInstance.maxHealth = health + healthModifier;
				} else {
					enemyInstance.maxHealth = health - healthModifier;
				}
				enemyInstance.health = enemyInstance.maxHealth;
				enemyInstance.xp = enemyInstance.health;
				enemyInstance.gold = this.calculateByLevelInRange(enemyInstance.level, enemy.goldPerLevel, enemy.goldPerLevelRange);
				return enemyInstance;
			}
		}
	}

	this.pickScenario = function() {
		// console.log("picking scenario");
		//filter to level-appropriate scenarios
		let filteredScenarios = [];
		for(let i=0; i<SCENARIOS.length; i++) {
			const scenario = SCENARIOS[i];
			if (scenario.minimumLevel <= this.playerLevel && this.playerLevel <= scenario.maximumLevel) {
				filteredScenarios.push(scenario);
			}
		}
		//select a random one from the filtered ones
		// console.log("filtered scenarios: ", filteredScenarios);
		let newScenario = filteredScenarios[Math.floor(Math.random() * filteredScenarios.length)];
		//incorporate the ranges into these numbers
		// console.log("newScenario: ", newScenario);
		let startingBasicEnemyCount = newScenario.enemyCount;
		let startingBasicEnemies = []
		for (let i=0; i<startingBasicEnemyCount; i++) {
			//pick a random from the enemy array
			let randomEnemyName = newScenario.enemies[Math.floor(Math.random() * newScenario.enemies.length)];
			let enemy = this.instantiateEnemy(randomEnemyName);
			startingBasicEnemies.push(enemy);
		}
		let startingBossEnemyCount = newScenario.bossCount;
		let startingBossEnemies = []
		for (let i=0; i<startingBossEnemyCount; i++) {
			//pick a random from the boss array
			let randomBossEnemyName = newScenario.bosses[Math.floor(Math.random() * newScenario.bosses.length)];
			let enemy = this.instantiateEnemy(randomBossEnemyName);
			startingBossEnemies.push(enemy);
		}
		// console.log("startingBasicEnemyCount: ", startingBasicEnemyCount); 
		// console.log("startingBasicEnemies: ", startingBasicEnemies);
		// console.log("startingBossEnemyCount: ", startingBossEnemyCount); 
		// console.log("startingBossEnemies: ", startingBossEnemies);
		this.enemiesInCurrentScenario = [...startingBossEnemies, ...startingBasicEnemies];
		newScenario.startingEnemyCount = startingBasicEnemyCount + startingBossEnemyCount;
		//now work out the specifics of the instance
		this.currentScenario = newScenario;
		this.enemiesDefeatedInCurrentScenario = 0;
		this.currentEnemy = this.enemiesInCurrentScenario.pop();
		// console.log("enemies in current scenario: ", this.enemiesInCurrentScenario);
		// console.log("current enemy: ", this.currentEnemy);
		// console.log("currentScenario: ", this.currentScenario);
	}

	this.calculateByLevelInRange = function(level, levelMultiplier, levelMultiplierRange) {
		let levelMultiplierTotal = levelMultiplier;
		let modifier = Math.random() * levelMultiplierRange;
		//do a 50/50 to either plus or minus the amount, then assign it.
		let plusOrMinusResult = Boolean(Math.random() < 0.5);
		if (plusOrMinusResult) {
			levelMultiplierTotal += modifier;
		} else {
			levelMultiplierTotal -= modifier;
		}
		let result = Math.floor(level * levelMultiplierTotal);
		return result;
	}

	this.levelUp = function() {
		// console.log("levelling up");
		this.playerXp -= XP_REQUIRED[this.playerLevel - 1];
		this.playerLevel++;
		// console.log("level: ", this.playerLevel);
	}

	this.giveXp = function(amount) {
		this.playerXp += amount;
		// console.log("XP_REQUIRED: ", XP_REQUIRED);
		// console.log("object: ", XP_REQUIRED[this.playerLevel - 1]);
		// console.log("playerXp: ", this.playerXp);
		// console.log("MAX_PLAYER_LEVEL: ", MAX_PLAYER_LEVEL);
		// console.log("XP_REQUIRED: ", XP_REQUIRED);
		// console.log("this.playerLevel: ", this.playerLevel)
		// console.log("xp to level up: ", XP_REQUIRED[this.playerLevel - 1]);
		while (XP_REQUIRED[this.playerLevel - 1] <= this.playerXp) {
			this.levelUp();
		}
	}

	this.killEnemy = function() {
		//this is a test
		this.purchasableUpgrades();
		//delete currentEnemy?
		//loot currentEnemy and give xp
		// console.log("currentEnemy: ", this.currentEnemy);
		this.gold += this.currentEnemy.gold;
		this.giveXp(this.currentEnemy.xp);
		//give new currentEnemy
		if (this.enemiesInCurrentScenario.length > 0) {
			this.currentEnemy = this.enemiesInCurrentScenario.pop();
			this.enemiesDefeatedInCurrentScenario += 1;
		} else {
			this.pickScenario();
		}
		// console.log("enemiesDefeatedInCurrentScenario: ", this.enemiesDefeatedInCurrentScenario);
		//if it's the last enemy pick a new scenario
	}

	this.purchasableUpgrades = function() {
		let filteredUpgrades = [];
		for (let i = 0; i < ALL_UPGRADES.length; i++) {
			// console.log("upgrade: ", ALL_UPGRADES[i]);
			const requirements = ALL_UPGRADES[i].requirements;
			const upgradeName = ALL_UPGRADES[i].name;
			const playerHasThisUpgrade = this.playerHasUpgrade(upgradeName);
			if (!playerHasThisUpgrade) {
				let playerHasAllRequirements = true;
				//todo: implement a level requirement
				for (let i = 0; i < requirements.length; i++) {
					if (!this.playerHasUpgrade(requirements[i])) {
						playerHasAllRequirements = false;
					}
				}
				if (playerHasAllRequirements) {
					filteredUpgrades.push(ALL_UPGRADES[i]);
				}
			}
		}
		// console.log("filteredUpgrades: ", filteredUpgrades);
		return filteredUpgrades;
	}

	this.damageEnemy = function (amount) {
		this.currentEnemy.health -= amount;
		// console.log("currentEnemy: ", this.currentEnemy);
		if (this.currentEnemy.health <= 0) {
			this.killEnemy();
		}
	}

	this.clickAttack = function() {
		//attack once with every weapon
		let damage = this.getAttackDamage();
		// console.log("damage: ", damage);
		let enemyChanged = false;
		let enemyName = this.showEnemyName();
		this.damageEnemy(damage);
		let newEnemyName = this.showEnemyName();
		if (enemyName != newEnemyName) {
			enemyChanged = true;
		}
		return enemyChanged
	}

	this.getUpgradeByName = function(name) {
		for(let i=0; i<=ALL_UPGRADES.length; i++) {
			const upgrade = ALL_UPGRADES[i];
			if (upgrade.name === name)
				return upgrade;
		}
	}

	this.giveUpgrade = function(upgrade) {
		this.purchasedUpgrades.push(upgrade);
	}

	this.playerHasUpgrade = function(name) {
		for(let i=0; i<this.purchasedUpgrades.length; i++) {
			if (this.purchasedUpgrades[i].name === name) {
				return true;
			}
		}
		return false;
	}

	this.tickGame = function (ms) {
		this.lastFrameEnemyName = this.showEnemyName();
		// console.log("setting lastFramePurchasedUpgrades to: ", this.purchasedUpgrades);
		this.lastFramePurchasedUpgrades = this.purchasedUpgrades;
		// console.log("set lastFramePurchasedUpgrades to: ", this.lastFramePurchasedUpgrades);
		this.lastFramePurhcaseableUpgrades = this.purchasableUpgrades();
		this.tickAutos(ms);
	}

	//this has enemy died, has shop content changed etc.
	this.hasEnemyChanged = function () {
		let newEnemyName = this.showEnemyName();
		if (this.lastFrameEnemyName != newEnemyName) {
			return true;
		}
		return false;
	}

	this.hasPurchaseableUpgradesChanged = function ()  {
		let newPurchaseableUpgrades = this.purchasableUpgrades();
		// console.log("has purchasable objects changed");
		if (!deepEqual(this.lastFramePurhcaseableUpgrades, newPurchaseableUpgrades)) {
			return true;
		}
		return false;
	}

	this.hasPurchasedUpgradesChanged = function ()  {
		let newPurchasedUpgrades = this.purchasedUpgrades;
		// console.log("lastFramePurchasedUpgrades:", this.lastFramePurchasedUpgrades);
		// console.log("newPurchasedUpgrades", newPurchasedUpgrades);
		// console.log("testing hasPurchasedUpgradesChanged");
		if (!deepEqual(this.lastFramePurchasedUpgrades, newPurchasedUpgrades)) {
			return true;
		}
		return false;
	}

	this.purchaseUpgrade = function(name) {
		// console.log("purchasing: ", name);
		const upgrade = this.getUpgradeByName(name);
		if (this.gold < upgrade.price) {
			// console.log("not enough gold")
			return;
		}
		this.gold -= upgrade.price;
		this.giveUpgrade(upgrade);
	}

	this.tickAutos = function (ms) {
		// for(let i=0; i<=this.purchasedUpgrades.length; i++) {
		// 	const upgrade = this.purchasedUpgrades[i];
		// }

		let autoClicks;
		//do all timers by 10 ms
		for(let i=0;i<autoSlots.length;i++) {
			if (autoSlots[i].weapon != undefined)
				// console.log("ticking: ", autoSlots[i].weapon.name, " for ", ms, " ms");
			autoSlots[i].ticker.tick(ms);
			autoClicks = autoSlots[i].ticker.getClicks();
			// console.log("weapon: ", autoSlots[i].weapon);
			// console.log("autoClicks: ", autoClicks)
			if (autoClicks > 0 && autoSlots[i].weapon != undefined) {
				// console.log("weapon present")
				let damage = autoSlots[i].weapon.damage;
				let weaponName = autoSlots[i].weapon.name;
				// console.log(weaponName, " does ", damage, " points of damage");
				this.damageEnemy(damage);
			}
		}
	}

	this.getDPS = function () {
		let totalDPS = 0;
		
		let attackTime = 0;
		let weaponDamage = 0;
		let weaponDPS = 0;
		for(let i=0;i<autoSlots.length;i++) {
			if (autoSlots[i].weapon) {
				// console.log("autoSlots[i]", autoSlots[i]);
				weaponDamage = autoSlots[i].weapon.damage;
				attackTime = autoSlots[i].ticker.MillisecondsBetweenClicks / 1000;
				weaponDPS = weaponDamage / attackTime;

				totalDPS += weaponDPS;
			}
		}
		return totalDPS;
	}

	this.newSaveData = function() {
		this.gold = 0;
		this.playerLevel = 1;
		this.playerXp = 0;
		this.purchasedUpgrades = [];
	}

	this.getAttackDamage = function () {
		//this might not be ideal but the front-end should keep up with triggering bestInEachSlot when it's necassery
		let totalAttackDamage = 1;
		for (let i=0; i<autoSlots.length; i++) {
			const autoSlot = autoSlots[i];
			if (autoSlot.weapon != undefined) {
				totalAttackDamage += autoSlot.weapon.damage;
			}
		}
		return totalAttackDamage;
	}

	this.showLevel = function () {
		return this.playerLevel;
	}

	this.showCurrentXp = function () {
		return this.playerXp;
	}

	this.showXpRequired = function () {
		return XP_REQUIRED[this.playerLevel - 1];
	}

	this.startGame = function(){
		// console.log("starting game")
		this.newSaveData();
		this.pickScenario();
	}
	
	//front-end functionality
	this.showPurchasableUpgrades = function () {
		let purchasableUpgrades = this.purchasableUpgrades();
	}

	this.showScenarioProgressText = function() {
		const enemiesDefeated = this.currentScenario.startingEnemyCount - this.enemiesInCurrentScenario.length - 1;
		return enemiesDefeated + "/" + this.currentScenario.startingEnemyCount;
	}

	this.showScenarioProgressPortion = function() {
		const enemiesDefeated = this.currentScenario.startingEnemyCount - this.enemiesInCurrentScenario.length - 1;
		return enemiesDefeated / this.currentScenario.startingEnemyCount;
	}

	this.showStartingEnemyCount = function() {
		return this.currentScenario.startingEnemyCount;
	}

	this.showEnemiesDefeatedInScenario = function() {
		return this.enemiesDefeatedInCurrentScenario;
	}

	this.showEnemyProgressText = function() {
		return this.currentEnemy.health + "/" + this.currentEnemy.maxHealth;
	}

	this.showEnemyProgressPortion = function() {
		//this is for a bar that goes down as you do more damage to the enemy, as opposed to going up like the scenario progress bar
		return "enemy health: " + this.currentEnemy.currentHealth / this.currentEnemy.maxHealth;
	}

	this.showEnemyName = function() {
		return this.currentEnemy.name;
	}

	this.showScenarioName = function() {
		return this.currentScenario.name;
	}

	this.showNewScenarioFlavourText = function(currentText) {
		return "flavourText";
	}

	this.showGoldAmount = function () {
		return this.gold;
	}

	this.getSave = function () {
		return encodeURIComponent(JSON.stringify(this));
	}

}

//todo: finish export/import saves
//todo: add autosaves
//todo: add armour
//todo: fix max level stuff to make the bar disappear and prevent crashes when you level up too much
//todo: spells menu
//todo: runes functionality