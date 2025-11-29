
# A simple idotmatrix client in Node.js

<br/>
<p align="center">
  <img src="assets/logo.png" width="280px" height="280px" >
</p>

## About The Project

This repository is a library for communicating with an **iDotMatrix**  device.<br>
These devices feature either a 32x32 or 64x64 RGB LED matrix.

You can buy these devices on the AliExpress shopping website and find the Android app here:
[iDotMatrix](https://play.google.com/store/apps/details?id=com.tech.idotmatrix&pli=1).<br>
This library was built on the work of the [idotmatrix repo](https://github.com/8none1/idotmatrix) to reverse engineer the Bluetooth protocol. So no app is ever needed.
Also this excellent Python example [python3-idotmatrix-client](https://github.com/derkalle4/python3-idotmatrix-client) provided inspiration.

To display images and GIFs, you must have [ffmpeg](https://www.ffmpeg.org/) in your system PATH.

## Built With

* [Node.js](https://nodejs.org/)
* [Noble](https://github.com/stoprocent/noble)
* [Jimp](https://github.com/jimp-dev/jimp)

## Getting Started

1. Clone the repo

```sh
git clone https://github.com/bviksoe/idotmatrix-bvi.git
```

2. `cd` to it

```sh
cd idotmatrix-bvi
```

3. Install packages using Node.js `npm` tool
    
```sh
npm install
```

4. Perform a test run...

```sh
node index.mjs auto clock --style frame
```

5. Install [ffmpeg](https://www.ffmpeg.org/) video utility to process displayed images and animated GIFs.
Make sure the utility is available in your system path.

```sh
ffmpeg -version
```

## Usage

Once installed, you can begin to execute commands on the iDotMatrix device.
You can perform single commands, as well as running a script with multiple actions.

The syntax for running a single command is:

```sh
node index.mjs <DEVICE> <YOUR_COMMAND_LINE_ARGUMENTS>
```

To discover your device, it must be turned on and ready for Bluetooth pairing.
Use the following `<DEVICE>` values to detect it.
```text
 "auto" - This will automatically try to discover a device
 <name> - Use the full display name of the device
 <mac>  - Use a MAC address in format: 11:22:33:44:55:66:77:88
```

While most examples shown here are single commands executed on the command line, you have the possibility to load a scripting file that contains multiple commands.

```sh
node index.mjs <DEVICE> @<FILENAME>
```

The `@filename` syntax will load the file and execute lines one-by-one.<br>
Any line beginning with the `#` character is treated as a comment.


## Supported Commands

An iDotMatrix device supports a range of effects and management commands, allowing you to display images, animated GIFs and draw on the LED display as a canvas.

### Command Syntax

Below is the full syntax for a command.<br>
Remember to prefix each command with `node index.mjs auto` when using the command line utility.

Commands are given in kebab-case format, such as:
```text
clear-screen
draw-pixel
```

Each command will take a range of options to customize the effect.
```text
draw-pixel --pos (5,5) --color blue
scrolltext --text "This is a text" --style scrollup --speed 90
```

## All Available Commands

Below is the full list of commands and options.

---

### Clear Screen

Command: `clear-screen`

| Option             | Def   | Description
|--------------------|-------|--------------------
| --color            | Y     | Background color to fill screen with.<br> Use any valid CSS color format: `black`, `rgb(0,0,0)`, `#000000`.

---

### Draw Pixel

Command: `draw-pixel`

| Option             | Def   | Description
|--------------------|-------|--------------------
| --pos              | Y     | Pixel position in format: `(x,y)` or `(x,y,color)`.
| --xy               |       | Same as <i>--pos</i>
| --color            |       | Color to fill pixel with.
| --without-response |       | When 1, turns off protocol ACK (faster).
| --response-delay   |       | Tweak the idle delay. Default: 20 (millisec).

---

### Draw Multiple Pixels

Command: `draw-pixels`

| Option             | Def   | Description
|--------------------|-------|--------------------
| --coords           | Y     | List of pixel positions in format: `(x,y)` `(x,y)` ...
| --color            |       | Color to fill all pixels with.
| --style            |       | Drawing method.<br>Format: 0-2 or `plot`,`mirrorx`,`mirrory`
| --without-response |       | When 1, turns off protocol ACK (faster).
| --response-delay   |       | Tweak the idle delay. Default: 20 (millisec).

---

### Clock Effect

Command: `clock`

| Option             | Def   | Description
|--------------------|-------|--------------------
| --style            | Y     | Clock effect style.<br>Format: 0-7 or `default`,`xmas`,`racing`,`inverted`,`hourglass`,`frame`,`square`,`band`.
| --showDate         |       | Show the date on the clockface. This is a <i>flag</i>, so no value needed.
| --hours24          |       | Show time as 24-hours. This is a <i>flag</i>, so no value needed.

---

### Scrolling Text Effect

Command: `scrolltext`

| Option             | Def   | Description
|--------------------|-------|--------------------
| --text             | Y     | Text (long texts may not be supported).
| --style            |       | Scrolling style.<br>Format: 0-8 or `fixed`,`marquee`,`rtl`,`scrollup`,`scrolldown`,`strobe`,`fade`,`fallingblocks`,`laser`.
| --color            |       | Text color (for bg-mode `color`).
| --bg-color         |       | Background color (for bg-mode `color`).
| --bg-mode          |       | Background color mode.<br>Format: 0-4 or `white`,`color`,`bluegradient`,`pastelgradient`,`pinkgradient`.
| --speed            |       | Scrolling speed (100 is a good value).

---

### Display Static Image

Command: `image`

| Option             | Def   | Description
|--------------------|-------|--------------------
| --file             | Y     | Filename for image (jpg, png, bmp, avif).
| --screen-size      |       | Size of your device display. Format: `32x32` (default: 32x32).
| --scale-algo       |       | The scaling algorithm to use in ffmpeg.<br>Format: `lanczos`,`neighbor`,`bilinear`,`bicubic`,`bicublin`,`area`,`gauss`,`spline`.
| --raw              |       | Send PNG image to device without processing (no ffmpeg). This is a <i>flag</i>, so no value needed.

---

### Display Animated Image

Command: `gif`

| Option             | Def   | Description
|--------------------|-------|--------------------
| --file             | Y     | Filename for image (only GIF images).<br>Pick simple animations only. ffmpeg will try to resize to your device's resolution.
| --screen-size      |       | Size of your device display. Format: `32x32` (default: 32x32).
| --scale-algo       |       | The scaling algorithm to use in ffmpeg.<br>Format: `lanczos`,`neighbor`,`bilinear`,`bicubic`,`bicublin`,`area`,`gauss`,`spline`.
| --raw              |       | Send GIF file to device without processing (no ffmpeg). This is a <i>flag</i>, so no value needed.

---

### Built-in Effects

Command: `effect`

| Option             | Def   | Description
|--------------------|-------|--------------------
| --style            | Y     | Effect type. Format: 0-9.
| --colors           |       | A list of colors to use. At least 2-8 colors must be given. <br>Format: `color` `color` `color` ...<br> Use any valid CSS color format: `black`, `rgb(0,0,0)`, `#000000`...

---

### Scoreboard Effect

Command: `scoreboard`

| Option             | Def   | Description
|--------------------|-------|--------------------
| --score1           |       | Value of score #1. Format: 0-999.
| --score2           |       | Value of score #2. Format: 0-999.

---

### Chronograph Effect

Command: `chronograph`

| Option             | Def   | Description
|--------------------|-------|--------------------
| --mode             | Y     | Mode.<br>Format: 0-2 or `reset`,`start`,`pause`,`continue`.

---

### Countdown Effect

Command: `countdown`

| Option             | Def   | Description
|--------------------|-------|--------------------
| --time             | Y     | Initial countdown value in format: `MM:SS` (minutes seconds).
| --mode             |       | Mode.<br>Format: 0-3 or `disable`,`start`,`pause`,`continue`.
| --colors           |       | A list of colors to use. <br>Format: `color` `color`<br> Use any valid CSS color format: `black`, `rgb(0,0,0)`, `#000000`...

---

### Set Time

Command: `set-time`

| Option             | Def   | Description
|--------------------|-------|--------------------
| --time             | Y     | Adjust system clock on device.<br>Format: `yyyy-mm-dd HH:MM` or any valid date format. Default: `now`.

---

### Set Eco Mode

Command: `set-eco-mode`

| Option             | Def   | Description
|--------------------|-------|--------------------
| --start-time       |       | The starting time. Format: `HH:MM`.
| --end-time         |       | The ending time. Format: `HH:MM`.
| --flag             |       | Flag? Format: `0` or `1`.
| --light            |       | Brightness percent?

---

### Reset Device

Command: `reset-device-hard`

---

### Screen Freeze

Command: `screen-freeze`

---

### Screen Off

Command: `screen-off`

---

### Screen On

Command: `screen-on`

---

### Set Screen Brightness

Command: `set-brightness`

| Option             | Def   | Description
|--------------------|-------|--------------------
| --percent          | Y     | Adjust screen brightness. Format: 0-100.

---

### Flip the Screen

Command: `flip-screen`

| Option             | Def   | Description
|--------------------|-------|--------------------
| --flip             |       | Flip screen upside-down. This is a <i>flag</i>, so no value needed.

---

### Sleep

Command: `sleep`

| Option             | Def   | Description
|--------------------|-------|--------------------
| --duration         |       | Duration to pause script (in seconds).

---

### Set Script Variable

Command: `set-var`

| Option             | Def   | Description
|--------------------|-------|--------------------
| --name             | Y     | Name of the variable.
| --expr             |       | Expression.<br>Examples: `1234`, `1 + other_variable`.
| --export           |       | Export variable to all future command options.

---

### Run JavaScript Code

Command: `run-script`

| Option             | Def   | Description
|--------------------|-------|--------------------
| --file             | Y     | A file with JavaScript source code.
| --random-file      |       | A list of files where a random entry will be chosen from.


## Useful Hints

Some useful hints on scripting commands:

```text
# Shortcut possible on default option (no --duration needed)
sleep 5

# Alternate command style (no kebab-case)
clearScreen red

# Script will loop forever
set-var loop-forever --expr 1

# Remember to quote/escape complex variable assignments
set-var my_complex_var --expr "other_var + \"more_text\""

# Use export. All commands now see hours24 option.
# Next Clock effect will be happy.
set-var hours24 --expr 1 --export

# Variables can be used as option values
set-var xyz --expr 3
sleep --duration $XYZ$
```

With the `run-script` command, you can write complex routines in a JavaScript file to control the device.<br>
Here is an example:
```javascript
await execute('clear-screen', { color: 'black' });
for (let i = 0; i < 5; i++)
  await execute('draw-pixel', { color: 'white', pos: `(${i},${i})` });
await execute('sleep', { duration: 10 });
```
In the script, Node.js modules `fs` and `path`, image library `jimp` and objects `device`, `options` and `vars` are available.

## Troubleshooting

Some hints in case of troubles:

* Use the latest version of Node.js (>= v22)
* Allow Node.js to build the Bluetooth library support using the pre-gyp build tool.
  If you opted out of pre-gyp, reinstall both Node.js and npm.
* Your PC must be equipped with a Bluetooth v4 adapter or better.
* Code was tested on Windows. Let me know of LINUX troubles.
