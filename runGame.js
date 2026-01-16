//const Game = require("game");
import {Game} from "./game.js"
const game = new Game();
window.game = game;

//load game from somewhere
//would be nice if we could get an import/export thing for the game as well
//should be easier once it is decided how the game is saved i.e. json format
//can game.js as an object just be saved? Quite possibly

//var WEAPON_TYPES = await (await fetch("./data/weaponTypes.json")).json();
import WEAPON_TYPES from "./data/weaponTypes.json" with { type: "json" };
//var WEAPON_TYPES = eval("(" + jsonString + ")"); // or JSON.parse if available

//upgrades section
const upgradesSection = document.getElementById("upgrades");
const ownedUpgradesSection = document.getElementById("ownedUpgrades");

//assign buttons to game functionality
//attackButton
const attackButton = document.getElementById("attackButton");
const attackDamageElement = document.getElementById("attackDamage");
const damagePerSecondElement = document.getElementById("damagePerSecond");

//saving buttons:
const exportSaveButton = document.getElementById("exportSaveButton");
const importSaveForm = document.getElementById("importSaveForm");
const importSaveButton = document.getElementById("importSaveButton");

//update values
//scenario: scenarioName, enemiesInScenarioDefeated, enemiesInScenarioTotal
const scenarioNameElement = document.getElementById("scenarioName");

const enemiesInScenarioDefeatedElement = document.getElementById("enemiesInScenarioDefeated");
const enemiesInScenarioTotalElement = document.getElementById("enemiesInScenarioTotal");
//combine into 1 element

//enemy: enemyName, enemyHealth, enemyMaxHealth
const enemyNameElement = document.getElementById("enemyName");
const enemyHealthElement = document.getElementById("enemyHealth");
const enemyMaxHealthElement = document.getElementById("enemyMaxHealth");
const enemyImageElement = document.getElementById("enemyPic");

const levelElement = document.getElementById("level");
const currentXpElement = document.getElementById("currentXp");
const xpRequiredElement = document.getElementById("xpRequired");
const bar = document.getElementById('enemy-health');

//gold: gold
const goldElement = document.getElementById("gold");

game.startGame();

function renderEnemyPic() {
	const imageFilename = "./images/enemies/" + game.showEnemyName() + ".png";
	enemyImageElement.src = imageFilename;
}

function renderLabels() {
	scenarioNameElement.textContent = game.showScenarioName();
	enemiesInScenarioDefeatedElement.textContent = game.showEnemiesDefeatedInScenario();
	enemiesInScenarioTotalElement.textContent = game.showStartingEnemyCount();
	enemyNameElement.textContent = game.showEnemyName();
	enemyHealthElement.textContent = game.showEnemyProgressText();
	//enemyMaxHealthElement.textContent = game.show();
	goldElement.textContent = game.showGoldAmount();

	levelElement.textContent = game.showLevel();
	currentXpElement.textContent = game.showCurrentXp();
	xpRequiredElement.textContent = game.showXpRequired();

	attackDamageElement.textContent = game.getAttackDamage();
	damagePerSecondElement.textContent = game.getDPS()

	updateEnemyHealth(game.currentEnemy.health, game.currentEnemy.maxHealth)
}

function updateEnemyHealth(current, max) {
  const healthPercent = Math.max(0, (current / max) * 100);
  const text = document.getElementById('enemy-health-text');

  bar.style.width = healthPercent + '%';
}

