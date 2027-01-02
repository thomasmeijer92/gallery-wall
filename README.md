# Gallery wall

[![Checks](../../actions/workflows/ci.yml/badge.svg)](../../actions/workflows/ci.yml)

Design a gallery wall in your browser, and see the whole thing before you drill the first hole.

You choose how many frames you want, how big they are, and how much space sits between them. The tool fills in the rest, lines everything up, and hangs it in a 3D room with your own measurements. Then you print the plan, with the place of every frame and every screw.

It's made for the wall behind a crib. The interface is in Dutch, and [the words you need](#find-your-way-in-dutch) are below. There's no website to visit, so you [run it on your own computer](#run-it).

![The example room with 11 frames above a crib, and the sliders next to it](docs/room.jpg)

## What it can do

- Mix frames from 9 sizes in centimeters, 10×15 to 70×100, into 1 block with straight sides. Switch off the sizes you can't buy. There are no inch sizes, so first check that a store near you sells metric frames.
- Lock the number of small, medium, or large frames and fit the rest around it.
- Keep up to 4 frames you already own, all the same size, in every layout.
- Show the wall straight from the front with the measurements next to it, or in the room with daylight from a window on the left.
- Give the new frames a straight, wavy, or scalloped edge, in the colors you pick.
- Hang your own photos. The tool looks for a frame with the right shape and crops each photo to fit. Empty frames get a drawing.
- Print a shopping list and a hanging plan.

![The printed plan: what to buy, a numbered drawing of the wall, and a table with the place of every frame and screw](docs/plan.png)

## Frames above a crib

Health Canada advises parents to [hang artwork away from the crib](https://www.canada.ca/en/public-health/services/safe-sleep/setting-up-nursery.html).

Hanging frames there anyway? Hang them as high as the wall allows.

On average, a 2-year-old reaches 100 cm above the mattress, and a 3-year-old 110 cm ([DINBelg 2005](https://www.dinbelg.be/anthropometry.htm)). About half reach higher, so don't count on any height to keep them out of reach.

The frames in the example room hang at 100 cm too, so raise yours with **Ruimte boven het bedje** (space above the crib).

That slider counts from the top edge of the crib. So take the height you want above the mattress, and subtract the distance from the mattress up to that edge. In the example room that's 50 cm: for 130 cm above the mattress, set the slider to 80. The plan counts from the floor, so it says 160 cm there.

Pick light frames with plastic instead of glass, and replace the glass in frames you already own. Check the wall for cables and pipes, and use 2 screws per frame, with wall anchors (plugs) that suit the wall. Pull hard on every frame before your child sleeps under it, and do that again now and then.

## Run it

First install [Node.js](https://nodejs.org/en/download) 22.12 or newer. There's an installer on that page.

1. Click the green **Code** button at the top of this page, then **Download ZIP**, and unzip it. Or clone the repository.
2. Open a terminal (Command Prompt on Windows), type `cd` and a space, drag the unzipped folder into it, and press Enter. You need the folder that holds `package.json`.
3. Run `npm install`. You only do this once.
4. Run `npm run dev` and open the address it prints in your browser. Opening `index.html` yourself just gives you an empty page.

Keep the terminal open while you use the tool, and press Ctrl+C to stop it. Next time you only need steps 2 and 4, and [the link to your design](#your-room-stays-with-you).

Want it on your phone? Stop the tool, run `npm run dev -- --host`, and open the Network address it prints, on the same Wi-Fi. To see your own design there, copy your link from the `#` to the end, and put that after the address.

It works in Chrome and Edge from version 111 (tested in Chromium, which both are built on), and in Firefox from version 121. Safari's engine works too, but it was only tested on Linux. Nothing has been tested in Safari itself or on a real phone yet, so if something looks off there, [open an issue](../../issues/new/choose).

## Find your way in Dutch

You start in an example room that counts 2 frames of 50×70 as yours. Fill in **Maten** (measurements) first, because it can change the whole layout.

| On the screen | What it does |
| --- | --- |
| **Kamer**, **Vooraanzicht** | Switch between the room and the front view |
| **Indeling** (layout) | Set the number of frames (**lijsten**), and how many of them are small (**klein**, up to 21×30), medium (**middel**, 30×40 to 50×50), or large (**groot**, from 50×70). Below that you set the space between the frames (**Ruimte tussen de lijsten**), above the crib (**Ruimte boven het bedje**), and up to the ceiling (**Ruimte tot het plafond**). Those spaces can also change the numbers, even a locked one that no longer fits |
| **Stijl** (style) | Pick the edges, and the colors of the frames and the room. **Wissel kleuren** (swap colors) deals the colors out again, and the edges too while they're on **Mix**. **Verras me** (surprise me) picks new colors and edges. There's no undo for either |
| **Foto's** | Add your own photos with **Foto's toevoegen** (add photos), as JPG or PNG, or drag them onto the wall. **Wissel foto's** (swap photos) hangs them in other frames. **Evenveel lijsten als foto's** (as many frames as photos) gives each photo a frame, and **Meer lijsten** (more frames) as many of them as fit. After **Alles verwijderen** (remove all), **Ongedaan maken** (undo) brings them back |
| **Maten** | Fill in your own measurements, as explained below |
| **vrij**, **vast** | The padlock next to a slider: free or locked. Click it to lock a number as it is, or to free it again. Moving a slider locks it too, and the free numbers follow. If the locked numbers don't fit together, the last one you set wins, and another lock opens |
| **Andere indeling** | Get a new layout that keeps what you locked. There's no undo, so copy the link first if you like what hangs there. In a narrow window it's the button with 2 crossing arrows |
| **Kopieer link** | Copy a link to your design. A browser can refuse that, for example on a phone at the Network address. Then the link shows up in a field, and you copy it from there |
| **Boodschappenlijst en ophangplan** | Open the shopping list and the plan |

The space between 2 frames can be a little more or less than you set, because the sides of the block stay straight.

Under **Maten** you find these groups, with every measurement in cm. 1 foot is 30.5 cm, and 1 inch is 2.54 cm. Press Enter after each number:

| Group | What to fill in |
| --- | --- |
| **Kamer** (room) | **Breedte** is the width of the wall, **Diepte** the depth of the room, and **Plafond** the height of the ceiling |
| **Plek voor de lijsten** (place for the frames) | Frames hang between **Vanaf** (from) and **Tot** (to), both measured from the left corner of the wall. The crib always stands halfway between them, so pick them with the middle of your own crib in the middle. Check both again when you change the width of the wall |
| **Bedje** (crib) | **Breedte** is the side along the wall, and **Diepte** the other side. **Bovenrand** (top edge) and **Matras** (top of the mattress) are measured from the floor |
| **Raam** (window) | You only see the window in the 3D room, so this one can wait. **Afstand** is how far it sits from the wall with the frames, **Breedte** and **Hoogte** are its own size, and **Vensterbank** is the height of the sill |
| **Lijsten die je al hebt** (frames you already own) | How many and which size. Set the number to 0 if you have no frames yet |
| **Formaten om uit te kiezen** (sizes to pick from) | Switch sizes on or off. **Rand links en rechts samen** (edge left and right together) is how much wider a frame is than the photo size, and how much higher too. It's 1 number for every frame, even the ones you already own |

The button at the end, **Terug naar het voorbeeld**, goes back to the example room and drops your settings. **Ongedaan maken** (undo) gets them back, as long as you don't change anything else first.

## Before you buy or drill

1. Look for frames with 2 hooks on the back, because the plan puts 2 screws behind every frame. Then look up their outer size. Frames are sold by photo size: that's the size on the box and in your shopping list.

   The tool counts on an outer size that's 3 cm more, in width and in height. If yours is different, change **Rand links en rechts samen** under **Maten** before you print. If your frames differ from each other, fill in the largest number.

   That number can change the whole layout. Lock the numbers of small, medium, and large frames first, and look at the wall again.
2. Copy the link, and paste it in a note or an email to yourself. Then open the plan, and press **Print of bewaar als pdf** (print or save as PDF). Print it in color, because a square in the shopping list shows the color of each frame.

   Keep the print, because a newer version of the tool can turn the same link into another layout.
3. Take the print to the store. **Nog kopen** (still to buy) lists the frames, and **Om op te hangen** (for hanging) the rest: screws with wall anchors, a level, paper, and painter's tape.

   The list names the edge of every frame: **strakke rand** is straight, **golfrand** is wavy, and **ribbelrand** is scalloped, with small round bumps.

   If the frames in the store have another outer size, change that number at home and print again.

## Hang the frames

The print explains it in 6 steps, under **Zo hang je de lijsten op** (this is how you hang the frames). In English:

1. Use a level to draw the dashed line from the plan on your wall. The number next to it is its height above the floor, and the lowest frames go right on top of it.
2. Cut a sheet of paper for every frame, as wide as **Breed** and as high as **Hoog** in the table. Lay it on the back of the frame, in the middle if the frame is a bit smaller, and poke a hole at every hook.
3. Turn the sheet over, and write the number of the frame on it, with an arrow to the top. Tape it to the wall: **Links** is how far it sits from the left corner of the wall, and **Onderkant** how far above your line.
4. Step back, and move the sheets until it looks right.
5. Drill through the holes in the paper.
6. Take the sheet down, hang the frame, and put a level on it before you start on the next one.

In the table, **Nr** is the number in the drawing. **Lijst** (frame) says which frame gets that number: **staand** hangs upright, and **liggend** on its side. The color is only a word there, or a code if you picked your own, so look for the same one in the shopping list, next to its square. The comma is a decimal point: 47,5 is 47.5 cm.

You can also drill without the sheets, if your frames have 2 hooks at 1/4 and 3/4 of the width. **Schroef links** (left screw) and **Schroef rechts** (right screw) are measured from the left corner of the wall, and **Schroefhoogte** (height of the screws) up from your line.

That height counts on hooks 3 cm below the top. If yours sit higher or lower, change **Van bovenrand tot haakje** (from the top edge to the hook, 10 cm at most) in the plan, print it again, and copy the link again.

## Your room stays with you

Your design lives in the address of the page, after the `#`. Browsers don't send that part to a server. Keep the link to keep the design, because the plain address always opens the example room.

Once [your own copy is online](#put-your-own-copy-online), you can send the link to someone else too. A link that starts with `localhost` only opens on a computer where the tool is running.

Photos stay in your own browser, at the address where you added them. They're never in the link.

## Put your own copy online

`npm run build` writes a static site to `dist`. Any web host can serve that folder, even from a subfolder.

## Change it

It's built with React, TypeScript, Vite, and Three.js. [CONTRIBUTING.md](CONTRIBUTING.md) shows where everything lives and which checks to run.

## License

[MIT](LICENSE). Copy it, change it, and use it for your own wall.
