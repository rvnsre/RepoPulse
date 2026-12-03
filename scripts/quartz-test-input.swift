import CoreGraphics
import Foundation

// This helper is built only on a disposable hosted test runner. It never
// requests permission or changes Accessibility, TCC, or machine settings.
let args = Array(CommandLine.arguments.dropFirst())
func fail(_ message: String, _ code: Int32) -> Never {
    FileHandle.standardError.write(Data((message + "\n").utf8))
    exit(code)
}
guard ProcessInfo.processInfo.environment["RP_ISOLATED_NATIVE_TEST"] == "1" else {
    fail("Not an isolated test desktop.", 64)
}
guard CGPreflightPostEventAccess() else {
    fail("Quartz event posting is not allowed in this runner session.", 77)
}
if args == ["preflight"] { exit(0) }
let source = CGEventSource(stateID: .hidSystemState)
func postMouse(_ type: CGEventType, _ point: CGPoint) {
    guard let event = CGEvent(mouseEventSource: source, mouseType: type, mouseCursorPosition: point, mouseButton: .left) else {
        fail("Unable to construct Quartz mouse event.", 1)
    }
    if type == .leftMouseDown || type == .leftMouseUp { event.setIntegerValueField(.mouseEventClickState, value: 1) }
    event.post(tap: .cghidEventTap)
}
if ["move", "click"].contains(args.first ?? ""),args.count == 3,let x = Double(args[1]),let y = Double(args[2]),x.isFinite,y.isFinite {
    let point = CGPoint(x: x, y: y)
    if args.first == "move" {
        guard CGWarpMouseCursorPosition(point) == .success else {
            fail("Unable to move the test desktop cursor.", 1)
        }
        postMouse(.mouseMoved, point)
        exit(0)
    }
    postMouse(.leftMouseDown, point)
    Thread.sleep(forTimeInterval: 0.08)
    postMouse(.leftMouseUp, point)
    exit(0)
}
if args.first == "key",args.count == 2,let key = ["Tab":48,"Return":36,"Escape":53][args[1]] {
    for down in [true,false] {
        guard let event = CGEvent(keyboardEventSource: source, virtualKey: CGKeyCode(key), keyDown: down) else {
            fail("Unable to construct Quartz keyboard event.", 1)
        }
        event.post(tap: .cghidEventTap)
    }
    exit(0)
}
fail("Unexpected test command.", 64)
