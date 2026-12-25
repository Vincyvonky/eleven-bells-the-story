# Eleven Bells: The Story

> **For adults.** This horror game has very bloody death scenes, sudden loud noises and flashing light, and its title screen is bloody too. Settings → Blood limits the gore in the game to the last level or turns it off.

A first-person horror game that runs in the browser, on a computer or a phone. Play it at **https://vincyvonky.github.io/eleven-bells-the-story/** with headphones on.

You go home to your late mother's dark mansion because her letters say that it misses you. Eleven bells hold back the thing in the house. Every bell that falls makes it bigger.

- Eleven levels, two endings and a level select
- Nine ways to die. The last level shows them in third person
- A creature that sees fire and hears footsteps

## Controls

| Action | Keyboard and mouse | Phone |
| --- | --- | --- |
| Walk | W A S D | Left thumb |
| Look | Mouse | Right thumb |
| Hurry (loud) | Shift | Hurry |
| Crouch (quiet) | C | Crouch |
| Strike or blow out a match | Click or Space | Match |
| Take, read, unlock, hide | E | Use |
| Directions to the next thing | H | Hint |

## The game's files

The game is on the `gh-pages` branch. There is nothing to build. To run your own copy:

```sh
git clone -b gh-pages https://github.com/Vincyvonky/eleven-bells-the-story.git
cd eleven-bells-the-story
python3 -m http.server 8000
```

Then open http://localhost:8000. You need to be online, because three.js, N8AO and the fonts load from the web.

## Credits

Models, sounds, motion capture and textures come from free and open sources, mostly under Creative Commons licences that ask for credit. Everyone is named in [credits.txt](https://github.com/Vincyvonky/eleven-bells-the-story/blob/gh-pages/credits.txt), so keep that file with any copy. The death and fire sounds in `gore.mp3` are shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
