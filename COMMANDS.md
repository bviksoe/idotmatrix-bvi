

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
| --response-delay   |       | Tweak the idle delay. Default: `20` (millisec).

---

### Draw Multiple Pixels

Command: `draw-pixels`

| Option             | Def   | Description
|--------------------|-------|--------------------
| --coords           | Y     | List of pixel positions in format: `(x,y)` `(x,y)` ...
| --color            |       | Color to fill all pixels with.
| --style            |       | Drawing method.<br>Format: 0-2 or `plot`, `mirrorx`, `mirrory`
| --without-response |       | When 1, turns off protocol ACK (faster).
| --response-delay   |       | Tweak the idle delay. Default: `20` (millisec).

---

### Clock Effect

Command: `clock`

| Option             | Def   | Description
|--------------------|-------|--------------------
| --style            | Y     | Clock effect style.<br>Format: 0-7 or `default`, `xmas`, `racing`, `inverted`, `hourglass`, `frame`, `square`, `band`.
| --show-date        |       | Show the date on the clockface. This is a <i>flag</i>, so no value needed.
| --hours24          |       | Show time as 24-hours. This is a <i>flag</i>, so no value needed.

---

### Scrolling Text Effect

Command: `scrolltext`

| Option             | Def   | Description
|--------------------|-------|--------------------
| --text             | Y     | Text (long texts may not be supported).
| --style            |       | Scrolling style.<br>Format: 0-8 or `fixed`, `marquee`, `rtl`, `scrollup`, `scrolldown`, `strobe`, `fade`, `fallingblocks`, `laser`.
| --color            |       | Text color (for bg-mode `color`).
| --color-mode       |       | Color mode.<br>Format: 0-4 or `white`, `color`, `bluegradient`, `pastelgradient`, `pinkgradient`.
| --bg-color         |       | Background color (for bg-mode `color`).
| --bg-mode          |       | Background color mode.<br>Format: 0-1 or `black`, `color`.
| --speed            |       | Scrolling speed. Default: `100`.
| --text-size        |       | Font size. Format: `16`, `32` (Default: `32`).
| --screen-size      |       | Alternative to --text-size. Format: `32x32` (default: `32x32`).

---

### Display Static Image

Command: `image`

| Option             | Def   | Description
|--------------------|-------|--------------------
| --file             | Y     | Filename for image (jpg, png, bmp, avif).<br>ffmpeg will try to resize to your device's resolution.
| --screen-size      |       | Size of your device display. Format: `32x32` (default: `32x32`).
| --scale-algo       |       | The scaling algorithm to use in ffmpeg.<br>Format: `lanczos`, `neighbor`, `bilinear`, `bicubic`, `bicublin`, `area`, `gauss`, `spline`.
| --raw              |       | Send PNG image to device without processing (no ffmpeg). This is a <i>flag</i>, so no value needed.

---

### Display Animated Image

Command: `gif`

| Option             | Def   | Description
|--------------------|-------|--------------------
| --file             | Y     | Filename for image (only GIF images).<br>Pick simple animations only. ffmpeg will try to resize to your device's resolution.
| --screen-size      |       | Size of your device display. Format: `32x32` (default: `32x32`).
| --scale-algo       |       | The scaling algorithm to use in ffmpeg.<br>Format: `lanczos`, `neighbor`, `bilinear`, `bicubic`, `bicublin`, `area`, `gauss`, `spline`.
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
| --mode             | Y     | Mode.<br>Format: 0-2 or `reset`, `start`, `pause`, `continue`.

---

### Countdown Effect

Command: `countdown`

| Option             | Def   | Description
|--------------------|-------|--------------------
| --time             | Y     | Initial countdown value in format: `MM:SS` (minutes seconds).
| --mode             |       | Mode.<br>Format: 0-3 or `disable`, `start`, `pause`, `continue`.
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
| --flag             |       | Flag. Format: `0` or `1`, alternative `on` or `off`.
| --light            |       | Brightness percent?

---

### Set Draw Mode

Command: `set-draw-mode`

| Option             | Def   | Description
|--------------------|-------|--------------------
| --mode             | Y     | The drawing mode. Format: 0-1 or `disable`, `diy`.

---

### Reset Device

Command: `reset-device`

Soft reset of the device internals. No stored data is deleted; brightness is set to 80%.  
Use this when simple commands (clock, screen on/off) work, but `scrolltext`, `gif` and `image` show nothing.

Command: `reset-device-hard`

Deletes stored data on the device and resets it.

---

### Screen Freeze

Command: `screen-freeze`

---

### Screen Off

Command: `screen-off`

Turns the screen off.

Command: `screen-on`

Turns the screen on again after `screen-off` have been used.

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

### Test Device Connection

Command: `test-connection`

Utility exits with return-code `1` if the device is no longer connected or a package write error is detected.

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

