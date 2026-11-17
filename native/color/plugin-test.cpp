// SPDX-License-Identifier: GPL-3.0-only
// Load the real Windows DLL, not the standalone interpolation kernel.
#include <windows.h>
#include "AEConfig.h"
#include "AE_Effect.h"
#include <iostream>
#include <cstring>
int wmain(int argc,wchar_t** argv){
 if(argc!=2)return 1;
 HMODULE module=LoadLibraryW(argv[1]);if(!module){std::cerr<<"Cannot load effect DLL: "<<GetLastError()<<"\n";return 1;}
 using Entry=PF_Err (*)(PF_Cmd,PF_InData*,PF_OutData*,PF_ParamDef*[],PF_LayerDef*,void*);
 auto entry=reinterpret_cast<Entry>(GetProcAddress(module,"EffectMain"));
 auto resource=FindResourceW(module,MAKEINTRESOURCEW(16000),L"PiPL");if(!resource)resource=FindResourceW(module,MAKEINTRESOURCEW(16000),L"PIPL");
 PF_OutData output{};
 bool valid=entry&&resource&&SizeofResource(module,resource)>0&&entry(PF_Cmd_ABOUT,nullptr,&output,nullptr,nullptr,nullptr)==PF_Err_NONE&&std::strstr(output.return_msg,"LUT Navigator Color 0.2.0");
 if(valid)std::cout<<"Windows effect DLL loaded, PiPL resource found, EffectMain ABOUT returned version 0.2.0.\n";
 else std::cerr<<"Windows effect DLL entry point/resource smoke check failed.\n";
 FreeLibrary(module);return valid?0:1;
}
