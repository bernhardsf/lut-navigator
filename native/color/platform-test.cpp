// SPDX-License-Identifier: GPL-3.0-only
#include "platform.hpp"
#include <fstream>
#include <iostream>
#include <iterator>
using namespace navigator_color;
int run(const std::filesystem::path& fixture){try{
 if(assetId({})!="e3b0c44298fc1c149afbf4c8996fb924" || assetId({'a','b','c'})!="ba7816bf8f01cfea414140de5dae2223")throw std::runtime_error("SHA-256 vector mismatch");
 std::ifstream file(fixture/"grade.lnclut",std::ios::binary);if(!file)throw std::runtime_error("Cannot read Unicode asset path");
 std::vector<uint8_t> bytes((std::istreambuf_iterator<char>(file)),{});
 std::ifstream label(fixture/"grade.name");std::string name;std::getline(label,name);
 std::cout<<assetId(bytes)<<"\n"<<name<<"\n"<<assetDirectory().generic_u8string()<<"\n";return 0;
 }catch(const std::exception& error){std::cerr<<error.what()<<"\n";return 1;}
}
#ifdef _WIN32
int wmain(int argc,wchar_t** argv){if(argc!=2)return 1;return run(std::filesystem::path(argv[1]));}
#else
int main(int argc,char** argv){if(argc!=2)return 1;return run(std::filesystem::u8path(argv[1]));}
#endif
