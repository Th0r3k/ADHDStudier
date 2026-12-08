const {JSDOM}=require("jsdom");const fs=require("fs");
const html=fs.readFileSync(require("path").join(__dirname,"..","src","index.html"),"utf8").replace("const TIMERS=false;","const TIMERS=true;").replace("let COLLAPSE=true","let COLLAPSE=false");
const d=new JSDOM(html,{runScripts:"dangerously",pretendToBeVisual:true,url:"http://localhost/"});
const w=d.window,D=w.document;const errs=[];w.addEventListener("error",e=>errs.push(e.message));
const q=s=>D.querySelector(s),qa=s=>[...D.querySelectorAll(s)];
setTimeout(async()=>{
 console.log("botones de Foco:",qa("#panels .rowcard").map(b=>b.textContent.trim().slice(0,12)));if(qa("#panels .rowcard").length!==4)errs.push("cuatro botones");
 console.log("part steppers:",qa("[data-pm]").length,"settings:",qa("[data-sk]").length, "textareas:",qa("textarea").length);
 qa("[data-pm]")[1].click();console.log("first part min after +:",qa(".part .stp b")[0].textContent);
 const tid=q("[data-det]").dataset.det;
 q(`[data-idea="${tid}"]`).click();console.log("name prefilled:",JSON.stringify(q(`[data-apn="${tid}"]`).value));
 q(`[data-dt="${tid}"][data-v="45"]`).click();console.log("draft label:",q(".addp .stp b").textContent);
 q(`[data-apn="${tid}"]`).value="Leer apartado 9";q(`[data-addp="${tid}"]`).click();
 console.log("added:",qa("[data-pn]").some(i=>i.value==="Leer apartado 9"),"open kept:",q(`[data-det="${tid}"]`).open);
 {q("#newSubj").value="Carpeta B";q("#addSubj").click();const sel=q(`[data-mv="${tid}"]`);if(!sel)errs.push("mover: sin selector");else{sel.value=[...sel.options].find(o=>o.text==="Carpeta B").value;sel.dispatchEvent(new w.Event("change"));if(w.eval(`S.subjects.find(x=>x.n==="Carpeta B").topics.some(t=>t.id==="${tid}")`)!==true)errs.push("mover: no se movió");const back=q(`[data-mv="${tid}"]`);back.value=[...back.options].find(o=>o.text==="Historia").value;back.dispatchEvent(new w.Event("change"));if(w.eval(`S.subjects.find(x=>x.n==="Carpeta B").topics.length`)!==0)errs.push("mover: no volvió")}}
 q(`[data-dup="${tid}"]`).click();console.log("topics now:",qa("[data-tn]").map(i=>i.value));
 q('[data-sk="focus"] [data-sd="1"]').click();console.log("focus:",q('[data-sk="focus"] b').textContent);
 const sid=q("[data-addt]").dataset.addt;q(`[data-nt="${sid}"]`).value="Tema nuevo";q(`[data-addt="${sid}"]`).click();
 const nt=qa("[data-tn]").find(i=>i.value==="Tema nuevo");const ntid=nt.dataset.tn;
 const nparts=qa(`[data-det="${ntid}"]`)[0].closest(".topic").querySelectorAll("[data-pn]").length;console.log("parts in new topic:",nparts);if(nparts!==7)errs.push("plantilla");
 console.log("intro auto:",q("#intro").classList.contains("show"));if(!q("#intro").classList.contains("show"))errs.push("intro no se abre");
 const pickTxt=q("#intro .pick b").textContent;q("#iReroll").click();console.log("reroll:",pickTxt,"->",q("#intro .pick b").textContent);
 q("#iGo").click();console.log("lanzó foco:",q("#curTask").textContent,"| cerrado:",!q("#intro").classList.contains("show"));if(q("#intro").classList.contains("show")||q("#curTask").textContent.startsWith("Elige"))errs.push("iGo");
 // --- descansos, +tiempo, confirmación, descanso largo ---
 const W=ms=>new Promise(r=>setTimeout(r,ms)),E=s=>w.eval(s);
 if(E("A&&A.phase")!=="focus")errs.push("no hay foco activo");
 const l0=E("leftNow()");q('[data-add="5"]').click();const l1=E("leftNow()");console.log("sumar tiempo:",l0,"->",l1);if(l1-l0<295)errs.push("sumar tiempo");
 E("A.endAt=Date.now()-1000");await W(700);
 console.log("tras foco:",E("A&&(A.phase+'/'+A.kind)"),"alarma:",q("#alarm").classList.contains("show"));if(E("A&&A.phase")!=="break")errs.push("no hay descanso");
 q("#almB button").click();
 console.log("consejos de descanso:",qa("[data-bt]").length);if(!qa("[data-bt]").length)errs.push("sin consejos");
 const xp0=E("S.xp");q('[data-bt="0"]').click();if(E("S.xp")!==xp0+2)errs.push("xp consejo");
 E("A.endAt=Date.now()-1000");await W(700);
 console.log("fin descanso -> A:",E("A"),"|",q("#almT").textContent);if(E("A")!==null||!q("#alarm").classList.contains("show"))errs.push("sin confirmación");
 [...qa("#almB button")].find(b=>b.textContent.includes("listo")).click();
 console.log("tras confirmar:",E("A&&A.phase"));if(E("A&&A.phase")!=="focus")errs.push("no reanuda");
 E("S.sinceLong=95");E("find(A.pid).t.parts.forEach(p=>{if(p.id!==A.pid)p.d=true})");
 q("#done").click();console.log("tras terminar tema:",E("A.phase+'/'+A.kind"));if(E("A.kind")!=="long")errs.push("descanso largo");
 console.log("hoy:",E("JSON.stringify(today())"));
 // 5 minutos: aviso en sesión larga
 E("begin('focus',25,'x','y',null)");E("A.endAt=Date.now()+290000");await W(700);console.log("aviso 5 min disparado:",E("!!A.fired.w5"));if(!E("!!A.fired.w5"))errs.push("aviso 5 min");
 E("A=null;ui()");E("summary()");console.log("resumen:",q("#introBox h1").textContent);if(!q("#introBox h1").textContent.includes("Resumen"))errs.push("resumen");
 q("#sClose").click();
 // --- girasol y tema oscuro ---
 const g0=E("S.sun.g");E("A=null;ui()");const p0=E("allParts().find(x=>!x.p.d).p.id");E("finishPart('"+p0+"')");await W(2600);
 console.log("girasol crece:",g0,"->",E("S.sun.g"),"|",E("S.sun.log[0].txt"));if(E("S.sun.g")<=g0)errs.push("girasol no crece");
 E("S.sun.last=dayKey(new Date(Date.now()-3*864e5))");E("S.sun.mood=0");E("checkSun()");await W(1700);
 console.log("marchito:",E("sunWilt()"),"|",E("S.sun.log[0].txt"));if(E("sunWilt()")<2)errs.push("no se marchita");
 const lg=E("S.sun.g");const p1=E("allParts().find(x=>!x.p.d).p.id");E("finishPart('"+p1+"')");await W(2600);
 console.log("reanimado:",E("sunWilt()"),"crecido:",E("S.sun.g")>lg,"|",E("S.sun.log[0].txt"));if(E("sunWilt()")!==0||E("S.sun.g")<=lg)errs.push("no se reanima");
 q('[data-v="sun"]').click();console.log("tab girasol svg:",!!q("#sunBig svg"),q("#sunTitle").textContent);if(!q("#sunBig svg"))errs.push("sin svg");
 for(let st=0;st<10;st++)for(let w=0;w<4;w++){const sv=E(`sunSVG(${st},${w})`);if(!sv.startsWith("<svg")||sv.includes("NaN"))errs.push("svg "+st+"/"+w)}
 q('[data-th="dark"]').click();if(D.documentElement.dataset.theme!=="dark")errs.push("tema oscuro");
 q('[data-th="light"]').click();if(D.documentElement.dataset.theme!=="light")errs.push("tema claro");
 q('[data-th="auto"]').click();console.log("tema auto:",D.documentElement.dataset.theme,E("S.set.theme"));
 const cssTxt=D.querySelector("style").textContent;const cyc=[...cssTxt.matchAll(/(--[a-z0-9]+):var\(\1\)/g)];console.log("variables CSS circulares:",cyc.length);if(cyc.length)errs.push("variables circulares");
 q('[data-pal="lavanda"]').click();console.log("paleta:",D.documentElement.dataset.pal,E("S.set.pal"));if(D.documentElement.dataset.pal!=="lavanda"||E("S.set.pal")!=="lavanda")errs.push("paleta");
 q('[data-pal="azul"]').click();
 q('[data-v="foco"]').click();
 // borrar todo -> random oculto
 const n0=qa("[data-delsubj]").length;q("[data-delsubj]").click();
 console.log("dialog visible:",q("#dlg").style.display==="flex","still there:",qa("[data-delsubj]").length===n0);if(q("#dlg").style.display!=="flex"||qa("[data-delsubj]").length!==n0)errs.push("confirm1");
 q("#dlgNo").click();if(qa("[data-delsubj]").length!==n0)errs.push("cancel borra");
 while(qa("[data-delsubj]").length){q("[data-delsubj]").click();q("#dlgYes").click()};
 console.log("errors:",errs);process.exit(errs.length?1:0)},900);
