export default class Ticker {
	//Clicks are the things that happen every X milliseconds
	//Ticks are the things triggered every 10ms by the game
	MillisecondsUntilNextClick;
	MillisecondsBetweenClicks;
	clicksSinceLastTick;

	getClicks() {
		let clicks = this.clicksSinceLastTick;
		this.clicksSinceLastTick = 0;
		return clicks;
	}

	tick(ms) {
		this.MillisecondsUntilNextClick -= ms;
		// console.log("this.MillisecondsUntilNextClick, ", this.MillisecondsUntilNextClick)
		if (this.MillisecondsUntilNextClick <= 0) {
			this.clicksSinceLastTick += 1;
			// console.log("clicking")
			let surplusMs = - this.MillisecondsUntilNextClick;
			this.MillisecondsUntilNextClick = this.MillisecondsBetweenClicks;
			this.tick(surplusMs);
		}
	}
}