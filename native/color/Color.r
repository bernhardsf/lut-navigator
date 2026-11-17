#include "AEConfig.h"
#include "AE_EffectVers.h"
#include <AE_General.r>
resource 'PiPL' (16000) {{
 Kind { AEEffect }, Name { "LUT Navigator Color" }, Category { "LUT Navigator" },
#ifdef AE_OS_WIN
 CodeWin64X86 { "EffectMain" },
#else
 CodeMacARM64 { "EffectMain" },
#endif
 AE_PiPL_Version {2,0}, AE_Effect_Spec_Version {PF_PLUG_IN_VERSION,PF_PLUG_IN_SUBVERS},
 AE_Effect_Version {65537}, AE_Effect_Info_Flags {0},
 AE_Effect_Global_OutFlags {0x06000000}, AE_Effect_Global_OutFlags_2 {0},
 AE_Effect_Match_Name {"org.bernhardsf.LUTNavigatorColor"}, AE_Reserved_Info {0},
 AE_Effect_Support_URL {"https://github.com/bernhardsf/lut-navigator"}
}};
