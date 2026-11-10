import AppKit
import ApplicationServices

struct Request: Codable {
    let id: String
    let project: String
    let sequence: String
    let clip: String
    let fingerprint: String
    let host: String
    let pid: Int32
    let stage: String
    let lut: String?
    let lutPath: String?
    let expires: Double
}
struct Lease: Codable { let id: String; let fingerprint: String; let expires: Double }
let now = { Date().timeIntervalSince1970 * 1000 }
func readJSON<T:Decodable>(_ url: URL, as: T.Type) throws -> T {
    let data = try Data(contentsOf:url)
    guard data.count < 65536 else {throw Failure("protocol", "Request is too large.")}
    return try JSONDecoder().decode(T.self,from:data)
}
func writeJSON(_ object: Any, _ url: URL) throws {
    try JSONSerialization.data(withJSONObject:object,options:[.sortedKeys]).write(to:url,options:.atomic)
}
func value(_ e: AXUIElement) -> String { string(e,kAXValueAttribute) }
func desc(_ e: AXUIElement) -> String { string(e,kAXDescriptionAttribute) }
func role(_ e: AXUIElement) -> String { string(e,kAXRoleAttribute) }
func enabled(_ e: AXUIElement) -> Bool { (attribute(e,kAXEnabledAttribute) as? Bool) != false }
func same(_ a: AXUIElement,_ b:AXUIElement) -> Bool {CFEqual(a,b)}
func belongs(_ e: AXUIElement, to ancestor:AXUIElement) -> Bool {
    var current:AXUIElement?=e
    for _ in 0..<20 {guard let c=current else {return false};if same(c,ancestor){return true};current=attribute(c,kAXParentAttribute).map{$0 as! AXUIElement}}
    return false
}
final class Engine {
    let request:Request, bridge:URL, app:NSRunningApplication, root:AXUIElement
    init(_ request:Request,_ bridge:URL) throws {
        self.request=request; self.bridge=bridge; self.app=try premiere();self.root=AXUIElementCreateApplication(app.processIdentifier)
        guard AXIsProcessTrusted() else {throw Failure("accessibility","Allow Accessibility for the helper before connecting.")}
        guard app.bundleIdentifier == request.host, app.processIdentifier == request.pid,
              supportedHosts.contains(request.host),
              ["creative","technical"].contains(request.stage), request.project.hasSuffix(".prproj"),
              !request.id.isEmpty, !request.clip.isEmpty, !request.sequence.isEmpty,
              request.lut != "", request.lut != "None", request.lut != "Browse...",
              !((request.lut ?? "").contains("\n")),request.expires-now() < 15000
        else {throw Failure("unsupported","This helper requires a supported Premiere host and Technical or Creative LUT stage.")}
        AXUIElementSetMessagingTimeout(root,1)
    }
    func validateFile() throws {
        guard let name=request.lut else {guard request.lutPath==nil else {throw Failure("lut","Invalid clear request.")};return}
        guard let path=request.lutPath else {throw Failure("lut","Missing LUT file path.")}
        let requested=URL(fileURLWithPath:path).resolvingSymlinksInPath().standardizedFileURL
        let directory=request.stage == "creative" ? "Creative" : "Technical"
        let roots=[FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/Adobe/Common/LUTs/\(directory)"),URL(fileURLWithPath:"/Library/Application Support/Adobe/Common/LUTs/\(directory)")]
        var matches=[URL]()
        for root in roots {
            guard let files=FileManager.default.enumerator(at:root,includingPropertiesForKeys:[.isRegularFileKey],options:[.skipsHiddenFiles]) else {continue}
            for case let file as URL in files {
                if ["cube","look"].contains(file.pathExtension.lowercased()),file.deletingPathExtension().lastPathComponent==name,
                   (try? file.resourceValues(forKeys:[.isRegularFileKey]).isRegularFile)==true {matches.append(file.resolvingSymlinksInPath().standardizedFileURL)}
            }
        }
        guard matches.count==1,matches[0]==requested else {throw Failure("installed-lut","Choose a uniquely named LUT from Adobe’s installed \(directory) folder. Arbitrary folders and duplicate names are not supported.")}
    }
    func guardLease(foreground:Bool=true) throws {
        // UXP overwrites its lease file in place. A reader can briefly observe
        // an empty/partial JSON document during renewal. Retry only this read;
        // never replay input, and still validate the original expiry below.
        var snapshot: Lease?
        for attempt in 0..<4 {
            snapshot=try? readJSON(bridge.appendingPathComponent("lease.json"),as:Lease.self)
            if snapshot != nil { break }
            if attempt<3 { Thread.sleep(forTimeInterval:0.01) }
        }
        guard let lease=snapshot else {throw Failure("target-changed","Cannot validate the current selection lease. No further input was sent.")}
        guard request.expires>now(), lease.expires>now(), lease.expires-now()<2500,
              lease.id==request.id,lease.fingerprint==request.fingerprint else {throw Failure("target-changed","Selection changed, request expired, or the panel disconnected.")}
        if foreground && NSWorkspace.shared.frontmostApplication?.processIdentifier != app.processIdentifier {
            throw Failure("focus","Premiere lost focus. No further input was sent.")
        }
    }
    func window() throws -> AXUIElement {
        let windows=children(root).filter {let t=string($0,kAXTitleAttribute);return t==request.project || t==request.project+" *"}
        guard windows.count==1 else {throw Failure("project","Cannot identify the expected project window.")}
        let nodes=children(windows[0])
        let clipButtons=nodes.filter {role($0)==kAXButtonRole && desc($0)==request.sequence+" • "+request.clip && value($0)=="Selected"}
        guard clipButtons.count==1 else {throw Failure("clip","Effect Controls must show the selected timeline clip, not source effects.")}
        return windows[0]
    }
    func lumetriControls() throws -> (AXUIElement,AXUIElement,[AXUIElement]) {
        let w=try window(), all=children(w)
        let resets=all.indices.filter {desc(all[$0])=="Reset Effect"}
        guard resets.count==3,let last=resets.last, last+2<all.count else {throw Failure("layout","Show Effect Controls with Motion, Opacity and exactly one expanded Lumetri Color effect (English UI).")}
        let tail=Array(all[(last+1)...].prefix { role($0) != "AXPage" })
        guard let basic=tail.first,role(basic)==kAXButtonRole,desc(basic).isEmpty,let r=bounds(basic), r.width==14 else {throw Failure("layout","Expand Lumetri Color in Effect Controls.")}
        let sections=tail.filter {e in guard role(e)==kAXButtonRole,desc(e).isEmpty,let b=bounds(e) else{return false};return b.width==r.width && abs(b.minX-r.minX)<0.5 && b.minY>=r.minY}
        guard sections.count>=2 else {throw Failure("layout","The Basic and Creative sections must be visible.")}
        return (sections[0],sections[1],tail)
    }
    func visiblePoint(_ element:AXUIElement) -> CGPoint? {
        guard let box=bounds(element) else{return nil}
        let candidates=[CGPoint(x:box.midX,y:box.midY),CGPoint(x:box.minX+min(5,box.width/2),y:box.midY),CGPoint(x:box.maxX-min(5,box.width/2),y:box.midY)]
        return candidates.first {point in
            var hit:AXUIElement?
            return AXUIElementCopyElementAtPosition(AXUIElementCreateSystemWide(),Float(point.x),Float(point.y),&hit) == .success && hit.map{belongs($0,to:element)} == true
        }
    }
    func click(_ element:AXUIElement, popupWindow:AXUIElement?=nil) throws {
        try guardLease();let w = try popupWindow ?? window()
        guard let box=bounds(element),let wb=bounds(w),box.width>0,box.height>0,wb.contains(box),enabled(element) else {throw Failure("offscreen","The target control is not visible. Scroll Effect Controls into view.")}
        guard let point=visiblePoint(element) else {throw Failure("occluded","Another panel covers the control. Move it aside and retry.")}
        guard let down=CGEvent(mouseEventSource:nil,mouseType:.leftMouseDown,mouseCursorPosition:point,mouseButton:.left),
              let up=CGEvent(mouseEventSource:nil,mouseType:.leftMouseUp,mouseCursorPosition:point,mouseButton:.left) else {throw Failure("input","Cannot create mouse input.")}
        down.setIntegerValueField(.mouseEventClickState,value:1)
        up.setIntegerValueField(.mouseEventClickState,value:1)
        try guardLease();down.post(tap:.cghidEventTap);Thread.sleep(forTimeInterval:0.18);up.post(tap:.cghidEventTap)
        Thread.sleep(forTimeInterval:0.15)
    }
    func menuKey(_ code:CGKeyCode) throws {
        try guardLease();_ = try popup()
        guard let down=CGEvent(keyboardEventSource:nil,virtualKey:code,keyDown:true),let up=CGEvent(keyboardEventSource:nil,virtualKey:code,keyDown:false) else {throw Failure("input","Cannot create key input.")}
        try guardLease();down.post(tap:.cghidEventTap);Thread.sleep(forTimeInterval:0.08);up.post(tap:.cghidEventTap)
        Thread.sleep(forTimeInterval:0.08)
    }
    func combo() throws -> AXUIElement {
        let (basic,creative,tail)=try lumetriControls()
        let technical=request.stage == "technical"
        guard value(technical ? basic:creative)=="Selected" else {throw Failure("layout",technical ? "Open Basic Correction in Lumetri Effect Controls, then select the LUT again.":"Open Creative in Lumetri Effect Controls, then select the LUT again.")}
        let menus=tail.filter {role($0)==kAXComboBoxRole && children($0).contains{desc($0)=="Browse..."}}
        let expected=(value(basic)=="Selected" ? 1:0)+(value(creative)=="Selected" ? 1:0)
        guard menus.count==expected else {throw Failure("ambiguous","Cannot uniquely identify the requested LUT dropdown.")}
        return menus[technical || value(basic) != "Selected" ? 0:1]
    }
    func popup() throws -> [AXUIElement] {
        let popups=children(root).filter {e in string(e,kAXTitleAttribute).isEmpty && children(e).contains{desc($0)=="UI_PopupScrollerButton"}}
        guard popups.count==1 else {throw Failure("popup","Expected one open LUT menu. No keyboard input was sent.")}
        let rows=children(popups[0]).filter {role($0)==kAXStaticTextRole}
        guard rows.count>3,desc(rows[0])=="None",desc(rows[2])=="Browse..." else {throw Failure("popup","Unexpected LUT menu structure.")}
        return rows
    }
    func run() throws -> [String:Any] {
        try guardLease(foreground:false);try validateFile()
        // An explicit panel request brings Premiere forward once. Any later focus change aborts.
        let w=try window()
        app.activate(options:[])
        AXUIElementPerformAction(w,kAXRaiseAction as CFString)
        Thread.sleep(forTimeInterval:0.2)
        try guardLease()
        let (basic, creative, _) = try lumetriControls()
        let section = request.stage == "technical" ? basic : creative
        if value(section) != "Selected" {
            try click(section)
            let (openedBasic, openedCreative, _) = try lumetriControls()
            guard value(request.stage == "technical" ? openedBasic : openedCreative) == "Selected" else {
                throw Failure("layout", "Premiere did not open the requested Lumetri section. No LUT was applied.")
            }
        }
        let menu=try combo()
        let names=children(menu).map{desc($0)}.filter{!$0.isEmpty}
        let target=request.lut ?? "None"
        let candidates=names.enumerated().filter{ $0.element==target && ($0.offset==0 || $0.offset>=3) }
        guard candidates.count==1 else {throw Failure("lut","LUT is missing from the installed menu or its name is ambiguous.")}
        try click(menu)
        do {
            let rows=try popup()
            let matches=rows.indices.filter{desc(rows[$0])==target && ($0==0 || $0>=3)}
            guard matches.count==1, let destination=matches.first else {throw Failure("lut","The open menu does not uniquely contain this LUT.")}
            // Popup AXValue marks the committed item, not the keyboard highlight.
            // Click the exact observed row instead of guessing how many keys were accepted.
            try guardLease()
            if request.lut==nil {
                // The current-look row can open under the pointer and None may be
                // clipped. Home targets the verified first row, independent of hover.
                guard destination==0 else {throw Failure("popup","None is not the first LUT menu entry.")}
                try menuKey(115)
                try menuKey(36)
            } else {
            var row=rows[destination]
            for _ in 0..<24 {
                if visiblePoint(row) != nil {break}
                try guardLease()
                guard let popupRoot=children(root).first(where:{children($0).contains{desc($0)=="UI_PopupScrollerButton"}}),let pr=bounds(popupRoot),let rr=bounds(row) else {throw Failure("popup","LUT menu disappeared.")}
                let scrollers=children(popupRoot).filter{desc($0)=="UI_PopupScrollerButton"}.sorted{(bounds($0)?.minY ?? 0)<(bounds($1)?.minY ?? 0)}
                guard scrollers.count==2 else {throw Failure("offscreen","Cannot reveal this LUT menu row.")}
                try click(scrollers[rr.midY<pr.midY ? 0:1],popupWindow:w)
                let updated=try popup()
                guard updated.count>destination,desc(updated[destination])==target else {throw Failure("popup","LUT menu changed while scrolling.")}
                row=updated[destination]
            }
            try click(row,popupWindow:w)
            }
            Thread.sleep(forTimeInterval:0.2)
            guard value(try combo())==target else {throw Failure("readback","Premiere did not confirm the requested Look. Inspect Lumetri before retrying.")}
            // Restore the browser after the verified selection: bringing the
            // project forward must not leave a floating LUT panel hidden behind it.
            let panels=children(root).filter { panel in
                children(panel).contains { page in
                    children(page).contains { desc($0)=="LUT Navigator" }
                }
            }
            if panels.count==1 { AXUIElementPerformAction(panels[0],kAXRaiseAction as CFString) }
            return ["state":"selected","look":target,"stage":request.stage]
        } catch {
            // Never send Escape into a timeline or another app after losing popup focus.
            if NSWorkspace.shared.frontmostApplication?.processIdentifier==app.processIdentifier,
               let popupRoot=children(root).first(where:{children($0).contains{desc($0)=="UI_PopupScrollerButton"}}) {
                AXUIElementPerformAction(popupRoot,kAXCancelAction as CFString)
            }
            throw error
        }
    }
}
