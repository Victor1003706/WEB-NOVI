"use strict";
// Las cartas viven exclusivamente en NOVI_LETTERS_JSON, NOVI_LETTER_4_APPEND, NOVI_LETTER_7 y NOVI_CHRISTMAS_LETTER (producción).
// No se usa ninguna fecha enviada por el navegador.
const START = "2026-12-14";
const CHRISTMAS_RELEASE = "2026-12-25T05:00:00.000Z"; // Medianoche de Navidad en Perú.
const SCHEDULE = Object.freeze(Array.from({length:10},(_,i)=>"2026-12-"+String(14+i)));
const IDS = Object.freeze(["1","2","2.1","2.2","3","4","5","6","7","8","9","10"]);
function limaDate(now) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone:"America/Lima", year:"numeric", month:"2-digit", day:"2-digit"
  }).formatToParts(now);
  const get = type => parts.find(p=>p.type===type).value;
  return get("year")+"-"+get("month")+"-"+get("day");
}
function makeResponse(letterId, now=new Date(), source=process.env.NOVI_LETTERS_JSON, christmasText=process.env.NOVI_CHRISTMAS_LETTER, letter7=process.env.NOVI_LETTER_7, letter4Append=process.env.NOVI_LETTER_4_APPEND) {
  const date=limaDate(now), openThrough=SCHEDULE.filter(d=>d<=date).length;
  const christmasOpen=now.getTime()>=Date.parse(CHRISTMAS_RELEASE);
  const result={date,openThrough,timezone:"America/Lima",start:START,end:SCHEDULE.at(-1),christmasRelease:CHRISTMAS_RELEASE,christmasOpen};
  if(!letterId) return {status:200,body:result};
  const id=String(letterId);
  if(id==="christmas"){
    if(!christmasOpen)return {status:403,body:{...result,error:"La carta de Navidad todavía no está disponible",release:CHRISTMAS_RELEASE}};
    if(typeof christmasText!=="string"||!christmasText.trim())return {status:503,body:{...result,error:"La carta de Navidad aún no está preparada"}};
    return {status:200,body:{...result,letter:{id,text:christmasText}}};
  }
  if(!IDS.includes(id)) return {status:404,body:{...result,error:"Carta no encontrada"}};
  const chapter=Number(id.split(".")[0]);
  if(chapter>openThrough) return {status:403,body:{...result,error:"Esta carta todavía no está disponible",release:SCHEDULE[chapter-1]}};
  if(id==="7"&&typeof letter7==="string"&&letter7.trim())return {status:200,body:{...result,letter:{id,text:letter7}}};
  try {
    const letters=JSON.parse(source||"{}");
    if(typeof letters[id]!=="string"||!letters[id].trim()) return {status:503,body:{...result,error:"La carta aún no está preparada"}};
    const text=id==="4"&&typeof letter4Append==="string"&&letter4Append.trim()?letters[id].trimEnd()+"\n\n"+letter4Append:letters[id];
    return {status:200,body:{...result,letter:{id,text}}};
  } catch {
    return {status:503,body:{...result,error:"La carta no está disponible en este momento"}};
  }
}
module.exports = function handler(req,res) {
  res.setHeader("Cache-Control","private, no-store, max-age=0");
  res.setHeader("Content-Type","application/json; charset=utf-8");
  if(req.method!=="GET") {res.setHeader("Allow","GET");return res.status(405).json({error:"Método no permitido"});}
  const query=new URL(req.url,"http://localhost").searchParams;
  const result=makeResponse(query.get("letter"));
  return res.status(result.status).json(result.body);
};
// Exportaciones para pruebas locales; Vercel invoca únicamente el handler.
module.exports.makeResponse=makeResponse;
