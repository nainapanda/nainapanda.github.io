class Player {
  constructor(name = "Wizard", token = "🧙") {
    this.name = name;
    this.token = token;
    this.position = 1;
    this.speedBoost = 0;
    this.slowDown = 0;
    this.hasMagicCloak = false;
  }

  reset() {
    this.position = 1;
    this.speedBoost = 0;
    this.slowDown = 0;
    this.hasMagicCloak = false;
  }
}
