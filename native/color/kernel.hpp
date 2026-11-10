// SPDX-License-Identifier: GPL-3.0-only
// Independent LUT evaluation shared by the native renderer and its tests.
#pragma once
#include <array>
#include <vector>
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <stdexcept>
namespace navigator_color {
using RGB=std::array<float,3>;
struct Cube { uint32_t size; RGB low,high; std::vector<float> values; };
inline Cube decode(const std::vector<uint8_t>& bytes) {
 if(bytes.size()<36 || std::memcmp(bytes.data(),"LNCLUT01",8))throw std::runtime_error("Invalid LUT asset header");
 auto u32=[&](size_t i){return uint32_t(bytes[i])|uint32_t(bytes[i+1])<<8|uint32_t(bytes[i+2])<<16|uint32_t(bytes[i+3])<<24;};
 auto f32=[&](size_t i){uint32_t u=u32(i);float f;std::memcpy(&f,&u,4);if(!std::isfinite(f)||std::abs(f)>1e37f)throw std::runtime_error("Invalid LUT asset number");return f;};
 Cube c{};c.size=u32(8);if(c.size<2||c.size>65||bytes.size()!=36+size_t(c.size)*c.size*c.size*12)throw std::runtime_error("Invalid LUT asset size");
 for(int k=0;k<3;k++){c.low[k]=f32(12+k*4);c.high[k]=f32(24+k*4);if(c.low[k]>=c.high[k])throw std::runtime_error("Invalid LUT input domain");}
 c.values.reserve((bytes.size()-36)/4);for(size_t i=36;i<bytes.size();i+=4)c.values.push_back(f32(i));return c;
}
inline RGB sample(const Cube& c,RGB rgb){
 int lo[3];float f[3];for(int k=0;k<3;k++){float x=std::clamp((rgb[k]-c.low[k])/(c.high[k]-c.low[k]),0.f,1.f)*(c.size-1);lo[k]=int(x);f[k]=x-lo[k];}
 RGB out{};for(int corner=0;corner<8;corner++){int q[3];float w=1;for(int k=0;k<3;k++){bool up=(corner>>k)&1;q[k]=std::min(int(c.size)-1,lo[k]+int(up));w*=up?f[k]:1-f[k];}size_t i=3*(q[0]+c.size*q[1]+c.size*c.size*q[2]);for(int k=0;k<3;k++)out[k]+=w*c.values[i+k];}return out;
}
inline RGB transform(RGB rgb,const Cube* technical,const Cube* creative,float amount){
 if(technical)rgb=sample(*technical,rgb);if(creative&&amount>0){auto graded=sample(*creative,rgb);for(int k=0;k<3;k++)rgb[k]+=(graded[k]-rgb[k])*amount;}return rgb;
}
}
