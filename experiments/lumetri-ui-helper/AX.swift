import AppKit
import ApplicationServices

func attribute(_ element: AXUIElement, _ name: String) -> CFTypeRef? {
    AXUIElementSetMessagingTimeout(element,0.3)
    var value: CFTypeRef?
    guard AXUIElementCopyAttributeValue(element, name as CFString, &value) == .success else { return nil }
    return value
}
func string(_ e: AXUIElement, _ key: String) -> String { attribute(e, key) as? String ?? "" }
func children(_ e: AXUIElement) -> [AXUIElement] { attribute(e, kAXChildrenAttribute) as? [AXUIElement] ?? [] }
func bounds(_ e: AXUIElement) -> CGRect? {
    guard let pv = attribute(e, kAXPositionAttribute), CFGetTypeID(pv) == AXValueGetTypeID(),
          let sv = attribute(e, kAXSizeAttribute), CFGetTypeID(sv) == AXValueGetTypeID() else { return nil }
    var p = CGPoint.zero, s = CGSize.zero
    guard AXValueGetValue(pv as! AXValue, .cgPoint, &p), AXValueGetValue(sv as! AXValue, .cgSize, &s) else { return nil }
    return CGRect(origin: p, size: s)
}
func walk(_ root: AXUIElement) -> [AXUIElement] {
    var result: [AXUIElement] = [], pending = [root]
    while let e = pending.popLast(), result.count < 8000 {
        result.append(e); pending.append(contentsOf: children(e).reversed())
    }
    return result
}
let supportedHosts = ["com.adobe.PremierePro.26", "com.adobe.PremiereProBeta.27"]
func premiere() throws -> NSRunningApplication {
    let apps = NSWorkspace.shared.runningApplications.filter { supportedHosts.contains($0.bundleIdentifier ?? "") }
    guard apps.count == 1 else { throw Failure("host", "Open exactly one supported Premiere application.") }
    return apps[0]
}
struct Failure: Error { let code: String; let message: String; init(_ code: String, _ message: String) { self.code=code;self.message=message } }
func inspect() throws -> [[String:Any]] {
    guard AXIsProcessTrusted() else { throw Failure("accessibility", "Accessibility permission is required for LUT Navigator Helper.") }
    let app = try premiere(), root = AXUIElementCreateApplication(app.processIdentifier)
    return walk(root).enumerated().map { i,e in
        var info:[String:Any] = ["index":i,"role":string(e,kAXRoleAttribute),"title":string(e,kAXTitleAttribute),"description":string(e,kAXDescriptionAttribute),"value":String(describing:attribute(e,kAXValueAttribute) ?? "" as CFString)]
        if let r=bounds(e) {info["bounds"]=[r.minX,r.minY,r.width,r.height]}
        return info
    }
}
