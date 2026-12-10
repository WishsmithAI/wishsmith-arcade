// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
const cl=(v,a,b)=>(v<a?a:v>b?b:v),LYD=[261.63,293.66,329.63,369.99,392,440,493.88,523.25];
export const FEEL_SPEC_G06={
  genreId:'G06',slug:'hearthside_kitchen_tycoon_3d',era:4,isCalmHarmony:false,coopMode:'costar_spark',
  signatureTwist:'Zero-Buzzer Toss Rhythm & Sous-Chef',stageLen:96,maxSpeed:9.2,
  vector:{accelMs:69.898,decelMs:57.592,coyoteMs:131.716,inputBufferMs:119.094,jumpCutMultiplier:2.473,apexGravityScale:0.654,apexVyThreshold:1.572,hitStopMs:28.652,squashStretchAmp:0.104,cameraLeadSec:0.326,cameraDampHz:8.7,breadcrumbMagnetRadius:3.14,mercyAssistScale:1.334,comboPitchStep:1.159},
  crestStars:{goal:'Serve Hearthside Storybook Dinner',combo:'Chain 5 Cozy Rhythm Dish Combos',relic:'Land 3 Golden Ingredient Toss Arcs'},
  couchDropIn:{seats:'2-4',mode:'costar_spark',joinPrompt:'Press South/A for Co-Star Sous-Chef Helper'},
  simulateTick(s,inp={},ctrl=null,dt=1/60){
    const d=dt>0&&dt<=.05?dt:1/60,M=Math,v=this.vector,spd=inp.persona==='10yo_speedrunner',mash=inp.persona==='4yo_masher';
    s.tick=(s.tick||0)+1;s.time=(s.time||0)+d;s.score||=0;s.twistScore||=0;s.step||=0;s.failBuzzers=0;
    for(const k of['ordersServed','dishCombo','maxDishCombo','goldenArcs','goldenChefStreak','softBounces','sousChefs','garnishesPrepped','dishesPassed'])s[k]||=0;
    s.goldenMult||=1;s.tCd=M.max(0,(s.tCd||0)-d);s.sCd=M.max(0,(s.sCd||0)-d);s.cWin=M.max(0,(s.cWin||0)-d);
    if(!s.cWin){s.dishCombo=0;s.goldenChefStreak=0;s.goldenMult=1;}
    s.rhythmPhase=((s.rhythmPhase||0)+d*2.5)%1;s.tossArcY=M.max(0,(s.tossArcY||0)-d*5.2);
    s.squashY=1+((s.squashY||1)-1)*M.max(0,1-d*11);s.stretchX=1/M.max(.65,s.squashY);
    const pts=p=>{s.twistScore+=p;s.score+=p;},chime=()=>{s.lastChimeHz=ctrl?.triggerComboEvent?.(s.time)?.freqHz??LYD[s.dishCombo%8];},pop=ms=>{s.lastImpactMs=ctrl?.triggerImpact?.(ms)?.frozenMs??ms;};
    const serve=sous=>{while(s.step>=3){s.step-=3;s.ordersServed++;if(sous)s.dishesPassed++;s.dishCombo=M.min(12,s.dishCombo+1);s.cWin=3;pts(M.round((20+s.dishCombo*4)*(spd&&s.goldenChefStreak?2.1:1)));pop(v.hitStopMs);chime();}};
    if((inp.act||inp.toss||inp.jump)&&!s.tCd){
      s.tCd=spd?.18:.24;
      const pf=!!(inp.goldenToss||M.abs(s.rhythmPhase-.5)<=(spd?.26:.2)||(inp.jump&&inp.act));
      s.tossArcY=pf?2.65:1.75;s.squashY=1+v.squashStretchAmp*(pf?1.35:.9);s.stretchX=1/s.squashY;
      if(pf){s.goldenArcs++;s.goldenChefStreak++;s.goldenMult=spd?2.1:1.35;s.dishCombo=M.min(12,s.dishCombo+1);s.cWin=2.6;pts(M.round((12+M.min(s.dishCombo,6)*3)*s.goldenMult));s.step+=spd?1.5:1;pop(v.hitStopMs);chime();}
      else{s.softBounces++;s.goldenMult=1;if(mash||s.cWin)s.dishCombo=M.min(12,s.dishCombo+1);s.cWin=M.max(s.cWin,2*v.mercyAssistScale);pts(spd?10:7);s.step++;pop(M.round(v.hitStopMs*.65));chime();}
      serve(0);
    }
    const h=cl((ctrl?.getSeats?.()||[]).filter(x=>x?.active).length||(inp.sousChef||inp.seat2Active?1:+(inp.coopSeats||(inp.activeSeats||1)-1)||0),0,3);
    s.sousChefs=h;
    if(h&&!s.sCd){s.sCd=.42;s.garnishesPrepped+=h;s.step+=h*.75;s.cWin=M.max(s.cWin,2.4);pts(h*8);if(!(s.garnishesPrepped%2))chime();serve(1);}
    s.maxDishCombo=M.max(s.maxDishCombo,s.dishCombo);if(s.maxDishCombo>=5)s.comboCrest=true;
    if(!s.goalCleared&&(s.ordersServed>=4||(s.z||0)>=this.stageLen)){s.goalCleared=true;ctrl?.recordCheckpointClear?.();}
    if(!s.relicEarned&&(s.goldenArcs>=3||inp.goldenRelic)){s.relicEarned=true;ctrl?.awardHiddenRelic?.();}
    return s;
  }
};
