#import <Cocoa/Cocoa.h>
@interface Installer : NSObject <NSApplicationDelegate>
@property NSWindow *window;
@property NSTextView *log;
@property NSButton *button;
@property BOOL running;
@end
@implementation Installer
- (void)applicationDidFinishLaunching:(NSNotification *)notification {
 self.window=[[NSWindow alloc] initWithContentRect:NSMakeRect(0,0,600,420) styleMask:NSWindowStyleMaskTitled|NSWindowStyleMaskClosable backing:NSBackingStoreBuffered defer:NO];
 self.window.title=@"Install LUT Navigator";[self.window center];
 NSTextField *title=[NSTextField labelWithString:@"LUT Navigator for Premiere Pro"];
 title.font=[NSFont boldSystemFontOfSize:23];title.frame=NSMakeRect(24,361,552,32);[self.window.contentView addSubview:title];
 NSTextField *intro=[NSTextField wrappingLabelWithString:@"Installs the panel and native color effect for your Mac account.\nSave your work and quit Premiere Pro before continuing."];
 intro.frame=NSMakeRect(24,299,552,48);[self.window.contentView addSubview:intro];
 NSScrollView *scroll=[[NSScrollView alloc] initWithFrame:NSMakeRect(24,80,552,202)];scroll.hasVerticalScroller=YES;scroll.borderType=NSBezelBorder;
 self.log=[[NSTextView alloc] initWithFrame:NSMakeRect(0,0,548,202)];self.log.editable=NO;self.log.font=[NSFont systemFontOfSize:12];self.log.autoresizingMask=NSViewWidthSizable;self.log.textContainer.widthTracksTextView=YES;
 self.log.string=@"Requires Apple silicon, Creative Cloud and Premiere Pro 26+.\n\nYour LUT library and project assets will be kept. No administrator password is required.\n\nThis installer is ad-hoc signed and not notarized.";
 scroll.documentView=self.log;[self.window.contentView addSubview:scroll];
 self.button=[NSButton buttonWithTitle:@"Install" target:self action:@selector(install:)];self.button.bezelStyle=NSBezelStyleRounded;self.button.frame=NSMakeRect(448,24,128,32);self.button.keyEquivalent=@"\r";[self.window.contentView addSubview:self.button];
 [self.window makeKeyAndOrderFront:nil];[NSApp activateIgnoringOtherApps:YES];
}
- (void)install:(id)sender {
 if(self.running)return;
 self.running=YES;self.button.enabled=NO;[self.window standardWindowButton:NSWindowCloseButton].enabled=NO;self.log.string=@"Checking requirements and installing…\n";
 NSString *resources=NSBundle.mainBundle.resourcePath;
 dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0), ^{
  NSTask *task=[NSTask new];NSPipe *pipe=[NSPipe pipe];task.executableURL=[NSURL fileURLWithPath:@"/bin/bash"];task.arguments=@[[resources stringByAppendingPathComponent:@"install.sh"],resources];task.standardOutput=pipe;task.standardError=pipe;
  NSError *error=nil;NSString *output;BOOL success=NO;
  if([task launchAndReturnError:&error]){NSData *data=[pipe.fileHandleForReading readDataToEndOfFile];[task waitUntilExit];output=[[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding]?:@"Installer returned unreadable output.";success=task.terminationStatus==0;}else{output=error.localizedDescription;}
  dispatch_async(dispatch_get_main_queue(), ^{
   self.running=NO;[self.window standardWindowButton:NSWindowCloseButton].enabled=YES;self.log.string=output;self.button.enabled=YES;
   if(success){self.button.title=@"Done";self.button.action=@selector(done:);}else{self.button.title=@"Try Again";}
  });
 });
}
- (void)done:(id)sender {[NSApp terminate:nil];}
- (NSApplicationTerminateReply)applicationShouldTerminate:(NSApplication *)sender {
 if(self.running){NSBeep();return NSTerminateCancel;}return NSTerminateNow;
}
- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)sender {return YES;}
@end
int main(int argc,const char *argv[]){@autoreleasepool{NSApplication *app=[NSApplication sharedApplication];[app setActivationPolicy:NSApplicationActivationPolicyRegular];Installer *delegate=[Installer new];app.delegate=delegate;[app run];}return 0;}
