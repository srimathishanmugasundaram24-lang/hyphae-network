// Set up the canvas so gameplay can be added later.
function initializeGame() {
  const canvas = document.getElementById("gameCanvas");

  if (!canvas) {
    console.error('The canvas element with ID "gameCanvas" was not found.');
    return;
  }

  const context = canvas.getContext("2d");

  if (!context) {
    console.error("Could not get a 2D rendering context for the canvas.");
    return;
  }

  // Paint an empty starting screen; no gameplay is implemented yet.
  context.fillStyle = "#172620";
  context.fillRect(0, 0, canvas.width, canvas.height);
}

window.addEventListener("DOMContentLoaded", initializeGame);
