// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
export const FEEL_SPEC_G07={
  genreId:'G07',slug:'bramble_warp_hub_ps1',era:2,isCalmHarmony:false,coopMode:'costar_spark',
  signatureTwist:'Apex Hang & Crate Chain',stageLen:96,maxSpeed:9.2,
  vector:{accelMs:157.561,decelMs:57.876,coyoteMs:122.833,inputBufferMs:139.951,jumpCutMultiplier:3.138,apexGravityScale:0.57,apexVyThreshold:1.237,hitStopMs:25.237,squashStretchAmp:0.191,cameraLeadSec:0.254,cameraDampHz:10.294,breadcrumbMagnetRadius:3.342,mercyAssistScale:1.314,comboPitchStep:1.906},
  crestStars:{goal:'Clear Warp Corridor & Boss',combo:'Chain 5 Crate Smash Combos',relic:'Claim Hidden Golden Relic'},
  couchDropIn:{seats:'2-4',mode:'costar_spark',joinPrompt:'Press South/A for Co-Star Acorn-Collector Buddy'},
  simulateTick(st,inp={},ctrl=null,dt=1/60){
    const s=dt>0&&dt<=.05?dt:1/60,M=Math,v=this.vector,spd=inp.persona==='10yo_speedrunner',mash=inp.persona==='4yo_masher';
    st.score||=0;st.twistScore||=0;
    const g=st.g07||(st.g07={
      t:0,cd:0,cw:0,crateChain:0,crates:0,bouncy:0,fuseSec:0,fuseBlasts:0,checkpoints:0,bCyc:0,
      boulderDist:4,boulderLead:v.cameraLeadSec,boulderPhase:'patrol',mercySaves:0,
      acorns:0,buddyScoops:0,bCd:0,buddies:0,comboCrest:false,relic:false,cleared:false
    });
    const add=p=>{st.twistScore+=p;st.score+=p;},hit=ms=>{ctrl?.triggerImpact?.(ms);ctrl?.triggerComboEvent?.(g.t);};
    g.t+=s;g.cd=M.max(0,g.cd-s);g.bCd=M.max(0,g.bCd-s);g.cw=M.max(0,g.cw-s);
    if(!g.cw)g.crateChain=0;
    if(g.fuseSec>0&&!(g.fuseSec=M.max(0,g.fuseSec-s))){
      g.fuseBlasts++;g.crates+=2;g.crateChain=M.min(8,g.crateChain+2);g.cw=1.65;hit(v.hitStopMs);add(spd?32:16);
    }
    if(inp.act&&!g.cd){
      const k=inp.crateType||['bouncy','fuse','fuse','checkpoint'][g.crates%4];
      g.cd=spd?.16:.22;g.crateChain=g.cw?M.min(8,g.crateChain+1):1;g.cw=k==='bouncy'?1.8:1.45;g.crates++;
      if(k==='bouncy'){g.bouncy++;hit(32);}
      else if(k==='fuse'){
        if(!g.fuseSec){g.fuseSec=3;hit(28);}
        else{g.fuseSec=0;g.fuseBlasts++;g.crates++;hit(v.hitStopMs);}
      }else{g.checkpoints++;hit(36);ctrl?.recordCheckpointClear?.();}
      add(M.round((8+M.min(g.crateChain,5)*4)*(spd?2.2:1)));
    }
    if(g.crateChain>=5)g.comboCrest=true;
    if(!g.relic&&(g.crates>=10||inp.goldenRelic)){g.relic=true;ctrl?.awardHiddenRelic?.();}
    g.bCyc=(g.bCyc+s)%4.5;
    if(g.bCyc>=2.2&&g.bCyc<4){
      g.boulderPhase='surge';g.boulderLead=+(v.cameraLeadSec+.14).toFixed(2);
      const ev=!!(inp.jump||inp.act||M.abs(inp.mx||inp.moveX||0)>.32||(st.y||0)>.2);
      g.boulderDist=M.max(0,+(g.boulderDist-s*(ev?.55:2.2)).toFixed(3));
      if(g.boulderDist<=.35){
        if(mash){g.mercySaves++;g.boulderDist=+(2.4*v.mercyAssistScale).toFixed(2);st.score+=3;}
        else if(ev){g.boulderDist=3.2;add(spd?14:7);}
        else{g.boulderDist=2.4;g.crateChain=0;ctrl?.recordFailure?.();}
      }
    }else{g.boulderPhase='patrol';g.boulderLead=v.cameraLeadSec;g.boulderDist=M.min(4,+(g.boulderDist+s*1.1).toFixed(3));}
    if(!g.cleared&&((st.z||0)>=this.stageLen||g.checkpoints>=3)){g.cleared=true;ctrl?.recordCheckpointClear?.();}
    const sc=(ctrl?.getSeats?.()||[]).filter(x=>x?.active).length;
    g.buddies=M.min(3,sc||(inp.seat2Act||inp.coopAssist||(inp.activeSeats||1)>1?M.max(1,(inp.activeSeats||2)-1):0));
    if(g.buddies&&!g.bCd){
      g.bCd=.42;g.buddyScoops+=g.buddies;g.acorns+=g.buddies*2;g.crates++;
      add(g.buddies*7);if(g.buddyScoops%3===0||g.crateChain)ctrl?.triggerComboEvent?.(g.t);
    }
    return g;
  }
};
