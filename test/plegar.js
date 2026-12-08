const {JSDOM}=require("jsdom");const fs=require("fs"),path=require("path");
const html=fs.readFileSync(path.join(__dirname,"..","src","index.html"),"utf8");
const d=new JSDOM(html,{runScripts:"dangerously",pretendToBeVisual:true,url:"http://localhost/"});
const w=d.window,D=w.document,errs=[];w.addEventListener("error",e=>errs.push(e.message));
setTimeout(()=>{
  w.eval(`S.subjects=[{id:"a",n:"Historia",topics:[{id:"t1",n:"Tema 1",parts:tplParts()}]},{id:"b",n:"Mates",topics:[]}];temas()`);
  const q=s=>D.querySelector(s);
  if(!q('.topic.mini[data-tbox="t1"]'))errs.push("tema no plegado por defecto");
  if(q('[data-tn="t1"]'))errs.push("tema plegado enseña campos");
  if(!q('.topic.mini [data-mv="t1"]'))errs.push("plegado sin mover");
  const sel=q('[data-mv="t1"]');sel.value="b";sel.dispatchEvent(new w.Event("change"));
  if(w.eval('S.subjects[1].topics.length')!==1)errs.push("no se movió plegado");
  q('[data-open="t1"]').click();if(!q('[data-tn="t1"]'))errs.push("no abre");
  q('[data-fold="t1"]').click();if(q('[data-tn="t1"]'))errs.push("no pliega");
  q('[data-fsub="b"]').click();if(q('[data-tbox="t1"]'))errs.push("carpeta no pliega");
  console.log("plegar errores:",errs);process.exit(errs.length?1:0)},300);
