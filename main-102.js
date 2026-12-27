/* Mesa TV Home: independent ES5 TizenBrew application. */
(function () {
"use strict";
var el = function(id){return document.getElementById(id);};
var KEY = "mesa.home.v1";
var defaults = {theme:"mesa", wallpaper:"", clock24:false, weather:true, hiddenApps:[], hiddenInputs:[], installed:[], tvAddress:""};
var cfg = JSON.parse(JSON.stringify(defaults));
try { var saved=JSON.parse(localStorage.getItem(KEY)||"null"); if(saved && typeof saved==="object") Object.keys(defaults).forEach(function(k){if(saved[k]!==undefined)cfg[k]=saved[k];}); } catch(e){}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(cfg));}catch(e){}}
var presets=[
 {name:"TizenTube",id:"brew:tizentube",short:"YT",color:"#8e352f"},
 {name:"Netflix",id:"3201907018807",aliases:["11101200001"],short:"N",color:"#66282b"},
 {name:"Prime Video",id:"3201910019365",aliases:["3201512006785","org.tizen.ignition"],short:"PV",color:"#23516b"},
 {name:"Disney+",id:"3201901017640",short:"D+",color:"#293e74"},
 {name:"YouTube",id:"111299001912",short:"YT",color:"#733a33"},
 {name:"Hulu",id:"3201601007625",short:"H",color:"#315746"},
 {name:"Spotify",id:"3201606009684",short:"S",color:"#265148"},
 {name:"Plex",id:"3201512006963",short:"P",color:"#655535"},
 {name:"Apple TV",id:"3201807016597",short:"TV",color:"#34414b"}
];
var inputList=[{name:"Live TV",id:"KEY_TV"},{name:"HDMI 1",id:"KEY_HDMI1"},{name:"HDMI 2",id:"KEY_HDMI2"},{name:"HDMI 3",id:"KEY_HDMI3"},{name:"HDMI 4",id:"KEY_HDMI4"}];
var messageTimer, returnFocus, dialogAction, lastWeather, resetting=false;
function notice(s){var n=el("message");n.textContent=s;n.style.display="block";clearTimeout(messageTimer);messageTimer=setTimeout(function(){n.style.display="none";},5500);}
function text(id,v){el(id).textContent=v;}
function getAllApps(){
 var result=presets.map(function(p){var a={name:p.name,id:p.id,short:p.short,color:p.color,actual:p.id,verified:p.id.indexOf("brew:")===0};
  cfg.installed.forEach(function(x){if(x.name.toLowerCase()===p.name.toLowerCase()||x.id===p.id||(p.aliases||[]).indexOf(x.id)>=0){a.actual=x.id;a.verified=true;a.type=x.type;}});
  return a;
 });
 cfg.installed.forEach(function(x){if(!result.some(function(p){return p.actual===x.id||p.name.toLowerCase()===x.name.toLowerCase();})){result.push({name:x.name,id:x.id,actual:x.id,short:x.name.slice(0,2).toUpperCase(),color:"#384656",verified:true,type:x.type});}});
 return result;
}
function node(tag,cls,value){var n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;}
function makeButton(label,cls,action){var b=node("button",cls,label);b.type="button";b.onclick=action;return b;}
function showFocus(b){if(!b)return;b.focus();var parent=b.parentNode;
 if(parent&&parent.className==="tile-row"){if(b.getBoundingClientRect().left<parent.getBoundingClientRect().left)parent.scrollLeft-=parent.getBoundingClientRect().left-b.getBoundingClientRect().left+8;else if(b.getBoundingClientRect().right>parent.getBoundingClientRect().right)parent.scrollLeft+=b.getBoundingClientRect().right-parent.getBoundingClientRect().right+8;}
}
function renderHome(){
 var a=el("apps");a.innerHTML="";
 getAllApps().forEach(function(p){if(cfg.hiddenApps.indexOf(p.id)>=0)return;var b=makeButton("","tile",function(){openApp(p);});b.style.backgroundColor=p.color;b.setAttribute("aria-label",p.name);b.appendChild(node("span","abbr",p.short));b.appendChild(node("span","tile-label",p.name));a.appendChild(b);});
 if(!a.children.length)a.appendChild(node("div","empty","Enable apps in Settings."));
 var i=el("inputs");i.innerHTML="";
 inputList.forEach(function(p){if(cfg.hiddenInputs.indexOf(p.id)>=0)return;var b=makeButton("","tile input-tile",function(){switchInput(p);});b.appendChild(node("span","tile-label",p.name));b.appendChild(node("span","minor",p.id==="KEY_TV"?"Tuner":"Switch input"));i.appendChild(b);});
 if(!i.children.length)i.appendChild(node("div","empty","Enable inputs in Settings."));
 el("weather").hidden=!cfg.weather;
}
function theme(){document.body.className="theme-"+cfg.theme;document.body.style.backgroundImage="";
 if(cfg.wallpaper && /^https:\/\//i.test(cfg.wallpaper)){document.body.className+=" custom-wall";document.body.style.backgroundImage="url("+JSON.stringify(cfg.wallpaper)+")";}}
function time(){var d=new Date(),h=d.getHours(),m=d.getMinutes();var days=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"],months=["January","February","March","April","May","June","July","August","September","October","November","December"];
 text("date",days[d.getDay()]+", "+months[d.getMonth()]+" "+d.getDate()+", "+d.getFullYear());text("clock",(cfg.clock24?("0"+h).slice(-2):(h%12||12))+":"+("0"+m).slice(-2));text("period",cfg.clock24?"":(h<12?"AM":"PM"));}
function condition(code){if(code===0)return "Clear";if(code<=2)return "Partly cloudy";if(code===3)return "Cloudy";if(code<=48)return "Fog";if(code<=57)return "Drizzle";if(code<=67)return "Rain";if(code<=77)return "Snow";if(code<=82)return "Rain showers";if(code<=86)return "Snow showers";if(code>=95)return "Thunderstorms";return "Conditions unavailable";}
function weather(){
 if(!cfg.weather)return;
 var x=new XMLHttpRequest();
 x.open("GET","https://api.open-meteo.com/v1/forecast?latitude=32.32&longitude=-106.76&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&temperature_unit=fahrenheit&timezone=America%2FDenver&forecast_days=1",true);x.timeout=12000;
 function fail(){text("updated",lastWeather?"Offline • last data retained":"Weather unavailable • check internet");if(!lastWeather)text("conditions","Try Refresh weather");}
 x.onload=function(){try{if(x.status<200||x.status>=300)throw Error();var w=JSON.parse(x.responseText),c=w.current;if(!c||typeof c.temperature_2m!=="number")throw Error();
 lastWeather=new Date();text("temperature",Math.round(c.temperature_2m)+"°F");text("conditions",condition(c.weather_code));
 if(w.daily&&w.daily.temperature_2m_max&&w.daily.temperature_2m_min)text("range","High "+Math.round(w.daily.temperature_2m_max[0])+"°  /  Low "+Math.round(w.daily.temperature_2m_min[0])+"°");text("updated","Updated "+lastWeather.toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"}));
 }catch(e){fail();}};
 x.onerror=x.ontimeout=fail;try{x.send();}catch(e){fail();}
}
/* Samsung TV remote protocol: use local private IPv4 address or loopback.
   All control requests go to a user-owned TV on its local network. */
function tvAvailable(){return typeof window.tizen!=="undefined"||(/Tizen|SMART-TV/i.test(navigator.userAgent)&&location.hostname==="127.0.0.1");}
function privateHost(v){
 if(typeof v!=="string"||!/^\d{1,3}(\.\d{1,3}){3}$/.test(v))return "";
 var parts=v.split(".").map(Number);
 if(parts.some(function(x){return x<0||x>255;}))return "";
 if(!(parts[0]===10||parts[0]===192&&parts[1]===168||parts[0]===172&&parts[1]>=16&&parts[1]<=31))return "";
 return parts.join(".");
}
var detectedAddress="", addrCallbacks=[];
function showNetwork(){var host=privateHost(cfg.tvAddress)||detectedAddress;text("network-status",host?"TV network address: "+host+" (loopback fallback enabled)":"TV network address not detected. Enter the address from your TV Network Status.");}
function learnAddress(callback){
 if(callback)addrCallbacks.push(callback);
 var completed=false,timer;
 function finish(host){if(completed)return;completed=true;clearTimeout(timer);if(privateHost(host))detectedAddress=privateHost(host);showNetwork();var waiting=addrCallbacks.splice(0);waiting.forEach(function(f){f();});}
 if(privateHost(cfg.tvAddress)||detectedAddress){finish();return;}
 try{if(window.webapis&&webapis.network){var h=privateHost(webapis.network.getIp());if(h){finish(h);return;}}}catch(e){}
 timer=setTimeout(function(){finish();},2000);
 function ethernet(){try{if(window.tizen&&tizen.systeminfo){tizen.systeminfo.getPropertyValue("ETHERNET_NETWORK",function(d){finish(d.ipAddress);},function(){finish();});return;}}catch(e){}finish();}
 try{if(window.tizen&&tizen.systeminfo){tizen.systeminfo.getPropertyValue("WIFI_NETWORK",function(d){if(privateHost(d.ipAddress))finish(d.ipAddress);else ethernet();},ethernet);return;}}catch(e){}
 finish();
}
var remoteTokens={};try{remoteTokens=JSON.parse(localStorage.getItem("mesa.remote.tokens")||"{}");}catch(e){}
function television(payload,expected,onSuccess,onFailure){
 if(!tvAvailable()){onFailure("TV preview: action available only on the television.");return;}
 learnAddress(function(){connectRemote(payload,expected,onSuccess,onFailure);});
}
function connectRemote(payload,expected,onSuccess,onFailure){
 var finished=false,socket=null,attempt=0,timer,attempts=[],errors=[];
 var encoded=encodeURIComponent(btoa("Mesa TV Home"));
 var address=privateHost(cfg.tvAddress)||detectedAddress;
 var hosts=address?[address,"127.0.0.1"]:["127.0.0.1"];
 hosts.forEach(function(host){[8001,8002].forEach(function(port){attempts.push({host:host,port:port});});});
 function finish(ok,result){if(finished)return;finished=true;clearTimeout(timer);var old=socket;socket=null;try{if(old)old.close();}catch(e){}if(ok)onSuccess(result);else onFailure(result);}
 function next(){
  if(finished)return;
  if(attempt>=attempts.length){finish(false,"Connection failed: "+errors.join("; ")+". Check TV connection settings.");return;}
  var target=attempts[attempt++],host=target.host,port=target.port,tag=host+":"+port,
   url=(port===8002?"wss://":"ws://")+tag+"/api/v2/channels/samsung.remote.control?name="+encoded;
  if(port===8002&&remoteTokens[host])url+="&token="+encodeURIComponent(remoteTokens[host]);
  var s,authorized=false,opened=false,advanced=false;
  function retry(reason){if(finished||advanced)return;advanced=true;errors.push(tag+" "+reason);clearTimeout(timer);if(socket===s)socket=null;try{if(s)s.close();}catch(e){}next();}
  notice("Connecting to "+tag+"…");
  try{s=new WebSocket(url);socket=s;}catch(e){retry("blocked");return;}
  timer=setTimeout(function(){retry(opened?"no authorization":"timeout");},8000);
  s.onopen=function(){if(socket!==s||finished)return;opened=true;clearTimeout(timer);timer=setTimeout(function(){retry("no authorization");},20000);notice("Connected to "+tag+" — approve on TV if prompted.");};
  s.onmessage=function(e){
   if(socket!==s||finished)return;var m;try{m=JSON.parse(e.data);}catch(err){return;}
   if(m.event==="ms.channel.unauthorized"){retry("denied");return;}
   if(m.event==="ms.channel.connect"&&!authorized){
    authorized=true;clearTimeout(timer);
    if(m.data&&m.data.token){remoteTokens[host]=m.data.token;try{localStorage.setItem("mesa.remote.tokens",JSON.stringify(remoteTokens));}catch(err){}}
    if(!payload){finish(true,tag);return;}
    try{s.send(JSON.stringify(payload));}catch(err){finish(false,"Could not send TV command.");return;}
    timer=setTimeout(function(){if(expected)finish(false,"TV connected, but no reply to "+expected+".");else finish(true,tag);},expected?10000:500);
   }else if(authorized&&expected&&m.event===expected)finish(true,m.data);
  };
  function lost(){if(finished||socket!==s)return;if(authorized)finish(false,"TV connection closed after authorization.");else retry(opened?"closed":"unreachable");}
  s.onerror=lost;s.onclose=lost;
 }
 next();
}
function emit(event,data){return {method:"ms.channel.emit",params:{event:event,to:"host",data:data}};}
function scanApps(){
 notice("Scanning your installed apps…");
 function accept(list){var found=[];list.forEach(function(a){var id=a.appId||a.id;if(typeof id==="string"&&typeof a.name==="string"&&id&&a.name&&!found.some(function(x){return x.id===id;}))found.push({name:a.name,id:id,type:a.app_type||a.type||2});});if(!found.length){notice("No app list returned. You can add an app ID manually.");return;}cfg.installed=found;persist();renderHome();renderSettings();if(!el("preferences").hidden)showFocus(el("scan"));notice(found.length+" installed apps found.");}
 function fallback(){television(emit("ed.installedApp.get",""),"ed.installedApp.get",function(d){var list=d&&(d.data||d);if(Array.isArray(list))accept(list);else notice("App list not supported by this TV.");},notice);}
 try{if(window.tizen&&tizen.application&&tizen.application.getAppsInfo){tizen.application.getAppsInfo(function(list){if(list&&list.length)accept(Array.prototype.slice.call(list));else fallback();},fallback);return;}}catch(e){}
 fallback();
}
function openApp(p){
 if(p.id==="brew:tizentube"){brewTube();return;}
 function remoteLaunch(){television(emit("ed.apps.launch",{appId:p.actual,action_type:Number(p.type)===4?"NATIVE_LAUNCH":"DEEP_LINK"}),null,function(){notice("Launch requested: "+p.name+". If nothing opens, scan or check the app is installed.");},notice);}
 notice("Opening "+p.name+"…");
 try{if(window.tizen&&tizen.application&&tizen.application.launch){tizen.application.launch(p.actual,function(){},remoteLaunch);return;}}catch(e){}
 remoteLaunch();
}
function brewTube(){
 if(!tvAvailable()){notice("TV preview: launches TizenTube on your television.");return;}
 var s, timer, done=false, retry;
 function stop(message){if(done)return;done=true;clearTimeout(timer);clearTimeout(retry);try{if(s)s.close();}catch(e){}if(message)notice(message);}
 try{s=new WebSocket("ws://127.0.0.1:8081");}catch(e){notice("Open TizenTube from TizenBrew instead.");return;}
 timer=setTimeout(function(){stop("TizenBrew did not answer. Open TizenTube from its home menu.");},9000);
 function ask(){if(!done)s.send(JSON.stringify({type:4,payload:false}));}
 s.onopen=ask;s.onerror=function(){stop("Cannot reach TizenBrew. Open TizenTube from its home menu.");};
 s.onmessage=function(e){var m;try{m=JSON.parse(e.data);}catch(err){return;}if(m.type!==4)return;if(!m.payload){retry=setTimeout(ask,400);return;}if(!Array.isArray(m.payload)){stop("Module list unavailable.");return;}
 var mod=m.payload.filter(function(a){return /tizentube/i.test((a.fullName||"")+" "+(a.appName||""));})[0];
 if(!mod){stop("TizenTube is not installed. Add it through TizenBrew first.");return;}
 try{(mod.keys||[]).forEach(function(k){try{tizen.tvinputdevice.registerKey(k);}catch(e){}});s.send(JSON.stringify({type:5,payload:mod}));clearTimeout(timer);setTimeout(function(){stop();if(!mod.evaluateScriptOnDocumentStart&&typeof mod.appPath==="string")location.href=mod.appPath;},300);}catch(e){stop("Could not launch TizenTube. Use the TizenBrew home menu.");}};
}
function switchInput(p){notice("Switching to "+p.name+"…");television({method:"ms.remote.control",params:{Cmd:"Click",DataOfCmd:p.id,Option:"false",TypeOfRemote:"SendRemoteKey"}},null,function(){notice("Input command sent. If unchanged, use Source on your Samsung remote.");},notice);}
function toggleHidden(list,id){var at=list.indexOf(id);if(at<0)list.push(id);else list.splice(at,1);persist();}
function renderSettings(){
 showNetwork();text("clockMode","Clock: "+(cfg.clock24?"24-hour":"12-hour"));text("weatherMode","Weather: "+(cfg.weather?"On":"Off"));text("wallpaper",cfg.wallpaper?"Edit custom wallpaper URL":"Custom wallpaper URL");
 function choices(container,list,make){var n=el(container);n.innerHTML="";list.forEach(function(item){n.appendChild(make(item));});}
 choices("themes",[{id:"mesa",name:"Desert evening"},{id:"night",name:"Midnight blue"},{id:"sand",name:"Copper canyon"}],function(p){return makeButton(p.name+(cfg.theme===p.id&&!cfg.wallpaper?" ✓":""),"setting "+(cfg.theme===p.id&&!cfg.wallpaper?"on":"off"),function(){cfg.theme=p.id;cfg.wallpaper="";persist();theme();renderSettings();showFocus(el("themes").children[[ "mesa","night","sand"].indexOf(p.id)]);});});
 choices("app-options",getAllApps(),function(p){var enabled=cfg.hiddenApps.indexOf(p.id)<0;var b=makeButton(p.name+(enabled?" • On":" • Off"),"setting "+(enabled?"on":"off"),function(){toggleHidden(cfg.hiddenApps,p.id);renderHome();var i=Array.prototype.indexOf.call(el("app-options").children,b);renderSettings();showFocus(el("app-options").children[i]);});return b;});
 choices("input-options",inputList,function(p){var enabled=cfg.hiddenInputs.indexOf(p.id)<0;var b=makeButton(p.name+(enabled?" • On":" • Off"),"setting "+(enabled?"on":"off"),function(){toggleHidden(cfg.hiddenInputs,p.id);renderHome();var i=Array.prototype.indexOf.call(el("input-options").children,b);renderSettings();showFocus(el("input-options").children[i]);});return b;});
}
function preferences(open){el("home").hidden=open;el("preferences").hidden=!open;resetting=false;if(open){renderSettings();showFocus(el("done"));}else{renderHome();showFocus(el("settings"));}}
var keypadActive=false;
function renderIP(){text("ipDisplay",el("first").value||"Automatic");}
function digit(ch){var field=el("first");if(ch==="back")field.value=field.value.slice(0,-1);else if(ch==="clear")field.value="";else if(field.value.length<15)field.value+=ch;renderIP();}
function dialog(title,hint,one,two,action,usePad,initial){
 returnFocus=document.activeElement;keypadActive=!!usePad;el("dialog").hidden=false;text("dialogTitle",title);text("dialogHint",hint);text("firstLabel",one);el("first").value=initial||"";el("second").value="";
 el("first").hidden=keypadActive;el("ipPad").hidden=!keypadActive;el("second").hidden=!two;el("secondLabel").hidden=!two;if(two)text("secondLabel",two);dialogAction=action;
 if(keypadActive){renderIP();showFocus(el("digit1"));}else showFocus(el("first"));
}
function closeDialog(){el("dialog").hidden=true;keypadActive=false;showFocus(returnFocus);}
for(var key=0;key<=9;key++){(function(n){el("digit"+n).onclick=function(){digit(String(n));};})(key);}
el("digitDot").onclick=function(){digit(".");};el("digitBack").onclick=function(){digit("back");};el("digitClear").onclick=function(){digit("clear");};
function leave(){try{if(history.length>1){history.back();return;}if(window.tizen&&tizen.application)tizen.application.getCurrentApplication().exit();else notice("Close this preview tab to exit.");}catch(e){notice("Use the Samsung Home button to exit.");}}
el("refresh").onclick=function(){weather();notice(cfg.weather?"Refreshing weather…":"Enable weather in Settings.");};
el("settings").onclick=function(){preferences(true);};el("done").onclick=function(){preferences(false);};el("exit").onclick=leave;
el("clockMode").onclick=function(){cfg.clock24=!cfg.clock24;persist();time();renderSettings();};
el("weatherMode").onclick=function(){cfg.weather=!cfg.weather;persist();renderHome();renderSettings();if(cfg.weather)weather();};
el("wallpaper").onclick=function(){dialog("Custom wallpaper","Paste an HTTPS image URL. Leave blank to restore the selected theme.","Image URL",null,function(v){if(v&&!/^https:\/\//i.test(v)){notice("Enter an HTTPS image URL.");return false;}cfg.wallpaper=v;persist();theme();renderSettings();return true;});el("first").value=cfg.wallpaper;};
el("tvAddress").onclick=function(){dialog("TV network address","Use arrows and OK to select digits and dots. Clear selects automatic detection. Choose Save when finished.","TV IP address",null,function(v){if(v&&!privateHost(v)){notice("Use a private IPv4 address from your own home network.");return false;}cfg.tvAddress=privateHost(v);detectedAddress="";persist();learnAddress();showNetwork();return true;},true,cfg.tvAddress||detectedAddress);};
el("testRemote").onclick=function(){television(null,null,function(target){notice("TV remote authorized: "+target);},notice);};
el("scan").onclick=scanApps;el("manual").onclick=function(){dialog("Add a TV app","Enter the display name and Samsung application ID. The app must already be installed.","App name","Application ID",function(a,id){if(!a||!id){notice("Enter both values.");return false;}cfg.installed=cfg.installed.filter(function(x){return x.id!==id;});cfg.installed.push({name:a,id:id,type:2});persist();renderHome();renderSettings();return true;});};
el("reset").onclick=function(){if(!resetting){resetting=true;notice("Press Restore defaults again to confirm.");setTimeout(function(){resetting=false;},6000);return;}cfg=JSON.parse(JSON.stringify(defaults));persist();theme();renderHome();renderSettings();weather();notice("Dashboard preferences restored.");resetting=false;};
el("cancelDialog").onclick=closeDialog;el("saveDialog").onclick=function(){if(dialogAction(el("first").value.trim(),el("second").value.trim())!==false)closeDialog();};
function candidates(){var scope=el("dialog").hidden?document:el("dialog");return Array.prototype.slice.call(scope.querySelectorAll("button,input")).filter(function(b){return !b.disabled&&b.getClientRects().length>0;});}
function move(dx,dy){
 var cur=document.activeElement,list=candidates();if(list.indexOf(cur)<0){showFocus(list[0]);return;}
 var r=cur.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,best=null,score=Infinity;
 list.forEach(function(b){if(b===cur)return;var s=b.getBoundingClientRect(),x=s.left+s.width/2-cx,y=s.top+s.height/2-cy;var p=dx?x*dx:y*dy,q=dx?Math.abs(y):Math.abs(x);if(p<=5)return;var value=p+q*4;if(value<score){best=b;score=value;}});
 if(best)showFocus(best);
}
function moveKeypad(k){
 var rows=[["digit1","digit2","digit3","digitBack"],["digit4","digit5","digit6","digitClear"],["digit7","digit8","digit9","digitDot"],["digit0"],["saveDialog","cancelDialog"]];
 var id=document.activeElement.id, row=0,col=0;
 rows.some(function(r,i){var pos=r.indexOf(id);if(pos<0)return false;row=i;col=pos;return true;});
 if(k===37)col=Math.max(0,col-1);else if(k===39)col=Math.min(rows[row].length-1,col+1);else if(k===38)row=Math.max(0,row-1);else if(k===40)row=Math.min(rows.length-1,row+1);
 showFocus(el(rows[row][Math.min(col,rows[row].length-1)]));
}
document.addEventListener("keydown",function(e){var k=e.keyCode;
 if(k===10009||k===27||k===8&&document.activeElement.tagName!=="INPUT"){e.preventDefault();if(!el("dialog").hidden)closeDialog();else if(!el("preferences").hidden)preferences(false);else leave();return;}
 if(k===403){e.preventDefault();weather();return;}if(k===405){e.preventDefault();preferences(el("preferences").hidden);return;}
 if(keypadActive){
 if(k>=48&&k<=57){e.preventDefault();digit(String(k-48));return;}
 if(k>=96&&k<=105){e.preventDefault();digit(String(k-96));return;}
 if(k===190||k===110){e.preventDefault();digit(".");return;}
}
 if(document.activeElement.tagName==="INPUT"){
  if(k===13||k===40){e.preventDefault();showFocus(document.activeElement===el("first")&&!el("second").hidden?el("second"):el("saveDialog"));}
  else if(k===38&&document.activeElement===el("second")){e.preventDefault();showFocus(el("first"));}
  return;
 }
 if(k>=37&&k<=40){e.preventDefault();if(keypadActive){moveKeypad(k);}else move(k===37?-1:k===39?1:0,k===38?-1:k===40?1:0);}
 if(k===13&&document.activeElement.tagName==="BUTTON"){e.preventDefault();document.activeElement.click();}
});
try{["ColorF0Red","ColorF2Yellow"].forEach(function(k){try{tizen.tvinputdevice.registerKey(k);}catch(e){}});}catch(e){}
theme();renderHome();renderSettings();learnAddress();time();weather();setInterval(time,1000);setInterval(weather,900000);showFocus(el("apps").querySelector("button")||el("settings"));
})();
