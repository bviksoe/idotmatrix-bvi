
# A simple idotmatrix client in Node.js

<br/>
<p align="center">
  <img src="assets/logo.png" width="280px" height="280px" >
</p>

## About The Project

This repository is a library for communicating with an **iDotMatrix** device.  
These devices feature either a 32x32 or 64x64 RGB LED matrix.

You can buy these devices on the AliExpress shopping website and find the Android app here:
[iDotMatrix](https://play.google.com/store/apps/details?id=com.tech.idotmatrix&pli=1).  
This library was built on the work of the [idotmatrix repo](https://github.com/8none1/idotmatrix) to reverse engineer the Bluetooth protocol. 
So no app is ever needed.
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

So, for just starting a regular effect on the command line, do this:

```sh
node index.mjs auto scrolltext --style marquee --text "This is a test"
```

While most examples shown here are single commands executed on the command line, you have the possibility to load a command file that contains multiple commands.

```sh
node index.mjs <DEVICE> @<FILENAME>
```

The `@filename` syntax will load the file and execute lines one-by-one.  
Any line beginning with the `#` character is treated as a comment.

You can try to run the sample test file:

```sh
node index.mjs auto @scripts/test001.txt
```


## Supported Commands

An iDotMatrix device supports a range of effects and management commands, allowing you to display images, animated GIFs and draw on the LED display like a canvas.

### Command Syntax

Below is the full syntax for a command.  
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

The complete command list with parameters can be found here: 
[All Commands](./COMMANDS.md).

<div class="interface">

| Command                                                  | Description
|----------------------------------------------------------|-----------------------------------
| [clear-screen](./COMMANDS.md#clear-screen )              | Clears the screen.
| [draw-pixel](./COMMANDS.md#draw-pixel)                   | Draw a pixel on the screen.
| [draw-pixels](./COMMANDS.md#draw-multiple-pixels)        | Draw several pixels (same color).
| [clock](./COMMANDS.md#clock-effect)                      | Show the clockface effect.
| [scrolltext](./COMMANDS.md#scrolling-text-effect)        | Marquee scrolling text effect.
| [image](./COMMANDS.md#display-static-image)              | Show a static image.
| [gif](./COMMANDS.md#display-animated-image)              | Show an animated GIF image.
| [effect](./COMMANDS.md#built-in-effects)                 | Show some built-in pixel effects.
| [scoreboard](./COMMANDS.md#scoreboard-effect)            | Show the Scoreboard effect.
| [chronograph](./COMMANDS.md#chronograph-effect)          | Show the Chronograph effect.
| [countdown](./COMMANDS.md#countdown-effect)              | Show the Countdown effect.
| [set-time](./COMMANDS.md#set-time)                       | Set the system time on the device.
| [set-eco-mode](./COMMANDS.md#set-eco-mode)               | Enable eco friendly mode.
| [set-draw-mode](./COMMANDS.md#set-draw-mode)             | Set drawing mode.
| [test-connection](./COMMANDS.md#test-device-connection)  | Test availablility of device.
| [reset-device](./COMMANDS.md#reset-device)               | Soft reset; fixes uploads (text/GIF) being ignored.
| [reset-device-hard](./COMMANDS.md#reset-device)          | Delete data and reset device.
| [screen-freeze](./COMMANDS.md#screen-freeze)             | Freeze the screen.
| [screen-off](./COMMANDS.md#screen-off)                   | Turn the screen off.
| [screen-on](./COMMANDS.md#screen-on)                     | Turn the screen on.
| [set-brightness](./COMMANDS.md#set-screen-brightness)    | Set the screen brightness.
| [flip-screen](./COMMANDS.md#flip-the-screen)             | Flip the screen up-side down.
| [sleep](./COMMANDS.md#sleep)                             | Pause a bit (_scripting_).
| [set-var](./COMMANDS.md#set-script-variable)             | Set a variable (_scripting_).
| [run-script](./COMMANDS.md#run-javascript-code)          | Run a JavaScript plugin (_scripting_).

</div>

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

With the `run-script` command, you can write complex routines in a JavaScript file to control the device.  
Here is an example:
```javascript
await execute('clear-screen', { color: 'black' });
for (let i = 0; i < 5; i++)
  await execute('draw-pixel', { color: 'white', pos: `(${i},${i})` });
await execute('sleep', { duration: 10 });
```
In the script, Node.js modules `fs` and `path`, image libraries `jimp` and `gifwrap`, and objects `device`, `options` and `vars` are available.

## Troubleshooting

Some hints in case of troubles:

* Use the latest version of Node.js (>= v22)
* Allow Node.js to build the Bluetooth library support using the pre-gyp build tool.
  If you opted out of pre-gyp, reinstall both Node.js and npm.
* Your PC must be equipped with a Bluetooth v4 adapter or better.
* Use the `reset-device` command if scrolltext is not working.
* Code was tested on Windows. Let me know of LINUX troubles.
