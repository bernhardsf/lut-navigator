// SPDX-License-Identifier: GPL-3.0-only
#pragma once
#include <filesystem>
#include <vector>
#include <cstdint>
#include <stdexcept>
#include <sstream>
#include <iomanip>
#ifdef _WIN32
#ifndef NOMINMAX
#define NOMINMAX
#endif
#include <windows.h>
#include <shlobj.h>
#include <bcrypt.h>
#else
#include <CommonCrypto/CommonDigest.h>
#include <unistd.h>
#include <pwd.h>
#endif

namespace navigator_color {
inline std::filesystem::path assetDirectory(){
#ifdef _WIN32
 // Match UXP os.homedir(), including profiles with non-ASCII names. Use the
 // profile explicitly so redirected APPDATA cannot disagree with the panel.
 PWSTR profile=nullptr;
 if(FAILED(SHGetKnownFolderPath(FOLDERID_Profile,0,nullptr,&profile)))throw std::runtime_error("Cannot locate LUT asset library");
 std::filesystem::path home(profile);CoTaskMemFree(profile);
 return home/L"AppData"/L"Local"/L"LUT Navigator"/L"Color"/L"assets";
#else
 struct passwd record{},*account=nullptr;char buffer[16384];
 if(getpwuid_r(getuid(),&record,buffer,sizeof(buffer),&account)!=0||!account)throw std::runtime_error("Cannot locate LUT asset library");
 return std::filesystem::path(account->pw_dir)/"Library"/"Application Support"/"LUT Navigator"/"Color"/"assets";
#endif
}

inline std::string assetId(const std::vector<uint8_t>& bytes){
 unsigned char digest[32];
#ifdef _WIN32
 struct Provider { BCRYPT_ALG_HANDLE handle=nullptr;~Provider(){if(handle)BCryptCloseAlgorithmProvider(handle,0);} } provider;
 if(BCryptOpenAlgorithmProvider(&provider.handle,BCRYPT_SHA256_ALGORITHM,nullptr,0)<0 ||
    BCryptHash(provider.handle,nullptr,0,const_cast<PUCHAR>(bytes.data()),static_cast<ULONG>(bytes.size()),digest,sizeof(digest))<0)
  throw std::runtime_error("Cannot verify LUT asset checksum");
#else
 CC_SHA256(bytes.data(),CC_LONG(bytes.size()),digest);
#endif
 std::ostringstream hash;for(int i=0;i<16;i++)hash<<std::hex<<std::setw(2)<<std::setfill('0')<<int(digest[i]);
 return hash.str();
}
}
