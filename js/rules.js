/*
  GAME RULES
  ----------
  This file answers the question: "What happens when I land here?"
*/

async function handleSpecialTile(player) {
  const tile = specialTiles[player.position];
  if (!tile) return { extraTurn: false };

  switch (tile.type) {
    case "snake":
      return handleSnake(player, tile);

    case "ladder":
      return handleLadder(player, tile);

    case "puddle":
      showEffect(activatePuddle(player, tile.speedBoost), "good");
      return { extraTurn: false };

    case "reverse":
      return handleReverse(player, tile);

    case "magicCloak":
      player.hasMagicCloak = true;
      showEffect("🧥✨ You found an Invisibility Cloak! You are invisible to the next snake.", "magic");
      return { extraTurn: false };

    case "teleporter":
      await animateSpecialMove(player, tile.destination, "teleport");
      showEffect(`🌀 Teleported to square ${tile.destination}!`, "magic");
      return { extraTurn: false };

    case "mysteryChest":
      return handleMysteryChest(player);

    case "goldenStar":
      showEffect("⭐ Golden Star! You get another roll.", "good");
      return { extraTurn: true };

    case "mud":
      showEffect(activateMud(player, tile.slowDown), "warning");
      return { extraTurn: false };

    default:
      return { extraTurn: false };
  }
}

async function handleSnake(player, tile) {
  if (player.hasMagicCloak) {
    showEffect(useMagicCloak(player), "magic");
    return { extraTurn: false };
  }

  showEffect(`🐍 Snake! Slide from ${player.position} to ${tile.destination}.`, "danger");
  await animateSpecialMove(player, tile.destination, "snake");
  return { extraTurn: false };
}

async function handleLadder(player, tile) {
  showEffect(`🪜 Ladder! Climb from ${player.position} to ${tile.destination}.`, "good");
  await animateSpecialMove(player, tile.destination, "ladder");
  return { extraTurn: false };
}

async function handleReverse(player, tile) {
  const destination = Math.max(1, player.position - tile.spaces);
  showEffect(activateReverse(player, tile.spaces), "warning");
  await animateSpecialMove(player, destination, "reverse");
  return { extraTurn: false };
}

async function handleMysteryChest(player) {
  const reward = activateMysteryChest(player);
  showEffect(`🎁 Mystery Chest: ${reward.text}`, "magic");

  if (reward.result.move) {
    const destination = Math.max(1, Math.min(100, player.position + reward.result.move));
    await animateSpecialMove(player, destination, "chest");
  }

  return { extraTurn: Boolean(reward.result.extraRoll) };
}
