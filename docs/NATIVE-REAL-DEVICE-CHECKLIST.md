# Real-device acceptance for transparent corners

Run these checks using the **test candidate**, not the older public V30 Preview 1, with a browser placed directly behind the island. Use a harmless local page, blank tab or browser chrome. Do not change OS permissions for the packaged app; this app does not need to synthesize input.

| Check | Expected result |
| --- | --- |
| Windows 11 at 100%, 125%, and 150%, including an external display with another scale | The pointer hits the browser in both clear Mini corners and the lower Advanced corners. It does not reach the browser through the visible black island. Repeat after crossing displays, changing scale, and restoring from sleep. |
| macOS on Apple Silicon and Intel, including a Retina display | At least 30 passes between visible and clear Mini regions. Clear corners reach the browser after moving the pointer; visible Preview and NEXT controls keep working. Check a normal paced click, a fast click, and a stationary click after changing modes. |
| Linux X11 and native Wayland | X11 should route clear-corner clicks; vary scale if the desktop supports it. On native Wayland, rectangular routing remains the documented limitation. Use Hide to reclaim input normally and verify mouse use recovers after restoring. |
| Keyboard and recovery on all platforms | With RepoPulse focused, Tab makes focus visible, Enter opens the focused control, Escape returns to the smaller mode, and Ctrl/⌘+Shift+H hides and restores the whole window where the system registered the shortcut. Right-click Quit works even if the shortcut is unavailable. |
| Current browser-window regression | Click a real Firefox/Chrome tab immediately beside/behind the island without disabling the app. Clicking a colored part of the island should never silently trigger the browser instead. |

Capture the app commit, OS version, display scales, browser, repro steps, and result. Label forced Electron scale as **runner emulation**, not a monitor/system setting. Label Quartz runner input as **synthetic native input**, not a physical mouse. A skipped or permission-blocked test is **not verified**, even if its CI job is green. Do not merge a platform regression or widen desktop permissions just to make a test pass.

The platform-policy tests use the production main-process implementation with mocked Electron calls. They prove transitions, focus non-interference, and no unsupported Wayland cursor lookup. They do not prove native mouse delivery.
