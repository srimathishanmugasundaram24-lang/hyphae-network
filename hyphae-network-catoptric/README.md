# Hyphae Network Catoptric

## Description

Hyphae Network Catoptric is a 2D arcade game in which players redirect sunlight
into solar receivers to illuminate each chamber.

## Technology stack

- HTML5
- CSS
- Vanilla JavaScript
- HTML5 Canvas 2D

## Game objective

Use the reflectors to guide sunlight into all three receivers before energy or
time runs out. Completing a chamber unlocks the next level.

## Interactive tutorial

Choose **How to Play** from the game controls for a step-by-step guide to
placing and rotating reflectors, charging receivers, and protecting your energy
from spore traps. The guide can be skipped or reopened at any time.

## Mobile controls

On touch devices, tap a reflector to select it, drag it to reposition it, and
use the on-screen rotate buttons to aim it. The game canvas scales to fit the
screen; keyboard and mouse controls remain available on desktop.

## Audio

The game generates its original background melody and sound effects with the
Web Audio API. Use the Music and Sound Effects buttons to control them;
preferences are saved in the browser's local storage. Audio starts after the
first player interaction because browsers restrict autoplay.

## Settings

Open Settings to adjust music and sound-effect volume, screen brightness, or
fullscreen mode. Audio and brightness choices are saved in local storage;
fullscreen is controlled by the browser and must be enabled again after a
reload. Reset All Progress clears unlocked levels, achievements, and the
current run while keeping these settings.

## Achievements

Open Achievements to see locked and unlocked badges, earned stars, and energy
and chamber-completion progress. Achievements unlock once, award bonus score,
and are saved separately from audio and display settings.

## Achievements

Open Achievements to see earned badges, stars, bonus points, and progress toward
level-completion, energy-restoration, puzzle, and score milestones. Achievement
rewards are granted once and saved separately from audio and display settings.

## Run the project

Open `index.html` in a modern web browser. No build step or dependencies are
required.
