// SPDX-License-Identifier: GPL-3.0-only
// New native effect; no vendor effect code or private Lumetri data is used.
#include "AEConfig.h"
#include "AE_Effect.h"
#include "AE_EffectCB.h"
#include "AE_Macros.h"
#include "Param_Utils.h"
#include "SPBasic.h"
#include "PrSDKAESupport.h"
#include "AE_EffectSuites.h"
#include "kernel.hpp"
#include <CommonCrypto/CommonDigest.h>
#include <fstream>
#include <memory>
#include <mutex>
#include <map>
#include <sstream>
#include <iomanip>
#include <unistd.h>
#include <pwd.h>
using namespace navigator_color;
namespace {
constexpr int intensity=17,technicalLabel=18,creativeLabel=19,bypass=20,count=21;
std::map<std::string,std::string> labels;
std::string assetDirectory(){struct passwd record{},*account=nullptr;char buffer[16384];if(getpwuid_r(getuid(),&record,buffer,sizeof(buffer),&account)!=0||!account)throw std::runtime_error("Cannot locate LUT asset library");return std::string(account->pw_dir)+"/Library/Application Support/LUT Navigator/Color/assets/";}
std::mutex cacheMutex;
std::map<std::string,std::shared_ptr<const Cube>> cache;
std::string id(PF_ParamDef* p[],int offset){std::ostringstream s;bool any=false;for(int i=0;i<8;i++){int v=p[offset+i]->u.sd.value;if(v<0||v>65535)throw std::runtime_error("Invalid LUT asset ID");any|=v!=0;s<<std::hex<<std::setw(4)<<std::setfill('0')<<v;}return any?s.str():"";}
std::shared_ptr<const Cube> load(const std::string& key){
 if(key.empty())return {};
 std::lock_guard<std::mutex> lock(cacheMutex);
 if(auto i=cache.find(key);i!=cache.end())return i->second;
 struct passwd record{},*account=nullptr;char userBuffer[16384];if(getpwuid_r(getuid(),&record,userBuffer,sizeof(userBuffer),&account)!=0||!account)throw std::runtime_error("Cannot locate LUT asset library");
 std::string path=std::string(account->pw_dir)+"/Library/Application Support/LUT Navigator/Color/assets/"+key+".lnclut";
 std::ifstream file(path,std::ios::binary|std::ios::ate);if(!file)throw std::runtime_error("Missing LUT asset. Restore the LUT Navigator Color asset library on this computer.");
 auto n=file.tellg();if(n<36||n>36+65*65*65*12)throw std::runtime_error("Invalid LUT asset length");
 std::vector<uint8_t> bytes(static_cast<size_t>(n));file.seekg(0);if(!file.read(reinterpret_cast<char*>(bytes.data()),n))throw std::runtime_error("Cannot read LUT asset");
 unsigned char digest[CC_SHA256_DIGEST_LENGTH];CC_SHA256(bytes.data(),CC_LONG(bytes.size()),digest);std::ostringstream h;for(int i=0;i<16;i++)h<<std::hex<<std::setw(2)<<std::setfill('0')<<int(digest[i]);if(h.str()!=key)throw std::runtime_error("LUT asset checksum mismatch");
 auto cube=std::make_shared<const Cube>(decode(bytes));if(cache.size()>=16)cache.erase(cache.begin());cache.emplace(key,cube);return cube;
}
PF_Err params(PF_InData* in_data,PF_OutData* out_data){
 for(int stage=0;stage<2;stage++)for(int i=0;i<8;i++){PF_ParamDef def{};def.flags=PF_ParamFlag_CANNOT_TIME_VARY|PF_ParamFlag_CANNOT_INTERP|PF_ParamFlag_SUPERVISE;def.ui_flags=PF_PUI_INVISIBLE;std::string name=std::string(stage?"Creative asset ":"Technical asset ")+std::to_string(i+1);PF_ADD_SLIDER(name.c_str(),0,65535,0,65535,0,1+stage*8+i);}
 PF_ParamDef def{};PF_ADD_FLOAT_SLIDERX("Creative intensity",0,100,0,100,100,1,PF_ValueDisplayFlag_PERCENT,0,intensity);
 for(int index: {technicalLabel,creativeLabel}){def={};def.flags=PF_ParamFlag_CANNOT_TIME_VARY|PF_ParamFlag_CANNOT_INTERP;def.ui_flags=PF_PUI_DISABLED;PF_ADD_POPUP(index==technicalLabel?"Technical LUT":"Creative LUT",1,1,"None",index);}
 def={};PF_ADD_CHECKBOXX("Bypass LUTs",FALSE,PF_ParamFlag_CANNOT_TIME_VARY|PF_ParamFlag_SUPERVISE,bypass);
 out_data->num_params=count;return PF_Err_NONE;
}
PF_Err updateUI(PF_InData* in,PF_ParamDef* p[]){
 const PF_ParamUtilsSuite3* suite=nullptr;if(in->pica_basicP->AcquireSuite(kPFParamUtilsSuite,kPFParamUtilsSuiteVersion3,reinterpret_cast<const void**>(&suite)))return PF_Err_NONE;
 for(int stage=0;stage<2;stage++){
  auto key=id(p,stage?9:1);std::string name="None";
  if(!key.empty()){std::ifstream f(assetDirectory()+key+".name");if(f)std::getline(f,name);else name="Imported LUT ("+key.substr(0,8)+")";}
  for(auto& c:name)if(c=='|'||static_cast<unsigned char>(c)<32)c=' ';if(name.size()>240){size_t end=240;while(end>0&&(static_cast<unsigned char>(name[end])&0xc0)==0x80)--end;name.resize(end);}
  // Retain backing strings: the SDK may keep the menu text pointer.
  auto& stable=labels.try_emplace(name,name).first->second;
  int index=stage?creativeLabel:technicalLabel;PF_ParamDef def=*p[index];def.u.pd.num_choices=1;def.u.pd.u.PF_DEF_NAMESPTR=stable.c_str();def.ui_flags|=PF_PUI_DISABLED;
  suite->PF_UpdateParamUI(in->effect_ref,index,&def);
 }
 in->pica_basicP->ReleaseSuite(kPFParamUtilsSuite,kPFParamUtilsSuiteVersion3);return PF_Err_NONE;
}
PF_Err render(PF_InData* in,PF_ParamDef* p[],PF_LayerDef* output){
 bool original=p[bypass]->u.bd.value!=0;auto technical=original?std::shared_ptr<const Cube>{}:load(id(p,1)),creative=original?std::shared_ptr<const Cube>{}:load(id(p,9));float amount=std::clamp(float(p[intensity]->u.fs_d.value)/100,0.f,1.f);
 const PF_PixelFormatSuite1* suite=nullptr;if(in->pica_basicP->AcquireSuite(kPFPixelFormatSuite,1,reinterpret_cast<const void**>(&suite)))return PF_Err_BAD_CALLBACK_PARAM;
 PrPixelFormat format;PF_Err err=suite->GetPixelFormat(output,&format);in->pica_basicP->ReleaseSuite(kPFPixelFormatSuite,1);if(err)return err;
 if(format!=PrPixelFormat_BGRA_4444_32f&&format!=PrPixelFormat_BGRA_4444_8u)return PF_Err_BAD_CALLBACK_PARAM;
 auto* source=&p[0]->u.ld;if(source->width!=output->width||source->height!=output->height)return PF_Err_BAD_CALLBACK_PARAM;
 for(int y=0;y<output->height;y++){
  const auto* src=reinterpret_cast<const uint8_t*>(source->data)+y*source->rowbytes;auto* dst=reinterpret_cast<uint8_t*>(output->data)+y*output->rowbytes;
  if(!technical&&!creative){std::memcpy(dst,src,output->width*(format==PrPixelFormat_BGRA_4444_32f?16:4));continue;}
  for(int x=0;x<output->width;x++){
   RGB rgb;float a;if(format==PrPixelFormat_BGRA_4444_32f){auto* s=reinterpret_cast<const float*>(src)+4*x;a=s[3];rgb={s[2],s[1],s[0]};}else{auto* s=src+4*x;a=s[3]/255.f;rgb={s[2]/255.f,s[1]/255.f,s[0]/255.f};}
   if(a>0){for(auto& c:rgb)c/=a;rgb=transform(rgb,technical.get(),creative.get(),amount);for(auto& c:rgb)c*=a;}
   if(format==PrPixelFormat_BGRA_4444_32f){auto* d=reinterpret_cast<float*>(dst)+4*x;d[0]=rgb[2];d[1]=rgb[1];d[2]=rgb[0];d[3]=a;}else{auto* d=dst+4*x;for(int k=0;k<3;k++)d[k]=uint8_t(std::lround(std::clamp(rgb[2-k],0.f,1.f)*255));d[3]=src[4*x+3];}
  }
 }
 return PF_Err_NONE;
}
}
extern "C" __attribute__((visibility("default"))) PF_Err EffectMain(PF_Cmd cmd,PF_InData* in,PF_OutData* out,PF_ParamDef* p[],PF_LayerDef* output,void*){
 try{switch(cmd){
 case PF_Cmd_GLOBAL_SETUP:{out->my_version=PF_VERSION(0,2,0,PF_Stage_DEVELOP,1);out->out_flags=PF_OutFlag_DEEP_COLOR_AWARE|PF_OutFlag_SEND_UPDATE_PARAMS_UI;out->out_flags2=0;
 const PF_PixelFormatSuite1* suite=nullptr;if(in->pica_basicP->AcquireSuite(kPFPixelFormatSuite,1,reinterpret_cast<const void**>(&suite)))return PF_Err_BAD_CALLBACK_PARAM;
 suite->ClearSupportedPixelFormats(in->effect_ref);suite->AddSupportedPixelFormat(in->effect_ref,PrPixelFormat_BGRA_4444_32f);suite->AddSupportedPixelFormat(in->effect_ref,PrPixelFormat_BGRA_4444_8u);in->pica_basicP->ReleaseSuite(kPFPixelFormatSuite,1);break;}
 case PF_Cmd_PARAMS_SETUP:return params(in,out);
 case PF_Cmd_UPDATE_PARAMS_UI:case PF_Cmd_USER_CHANGED_PARAM:return updateUI(in,p);
 case PF_Cmd_RENDER:return render(in,p,output);
 case PF_Cmd_ABOUT:std::snprintf(out->return_msg,sizeof(out->return_msg),"LUT Navigator Color 0.2.0 — independent CPU LUT renderer");break;
 default:break;}return PF_Err_NONE;
 }catch(const std::exception& e){std::snprintf(out->return_msg,sizeof(out->return_msg),"LUT Navigator Color: %s",e.what());out->out_flags|=PF_OutFlag_DISPLAY_ERROR_MESSAGE;return PF_Err_INTERNAL_STRUCT_DAMAGED;}catch(...){return PF_Err_INTERNAL_STRUCT_DAMAGED;}
}
