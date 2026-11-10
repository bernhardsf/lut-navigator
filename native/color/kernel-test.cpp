#include "kernel.hpp"
#include <cassert>
#include <fstream>
#include <iostream>
using namespace navigator_color;
int main(int argc,char** argv){
 if(argc==3){std::ifstream f(argv[1],std::ios::binary);std::vector<uint8_t>b((std::istreambuf_iterator<char>(f)),{});auto c=decode(b);std::ofstream o(argv[2],std::ios::binary);for(int i=0;i<4096;i++){RGB rgb={float(i%17)/16,float(i%31)/30,float(i%43)/42};auto out=sample(c,rgb);o.write(reinterpret_cast<char*>(out.data()),12);}return 0;}
 Cube c{2,{0,0,0},{1,1,1},{}};for(int b=0;b<2;b++)for(int g=0;g<2;g++)for(int r=0;r<2;r++)c.values.insert(c.values.end(),{float(r),float(g),float(b)});
 auto close=[](RGB a,RGB b){for(int i=0;i<3;i++)assert(std::abs(a[i]-b[i])<1e-5);};
 close(sample(c,{.2f,.5f,.9f}),{.2f,.5f,.9f});close(sample(c,{-1,2,.5f}),{0,1,.5f});
 Cube invert=c;for(auto& f:invert.values)f=1-f;
 close(transform({.2f,.5f,.9f},nullptr,&invert,0),{.2f,.5f,.9f});close(transform({.2f,.5f,.9f},nullptr,&invert,.5),{.5,.5,.5});close(transform({.2f,.5f,.9f},&invert,&invert,1),{.2f,.5f,.9f});
 bool threw=false;try{decode({});}catch(...){threw=true;}assert(threw);std::cout<<"Native kernel tests passed\n";
}
