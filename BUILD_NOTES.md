# Build notes

- Game: Hammer & House, an original four-end curling duel vs an AI skip.
- No numeric practice floor applies to this bounty (practice_floor applies=false);
  there is no local grade, the server judges screenshots plus a source outline.
- Screenshots are real headless-Chrome renders of the game's own posed scenes
  (`?shot=cover`, `?shot=play`, `?shot=end`), cropped to the canvas and saved as JPEG.
- Verified locally: physics rest positions for guard/draw/tee/hit weights, AI shot
  planning against a shot stone, and `MAKEFUN_OUTPUT_DIR=out node main.ts` writing
  game/, screenshots/ and dossier.json.
