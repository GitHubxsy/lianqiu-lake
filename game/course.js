// Campus coordinates in metres. Heights are absolute so floors, gates and hooks coincide.
const RushMap=(()=>{
 const node=(x,z,y=1.34,name='湖东路口',hint='')=>({x,z,y,name,hint});
 const startPoint=node(-40,0,1.34,'双拱桥西侧');
 const avenue=node(-40,-28,1.34,'湖西步道','按住 W 前进，拖动转向');
 const west=node(-27,-28,2.37,'湖西码头');
 const islands=[-17,-8,1,10,19].map((x,i)=>node(x,-28,3.5+[0,1,1.6,.7,0][i],'能量浮台 '+(i+1),'按 E 抓钩，或连按空格二段跳'));
 const east=node(30,-28,1.34,'湖东栈道');
 const cafe=node(63,0,7.04,'咖啡厅屋顶','靠近后按 E 登上屋顶');
 const tower=node(69,27,26.65,'研发楼屋顶','按 E 攀上楼顶');
 const sky=node(81.8,28,23.7,'屋顶东侧','空中按 Q 冲刺，或按 E');
 const dock=node(99,28,1.34,'轨道旁','按 E 落到轨道旁');
 const train=node(110,28,11,'小火车车顶','按 E 抓住移动车顶');train.car=0;
 const cab=node(110,41,11,'前车厢','沿车顶向前跑，或按 E');cab.car=1;
 const exit=node(102,58,1.34,'湖东路口','靠近后按 E 离开列车');
 const office=node(77,58,1.34,'研发中心 · 打卡机','穿过终点门自动打卡');
 const lane=[startPoint,avenue,west];
 const lake=[west,...islands,east];
 const side=node(53,15,1.34,'研发楼西侧','贴墙跳跃可墙跑，E 攀爬');
 const roofs=[node(40,0),cafe,side,tower,sky,dock];
 const skyline=[side,cafe,tower,sky,dock];
 const ride=[dock,train,cab,exit,office];
 const job=[...lane,...islands,east,node(40,-28),...roofs,...ride.slice(1)];
 const moon=Array.from({length:7},(_,i)=>node(-30+10*i,i&&i<6?-50.88:-58,i&&i<6?Math.sqrt(22.34**2-(-30+10*i)**2)-2.5:1.34,'月亮桥 · '+(i+1),'沿桥拱加速，按 E 跳至下一段'));
 const spectrum=[-29,-20,-10,0,10,20,29].map((x,i)=>node(x,58,1.9+[0,1,2,2,2,1,0][i],'跨湖桥 · '+(i+1),i===3?'向前滑轨':'二段跳或 E 抓钩'));
 const path=(...pairs)=>pairs.map(([x,z,n])=>node(x,z,1.34,n));
 const south=path([-40,480,'南端'],[-40,300,'水镇区'],[-40,178,'湖西路口'],[-40,58,'跨湖桥西']);
 const north=path([40,-178,'湖东路口'],[40,-300,'广场区'],[40,-480,'北端']);
 const leaves=path([40,58,'湖东大道'],[40,178,'环湖路'],[40,300,'园区南段']);
 const bridges=[...moon,node(40,-58),node(40,0),node(40,58),...spectrum.slice().reverse()];
 const tutorials=[startPoint,node(-40,-15,1.34,'起跳点','空格跳跃，靠近矮障碍自动翻越'),avenue,node(-40,-52,1.34,'加速点','按 Shift 奔跑'),moon[0]];
 const modes=[];
 function add(title,detail,route,limit=0,light=1,weather=0){
  modes.push({title,detail,route,limit,light,weather})
 }
 add('上班不迟到','08:57 出发，180 秒内穿湖、登顶、乘车打卡',job,180,0);
 add('自由探索','不限时，全园区自由跑酷',[startPoint]);
 add('极限竞速','双桥环线，挑战个人最佳幽灵',bridges);
 add('摸鱼探索','寻找咖啡、程序员彩蛋与宝箱',[startPoint],0,1,3);
 add('下班冲刺','能量无限，冲向园区南段',[office,...leaves],0,2);
 add('摄影模式','冻结时间，自由取景',[startPoint],0,2);
 add('入职第一天','湖西步道 · 跳跃与翻越',tutorials,0,1,3);
 add('追赶小火车','移动列车 · 车顶换乘',ride);
 add('飞跃练秋湖','湖上浮台 · 二段跳与抓钩',lake);
 add('屋顶狂奔','咖啡厅至研发楼 · 屋顶飞跃',skyline);
 add('月亮桥极限挑战','弧形跑道 · 彩虹滑轨',bridges,75,3);
 add('暴雨突袭','湿滑湖岸 · 闪电竞速',[...tutorials,...moon.slice(1),node(40,-58),node(40,0),startPoint],65,1,1);
 add('日落之前','从南端穿越园区，Shift 加速',[...south,startPoint,...tutorials.slice(1),...moon.slice(1),node(40,-58),...north],185,2);
 add('决战练秋湖','夜间全图接力 · 南北贯通',[...south,...spectrum,node(40,58),node(40,0),startPoint,...job.slice(1),node(40,58),node(40,-58),...moon.slice().reverse(),node(-40,-58),node(-40,-178),node(40,-178),...north.slice(1)],300,3);
 const names=['Bug 修复卡','咖啡能量包','AI 算力芯片','程序员机械键盘','1024 纪念徽章','金色工牌'];
 const jokes=['编译成功！','零 BUG！','性能提升 200%！','代码已上线！','准时下班！','拒绝加班！','传说级程序员！'];
 const secrets=[node(-40,-54,1.34,'拿铁咖啡'),node(63,4,7.04,'隐藏的 1024'),node(10,58,3.9,'神秘宝箱'),node(-30,18,1.34,'美式咖啡'),node(0,0,1.34,'Hello World'),node(69,32,26.65,'屋顶宝箱')];
 return {modes,moon,spectrum,islands,startPoint,cafe,tower,sky,dock,train,cab,exit,job,names,jokes,secrets};
})();
if(typeof module!=='undefined')module.exports=RushMap;
