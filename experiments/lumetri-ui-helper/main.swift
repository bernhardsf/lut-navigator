import AppKit
import ApplicationServices
import Darwin
func output(_ value: Any) { if let data=try? JSONSerialization.data(withJSONObject:value,options:[.prettyPrinted,.sortedKeys]),let text=String(data:data,encoding:.utf8){print(text)} }
func failure(_ error:Error)->[String:Any] {if let e=error as? Failure{return ["state":"error","code":e.code,"message":e.message]};return ["state":"error","code":"protocol","message":"Helper could not validate the request. Reconnect and retry."]}
let args=CommandLine.arguments
if args.contains("--inspect") {
    do {output(["ok":true,"elements":try inspect()])}catch{output(failure(error));exit(1)}
    exit(0)
}
let bridge:URL
if let flag=args.firstIndex(of:"--serve"), args.count>flag+1 {bridge=URL(fileURLWithPath:args[flag+1],isDirectory:true)}
else {bridge=Bundle.main.bundleURL.deletingLastPathComponent().appendingPathComponent("bridge",isDirectory:true)}
do {
    try FileManager.default.createDirectory(at:bridge,withIntermediateDirectories:true,attributes:[.posixPermissions:0o700])
    umask(0o077)
    let lock=open(bridge.appendingPathComponent("helper.lock").path,O_CREAT|O_RDWR,0o600)
    guard lock>=0,flock(lock,LOCK_EX|LOCK_NB)==0 else {throw Failure("busy","A helper already owns this bridge.")}
    var seen=Set<String>()
    if let previous=try? readJSON(bridge.appendingPathComponent("request.json"),as:Request.self){seen.insert(previous.id)}
    let started=now()
    while true {
        let trusted=AXIsProcessTrusted()
        try writeJSON(["protocol":1,"timestamp":now(),"started":started,"ready":trusted,"pid":getpid(),"stage":"creative","host":"com.adobe.PremiereProBeta.27"],bridge.appendingPathComponent("health.json"))
        if let request=try? readJSON(bridge.appendingPathComponent("request.json"),as:Request.self),!seen.contains(request.id) {
            seen.insert(request.id)
            var result:[String:Any]
            do {result=try Engine(request,bridge).run()}catch{result=failure(error)}
            result["id"]=request.id;result["timestamp"]=now()
            try writeJSON(result,bridge.appendingPathComponent("result.json"))
            // Bound memory without allowing old requests to execute again in a long session.
            if seen.count>10000 {throw Failure("session","Restart the helper to begin another session.")}
        }
        RunLoop.current.run(until:Date(timeIntervalSinceNow:0.08))
    }
} catch {output(failure(error));exit(1)}
