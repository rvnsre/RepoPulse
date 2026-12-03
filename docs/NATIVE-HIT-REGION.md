# RepoPulse V30 transparent-corner input

The island's rounded corners are a native input boundary, not only a CSS effect. Windows and X11 use Electron's native shaped-window API; the shape is recalculated in logical pixels after window size or screen changes. macOS uses Electron's global cursor position and switches input handling without changing keyboard focus. macOS input sampling is 24 ms, so edge crossings are not instantaneous.

On native Wayland, RepoPulse keeps rectangular input because global cursor coordinates are unavailable and the shaped-window path has not been verified there. Use Ctrl+Shift+H to hide and restore RepoPulse completely when you need the browser beneath it. The same shortcut is Cmd+Shift+H on macOS. A right-click Hide window menu appears only after successful shortcut registration. If a desktop environment rejects global shortcuts, close RepoPulse using the right-click Quit command and reopen it normally.

CI sends native pointer and keyboard events inside an isolated Xvfb session at 100%, 125% and 150% scale. Unlike a DOM-only test, the click-through check requires input to reach a second OS window behind the island. A green Linux run does not imply native Windows, macOS or Wayland pointer verification.

The dedicated Windows CI run uses native mouse/keyboard events on a disposable runner at 100%; macOS and Wayland native click-through are still separate verification tasks.
