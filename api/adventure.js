"use strict";
// Las cartas viven exclusivamente en NOVI_LETTERS_JSON (entorno de producción).
// No se usa ninguna fecha enviada por el navegador.
const START = "2026-12-14";
const SCHEDULE = Object.freeze(Array.from({length:10},(_,i)=>"2026-12-"+String(14+i)));
const IDS = Object.freeze(["1","2","2.1","2.2","3","4","5","6","7","8","9","10"]);
function limaDate(now) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone:"America/Lima", year:"numeric", month:"2-digit", day:"2-digit"
  }).formatToParts(now);
  const get = type => parts.find(p=>p.type===type).value;
  return get("year")+"-"+get("month")+"-"+get("day");
}
function makeResponse(letterId, now=new Date(), source=process.env.NOVI_LETTERS_JSON) {
  const date=limaDate(now), openThrough=SCHEDULE.filter(d=>d<=date).length;
  const result={date,openThrough,timezone:"America/Lima",start:START,end:SCHEDULE.at(-1)};
  if(!letterId) return {status:200,body:result};
  const id=String(letterId);
  if(!IDS.includes(id)) return {status:404,body:{...result,error:"Carta no encontrada"}};
  const chapter=Number(id.split(".")[0]);
  if(chapter>openThrough) return {status:403,body:{...result,error:"Esta carta todavía no está disponible",release:SCHEDULE[chapter-1]}};
  try {
    const letters=JSON.parse(source||"{}");
    if(typeof letters[id]!=="string"||!letters[id].trim()) return {status:503,body:{...result,error:"La carta aún no está preparada"}};
    return {status:200,body:{...result,letter:{id,text:letters[id]}}};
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
