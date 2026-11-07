// Independently authored diagnostic plugin. Adobe SDK headers stay external.
#import <Foundation/Foundation.h>
#include <chrono>
#include <new>
#include <vector>
#include <adobesdk/AdobesdkStringSuite.h>
#include <adobesdk/controlsurface/plugin/ControlSurfacePluginSuite.h>
#include <adobesdk/controlsurface/plugin/ControlSurfaceLumetriSuite.h>
#include <adobesdk/controlsurface/host/ControlSurfaceHostSuite.h>
#include <adobesdk/controlsurface/host/ControlSurfaceHostLumetriSuite.h>

namespace {
SPBasicSuite* basic = nullptr;
const SPSuitesSuite* suites = nullptr;
const ADOBESDK_StringSuite1* strings = nullptr;
const ADOBESDK_ControlSurfaceHostSuite2* host = nullptr;
const ADOBESDK_ControlSurfaceHostLumetriSuite1* lumetri = nullptr;
SPSuiteListRef registry = nullptr;
struct Instance {
    ADOBESDK_ControlSurfaceHostLumetriRef ref = nullptr;
    std::chrono::steady_clock::time_point last{};
};
NSString* root() { return @PROBE_DIRECTORY; }
void save(NSString* filename, NSDictionary* value) {
    @autoreleasepool {
        NSData* data = [NSJSONSerialization dataWithJSONObject:value options:NSJSONWritingPrettyPrinted error:nil];
        [data writeToFile:[root() stringByAppendingPathComponent:filename] atomically:YES];
    }
}
NSString* text(const ADOBESDK_String& value) {
    uint32_t count = 0;
    strings->CopyToUTF8String(&value, nullptr, &count);
    if (!count || count > 65536) return @"";
    std::vector<ADOBESDK_UTF8Char> bytes(count);
    if (strings->CopyToUTF8String(&value, bytes.data(), &count) != kSPNoError) return @"";
    return [NSString stringWithUTF8String:reinterpret_cast<const char*>(bytes.data())] ?: @"";
}
struct SDKString {
    ADOBESDK_String value{};
    ~SDKString() { if (strings) strings->DisposeString(&value); }
};
SPErr allocate(const char* value, ADOBESDK_String* out) {
    return strings->AllocateFromUTF8(reinterpret_cast<const ADOBESDK_UTF8Char*>(value), out);
}
void snapshot(Instance* instance) {
    @autoreleasepool {
        NSMutableArray* menus = [NSMutableArray array];
        NSMutableArray* parameters = [NSMutableArray array];
        uint32_t count = 0;
        SPErr menuResult = lumetri->GetMenuCount(instance->ref, &count);
        if (menuResult == kSPNoError && count < 256) {
            for (uint32_t i = 0; i < count; i++) {
                SDKString id, name, value;
                SPErr status = lumetri->GetMenu(instance->ref, i, &id.value, &name.value);
                SPErr read = status == kSPNoError ? lumetri->GetMenuValue(instance->ref, &id.value, &value.value) : status;
                [menus addObject:@{@"index":@(i), @"id":text(id.value), @"name":text(name.value), @"value":text(value.value), @"status":@(status), @"readStatus":@(read)}];
            }
        }
        count = 0;
        SPErr parameterResult = lumetri->GetParameterCount(instance->ref, &count);
        if (parameterResult == kSPNoError && count < 4096) {
            for (uint32_t i = 0; i < count; i++) {
                SDKString id, name;
                float minimum = 0, maximum = 0, value = 0;
                SPErr status = lumetri->GetParameter(instance->ref, i, &id.value, &name.value, &minimum, &maximum);
                SPErr read = status == kSPNoError ? lumetri->GetParameterValue(instance->ref, &id.value, &value) : status;
                [parameters addObject:@{@"index":@(i), @"id":text(id.value), @"name":text(name.value), @"minimum":@(minimum), @"maximum":@(maximum), @"value":@(value), @"status":@(status), @"readStatus":@(read)}];
            }
        }
        save(@"snapshot.json", @{@"readOnly":@YES, @"timestamp":@([[NSDate date] timeIntervalSince1970]), @"menuStatus":@(menuResult), @"parameterStatus":@(parameterResult), @"menus":menus, @"parameters":parameters});
    }
}
SPErr connect(ADOBESDK_ControlSurfacePluginRef plugin, ADOBESDK_ControlSurfaceHostRef ref, ADOBESDK_ControlSurfaceRef* out) {
    auto* instance = reinterpret_cast<Instance*>(plugin);
    SPErr result = host->GetLumetriRef(ref, &instance->ref);
    *out = reinterpret_cast<ADOBESDK_ControlSurfaceRef>(instance);
    save(@"connection.json", @{@"status":@(result), @"hasLumetri":@(instance->ref != nullptr)});
    return result;
}
SPErr disconnect(ADOBESDK_ControlSurfacePluginRef plugin) { reinterpret_cast<Instance*>(plugin)->ref = nullptr; return kSPNoError; }
SPErr pluginID(ADOBESDK_ControlSurfacePluginRef, ADOBESDK_String* out) { return allocate("org.bernhardsf.navigator.lumetri-probe", out); }
SPErr displayName(ADOBESDK_ControlSurfacePluginRef, ADOBESDK_String* out) { return allocate("LUT Navigator Probe (read-only)", out); }
SPErr settings(ADOBESDK_ControlSurfacePluginRef, ADOBESDK_String* out) { return allocate("", out); }
SPErr setSettings(ADOBESDK_ControlSurfacePluginRef, const ADOBESDK_String*) { return kSPNoError; }
SPErr hasDialog(ADOBESDK_ControlSurfacePluginRef, ADOBESDK_Boolean* out) { *out = kAdobesdk_False; return kSPNoError; }
SPErr dialog(ADOBESDK_ControlSurfacePluginRef, void*, ADOBESDK_Boolean* changed) { *changed = kAdobesdk_False; return kSPUnimplementedError; }
SPErr lifecycle(ADOBESDK_ControlSurfacePluginRef) { return kSPNoError; }
SPErr modeChange(ADOBESDK_ControlSurfacePluginRef, uint32_t) { return kSPNoError; }
ADOBESDK_ControlSurfacePluginSuite2 pluginSuite{connect, disconnect, pluginID, displayName, settings, setSettings, hasDialog, dialog, lifecycle, lifecycle, modeChange};
SPErr config(ADOBESDK_ControlSurfaceRef, ADOBESDK_String* out) { return allocate("navigator-lumetri-probe", out); }
SPErr flags(ADOBESDK_ControlSurfaceRef, uint32_t* out) { *out = kADOBESDK_ControlSurfaceFlag_CanDisplayUnicode; return kSPNoError; }
template<class T> SPErr unsupported(ADOBESDK_ControlSurfaceRef, T* out) { *out = nullptr; return kSPUnimplementedError; }
SPErr update(ADOBESDK_ControlSurfaceRef ref) {
    auto* instance = reinterpret_cast<Instance*>(ref);
    auto now = std::chrono::steady_clock::now();
    if (instance->ref && now - instance->last > std::chrono::seconds(2)) {
        instance->last = now;
        snapshot(instance);
    }
    return kSPNoError;
}
SPErr getLumetri(ADOBESDK_ControlSurfaceRef ref, ADOBESDK_ControlSurfaceLumetriRef* out) { *out = reinterpret_cast<ADOBESDK_ControlSurfaceLumetriRef>(ref); return kSPNoError; }
ADOBESDK_ControlSurfaceSuite3 surfaceSuite{config, flags, unsupported<ADOBESDK_ControlSurfaceTransportRef>, unsupported<ADOBESDK_ControlSurfaceMixerRef>, unsupported<ADOBESDK_ControlSurfaceMarkerRef>, unsupported<ADOBESDK_ControlSurfaceCommandRef>, update, getLumetri, unsupported<ADOBESDK_ControlSurfaceColorGradeRef>};
SPErr mode(ADOBESDK_ControlSurfaceLumetriRef, uint32_t) { return kSPNoError; }
SPErr parameter(ADOBESDK_ControlSurfaceLumetriRef, const ADOBESDK_String*, float) { return kSPNoError; }
SPErr menu(ADOBESDK_ControlSurfaceLumetriRef, const ADOBESDK_String*, const ADOBESDK_String*) { return kSPNoError; }
SPErr all(ADOBESDK_ControlSurfaceLumetriRef) { return kSPNoError; }
ADOBESDK_ControlSurfaceLumetriSuite1 notificationSuite{mode, parameter, menu, all};
template<class T> SPErr acquire(const char* name, int version, const T** out) { return basic->AcquireSuite(name, version, reinterpret_cast<const void**>(out)); }
SPErr registerSuite(const char* name, int version, const void* suite) {
    SPSuiteRef result = nullptr;
    return suites->AddSuite(registry, nullptr, name, version, version, suite, &result);
}
SPErr shutdown() {
    if (registry && suites) suites->FreeSuiteList(registry);
    registry = nullptr;
    if (lumetri) basic->ReleaseSuite(kADOBESDK_ControlSurfaceHostLumetriSuite, 1);
    if (host) basic->ReleaseSuite(kADOBESDK_ControlSurfaceHostSuite, 2);
    if (strings) basic->ReleaseSuite(kADOBESDK_StringSuite, 1);
    if (suites) basic->ReleaseSuite(kSPSuitesSuite, kSPSuitesSuiteVersion);
    lumetri = nullptr; host = nullptr; strings = nullptr; suites = nullptr;
    return kSPNoError;
}
SPErr startup() {
    SPErr error = acquire(kADOBESDK_StringSuite, 1, &strings);
    if (!error) error = acquire(kSPSuitesSuite, kSPSuitesSuiteVersion, &suites);
    if (!error) error = acquire(kADOBESDK_ControlSurfaceHostSuite, 2, &host);
    if (!error) error = acquire(kADOBESDK_ControlSurfaceHostLumetriSuite, 1, &lumetri);
    if (!error) error = suites->AllocateSuiteList(kSPRuntimeStringPool, kSPRuntimePluginList, &registry);
    if (!error) error = registerSuite(kADOBESDK_ControlSurfacePluginSuite, 2, &pluginSuite);
    if (!error) error = registerSuite(kADOBESDK_ControlSurfaceSuite, 3, &surfaceSuite);
    if (!error) error = registerSuite(kADOBESDK_ControlSurfaceLumetriSuite, 1, &notificationSuite);
    save(@"startup.json", @{@"status":@(error)});
    if (error) shutdown();
    return error;
}
SPErr create(ADOBESDK_ControlSurfacePluginRef* out) {
    auto* instance = new (std::nothrow) Instance;
    *out = reinterpret_cast<ADOBESDK_ControlSurfacePluginRef>(instance);
    return instance ? kSPNoError : kSPOutOfMemoryError;
}
SPErr destroy(ADOBESDK_ControlSurfacePluginRef ref) { delete reinterpret_cast<Instance*>(ref); return kSPNoError; }
SPErr list(SPSuiteListRef* out) { *out = registry; return kSPNoError; }
}
extern "C" __attribute__((visibility("default"))) SPErr EntryPoint(SPBasicSuite* suite, uint32_t major, uint32_t minor, ADOBESDK_ControlSurfaceHostID hostID, ADOBESDK_ControlSurfacePluginFuncs* out) {
    if (!suite || !out || hostID != kADOBESDK_ControlSurfaceHost_PremierePro) return kSPBadParameterError;
    basic = suite;
    *out = {startup, shutdown, create, destroy, list};
    save(@"entry.json", @{@"major":@(major), @"minor":@(minor), @"host":@(hostID)});
    return kSPNoError;
}
