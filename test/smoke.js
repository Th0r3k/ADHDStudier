const {JSDOM}=require("jsdom");const fs=require("fs");
const html=fs.readFileSync(require("path").join(__dirname,"..","src","index.html"),"utf8");
const d=new JSDOM(html,{runScripts:"dangerously",pretendToBeVisual:true,url:"http://localhost/"});
const w=d.window,D=w.document;const errs=[];w.addEventListener("error",e=>errs.push(e.message));
const q=s=>D.querySelector(s),qa=s=>[...D.querySelectorAll(s)];
setTimeout(()=>{
 console.log("rand visible:",q("#rand").style.display!=="none");
 console.log("part steppers:",qa("[data-pm]").length,"settings:",qa("[data-sk]").length, "textareas:",qa("textarea").length);
 qa("[data-pm]")[1].click();console.log("first part min after +:",qa(".part .stp b")[0].textContent);
 const tid=q("[data-det]").dataset.det;
 q(`[data-idea="${tid}"]`).click();console.log("name prefilled:",JSON.stringify(q(`[data-apn="${tid}"]`).value));
 q(`[data-dt="${tid}"][data-v="45"]`).click();console.log("draft label:",q(".addp .stp b").textContent);
 q(`[data-apn="${tid}"]`).value="Leer apartado 9";q(`[data-addp="${tid}"]`).click();
 console.log("added:",qa("[data-pn]").some(i=>i.value==="Leer apartado 9"),"open kept:",q(`[data-det="${tid}"]`).open);
 q(`[data-dup="${tid}"]`).click();console.log("topics now:",qa("[data-tn]").map(i=>i.value));
 q('[data-sk="focus"] [data-sd="1"]').click();console.log("focus:",q('[data-sk="focus"] b').textContent);
 const sid=q("[data-addt]").dataset.addt;q(`[data-nt="${sid}"]`).value="Tema nuevo";q(`[data-addt="${sid}"]`).click();
 const nt=qa("[data-tn]").find(i=>i.value==="Tema nuevo");const ntid=nt.dataset.tn;
 const nparts=qa(`[data-det="${ntid}"]`)[0].closest(".topic").querySelectorAll("[data-pn]").length;console.log("parts in new topic:",nparts);if(nparts!==9)errs.push("plantilla");
 console.log("intro auto:",q("#intro").classList.contains("show"));if(!q("#intro").classList.contains("show"))errs.push("intro no se abre");
 const pickTxt=q("#intro .pick b").textContent;q("#iReroll").click();console.log("reroll:",pickTxt,"->",q("#intro .pick b").textContent);
 q("#iGo").click();console.log("lanzó foco:",q("#curTask").textContent,"| cerrado:",!q("#intro").classList.contains("show"));if(q("#intro").classList.contains("show")||q("#curTask").textContent.startsWith("Elige"))errs.push("iGo");
 // borrar todo -> random oculto
 const n0=qa("[data-delsubj]").length;q("[data-delsubj]").click();
 console.log("dialog visible:",q("#dlg").style.display==="flex","still there:",qa("[data-delsubj]").length===n0);if(q("#dlg").style.display!=="flex"||qa("[data-delsubj]").length!==n0)errs.push("confirm1");
 q("#dlgNo").click();if(qa("[data-delsubj]").length!==n0)errs.push("cancel borra");
 while(qa("[data-delsubj]").length){q("[data-delsubj]").click();q("#dlgYes").click()}console.log("rand visible after delete all:",q("#rand").style.display!=="none");
 console.log("errors:",errs);process.exit(errs.length||q("#rand").style.display!=="none"?1:0)},900);
