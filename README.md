# Fly around the solar system

**[Open it and fly](https://linkoinsight.github.io/solar-system/)**, in the browser on a computer or a phone. The sizes are real, the distances are real, and every planet stands where it is right now.

[![Saturn and its rings, close up](share.jpg)](https://linkoinsight.github.io/solar-system/)

Drag to look around, press a planet to go there, or take the tour. Go straight to one with the address: [#saturn](https://linkoinsight.github.io/solar-system/#saturn), [#jupiter](https://linkoinsight.github.io/solar-system/#jupiter), [#earth](https://linkoinsight.github.io/solar-system/#earth).

## How it was made

Someone said this to [Windfall](https://linkoinsight.github.io/windfall/), a free assistant for Windows 11:

> Make me a web page where I can fly around the solar system. Do it in the background.

30 minutes later the first version could be flown. Windfall chose the tools, found free maps of the planets and worked out where each planet is from NASA's own tables. Then somebody else tried it on a computer and a phone and wrote down what was wrong, twice, and Windfall worked through both lists.

Windfall ran the job on Claude Opus 5.6, through the Claude Code that was already on the computer. No person has written any of the code.

## How exact is it?

- The planets' places come from [JPL's approximate positions](https://ssd.jpl.nasa.gov/planets/approx_pos.html), good for the years 1800 to 2049.
- Our own Moon can be about 5 degrees off. The clouds and the city lights are pictures, not today's weather.
- The page says this too, under Help.

Tried in Chrome, Edge, Firefox and WebKit, the engine in Safari, but not yet on a real iPhone. If something looks wrong on yours, [tell us](https://github.com/linkoinsight/solar-system/issues/new).

## What is in `source`

`main.js` is the flying, `data.js` the numbers, `page.html` the page around it. `build.py` puts them together, and `art.py` and `art2.py` make the small pictures. They are kept as Windfall wrote them, and expect the maps and tools it had around it.

## Licences

- The page and its code: MIT, see [LICENSE](LICENSE).
- The maps of the Sun, the planets, our Moon, Saturn's rings and the Milky Way: [Solar System Scope](https://www.solarsystemscope.com/textures/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), resized and colour-adjusted.
- The maps of the other moons and Pluto: courtesy NASA/JPL-Caltech. Not endorsed by NASA.
- [three.js](https://threejs.org/) (MIT), star data from [d3-celestial](https://github.com/ofrohn/d3-celestial) (BSD 3-Clause), letters in [Jost](https://github.com/indestructible-type/Jost) (SIL Open Font License). All of them in full in [licenses.txt](licenses.txt).