function renderOwnedUpgrades() {
	ownedUpgradesSection.innerHTML = '';
	// console.log("rendering owned upgrades");
	const bestInEachSlot = game.bestInEachSlot();
	// console.log("rendering upgrades 2");
	for (let i = 0; i < WEAPON_TYPES.length; i++) {
		const weaponType = WEAPON_TYPES[i].name;
		const equippedWeapon = game.findEquippedWeapon(weaponType);
		// console.log("slot: ", weaponType, "equippedWeapon: ", equippedWeapon);
		if (equippedWeapon != undefined) {
			// console.log("rendering upgrades 3");
			// console.log("sword: ", equippedSword);
			//dealing with displaying info on the weapon.
			const upgradeLabelElement = document.createElement("p");
			const upgradeLabelTextElement = document.createElement("span");
			const text = weaponType + ": " + equippedWeapon.name;
			upgradeLabelTextElement.innerText = text;
			upgradeLabelElement.appendChild(upgradeLabelTextElement);
			//displaying the weapon's image
			const weaponIsHand = equippedWeapon.name.endsWith(" Hand");
			let imageFilename;
			if (weaponIsHand) {
				imageFilename = "./images/weapons/Empty Hand.png";
				// const imageExists = true;
			}
			else {
				imageFilename = "./images/weapons/" + equippedWeapon.name + ".png";
				// const imageExists = true;
			}
			// if (imageExists) {
			const upgradeImageElement = document.createElement("img");
			// console.log("imageFilename: ", imageFilename);
			upgradeImageElement.src = imageFilename;
			// }

			ownedUpgradesSection.appendChild(upgradeLabelElement);
			ownedUpgradesSection.appendChild(upgradeImageElement);
		}
	}
}

function renderPurchasableUpgrades() {
	upgradesSection.innerHTML = '';
	// console.log("purchasableUpgrades: ", game.purchasableUpgrades());
	game.purchasableUpgrades().forEach(upgrade => {
		const buttonElement = document.createElement("button");
		const buttonTextElement = document.createElement("span");
		const buttonText = upgrade.name + ": " + upgrade.price;
		buttonElement.addEventListener("click", () => {
			game.purchaseUpgrade(upgrade.name);
			// console.log("rendering upgrades 1");
			renderUpgrades();
			// console.log("rendering upgrades 4");
		});
		buttonTextElement.className = "upgrade-button-text";
		buttonTextElement.innerText = buttonText;
		buttonElement.appendChild(buttonTextElement);
		upgradesSection.appendChild(buttonElement);
	});
}

function renderUpgrades() {
	// console.log("rendering upgrades");
	renderPurchasableUpgrades();
	renderOwnedUpgrades();
}

function renderFull() {
	renderLabels();
	renderEnemyPic();
	renderUpgrades();
};

function save() {
	const invisElement = document.createElement("a");
	const blob = new Blob([JSON.stringify(game)], { type: "application/json" });
	const jsonObjectUrl = URL.createObjectURL(blob);
	invisElement.href = jsonObjectUrl;
	invisElement.download = "save.json";
	invisElement.click();
	URL.revokeObjectURL(jsonObjectUrl);
}
exportSaveButton.addEventListener("click", ()=>{save();});

function load(event) {
	event.preventDefault();
	const form = event.currentTarget;
	const url = new URL(form.action);
	game = JSON.parse(url);
}
importSaveForm.addEventListener("submit", load);

attackButton.addEventListener("click", () => {
	let enemyDied = game.clickAttack();
	renderLabels();
	if (enemyDied) {
		renderEnemyPic();
	}
});
// let currentDate = new Date()
// let lastTickTimestamp = currentDate.getMilliseconds();

const tickTime = setInterval(function() {
		game.tickGame(10);
		renderLabels();
		if (game.hasEnemyChanged()) {
			renderEnemyPic();
		}
		if (game.hasPurchaseableUpgradesChanged()) {
			renderPurchasableUpgrades();
		}
		if (game.hasPurchasedUpgradesChanged()) {
			// console.log("purchasedupgrades has changed");
			renderOwnedUpgrades();
		}
		// currentDate = new Date()
		// let thisTickTimestamp = currentDate.getMilliseconds();
		// let timeToTick = thisTickTimestamp - lastTickTimestamp;
		// lastTickTimestamp = thisTickTimestamp;
		// console.log("tickTime ", timeToTick, " ms");
	},10);
renderFull();
//todo: add a healthbar and other such graphics/styling