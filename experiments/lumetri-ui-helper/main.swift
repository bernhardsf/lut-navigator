import AppKit
import ApplicationServices
import Darwin
func output(_ value: Any) { if let data=try? JSONSerialization.data(withJSONObject:value,options:[.prettyPrinted,.sortedKeys]),let text=String(data:data,encoding:.utf8){print(text)} }
func failure(_ error:Error)->[String:Any] {if let e=error as? Failure{return ["state":"error","code":e.code,"message":e.message]};return ["state":"error","code":"protocol","message":"Helper could not validate the request. Reconnect and retry."]}
let args=CommandLine.arguments
if args.contains("--check") {
    let host=try? premiere()
    let identifier:String=host?.bundleIdentifier ?? ""
    let process:Int32=host?.processIdentifier ?? 0
    output(["protocol":2,"accessibility":AXIsProcessTrusted(),"host":identifier,"hostPid":process])
    exit(0)
}
if args.contains("--inspect") {
    do {output(["ok":true,"elements":try inspect()])}catch{output(failure(error));exit(1)}
    exit(0)
}
let bridge:URL
if let flag=args.firstIndex(of:"--serve"), args.count>flag+1 {bridge=URL(fileURLWithPath:args[flag+1],isDirectory:true)}
else {bridge=FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/LUT Navigator/bridge",isDirectory:true)}
final class HelperMenu: NSObject {
    let item=NSStatusBar.system.statusItem(withLength:NSStatusItem.variableLength)
    let bridge:URL
    init(_ bridge:URL){
        self.bridge=bridge;super.init()
        item.button?.title="LUT"
        item.button?.toolTip="LUT Navigator helper"
        let menu=NSMenu()
        let title=NSMenuItem(title:"LUT Navigator Helper",action:nil,keyEquivalent:"");title.isEnabled=false;menu.addItem(title)
        let folder=NSMenuItem(title:"Show connection folder",action:#selector(showFolder),keyEquivalent:"");folder.target=self;menu.addItem(folder)
        let permissions=NSMenuItem(title:"Accessibility settings…",action:#selector(showSettings),keyEquivalent:"");permissions.target=self;menu.addItem(permissions)
        menu.addItem(NSMenuItem.separator())
        let quit=NSMenuItem(title:"Quit LUT Navigator Helper",action:#selector(stop),keyEquivalent:"");quit.target=self;menu.addItem(quit);item.menu=menu
    }
    @objc func showFolder(){NSWorkspace.shared.open(bridge)}
    @objc func showSettings(){if let url=URL(string:"x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility"){NSWorkspace.shared.open(url)}}
    @objc func stop(){exit(0)}
}
var helperMenu:HelperMenu?
do {
    try FileManager.default.createDirectory(at:bridge,withIntermediateDirectories:true,attributes:[.posixPermissions:0o700])
    umask(0o077)
    let lock=open(bridge.appendingPathComponent("helper.lock").path,O_CREAT|O_RDWR,0o600)
    guard lock>=0,flock(lock,LOCK_EX|LOCK_NB)==0 else {throw Failure("busy","A helper already owns this bridge.")}
    var seen=Set<String>()
    if let previous=try? readJSON(bridge.appendingPathComponent("request.json"),as:Request.self){seen.insert(previous.id)}
    let application=NSApplication.shared
    application.setActivationPolicy(.accessory)
    helperMenu=HelperMenu(bridge)
    let started=now()
    let timer=Timer.scheduledTimer(withTimeInterval:0.08,repeats:true){ _ in
      do {
        let currentHost=try? premiere()
        let trusted=AXIsProcessTrusted() && currentHost != nil
        let identifier:String=currentHost?.bundleIdentifier ?? ""
        let process:Int32=currentHost?.processIdentifier ?? 0
        try writeJSON(["protocol":2,"timestamp":now(),"started":started,"ready":trusted,"pid":getpid(),"stages":["creative","technical"],"host":identifier, "hostPid":process],bridge.appendingPathComponent("health.json"))
        if let request=try? readJSON(bridge.appendingPathComponent("request.json"),as:Request.self),!seen.contains(request.id) {
            seen.insert(request.id)
            var result:[String:Any]
            do {result=try Engine(request,bridge).run()}catch{result=failure(error)}
            result["id"]=request.id;result["timestamp"]=now()
            try writeJSON(result,bridge.appendingPathComponent("result.json"))
            // Bound memory without allowing old requests to execute again in a long session.
            if seen.count>10000 {throw Failure("session","Restart the helper to begin another session.")}
        }
      } catch {output(failure(error));exit(1)}
    }
    application.run()
    timer.invalidate()
} catch {output(failure(error));exit(1)}
