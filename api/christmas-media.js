"use strict";
const fs = require("node:fs");
const path = require("node:path");
const {makeResponse} = require("./adventure.js");
const ASSETS = Object.freeze({
  audio:{filename:"christmas.m4a",type:"audio/mp4"},
  photo:{filename:"christmas-photo.webp",type:"image/webp"}
});
function parseRange(value,size){
  const match=/^bytes=(\d*)-(\d*)$/.exec(value||"");
  if(!match||!match[1]&&!match[2])return null;
  let first,last;
  if(!match[1]){const count=Number(match[2]);if(!Number.isSafeInteger(count)||count<=0)return null;first=Math.max(0,size-count);last=size-1;}
  else {first=Number(match[1]);last=match[2]?Math.min(size-1,Number(match[2])):size-1;}
  return Number.isSafeInteger(first)&&Number.isSafeInteger(last)&&first>=0&&first<size&&last>=first?{first,last}:null;
}
module.exports = function handler(req,res){
  res.setHeader("Cache-Control","private, no-store, max-age=0");
  res.setHeader("X-Content-Type-Options","nosniff");
  if(req.method!=="GET"&&req.method!=="HEAD"){res.setHeader("Allow","GET, HEAD");return res.status(405).end();}
  const kind=new URL(req.url,"http://localhost").searchParams.get("kind");
  if(!Object.hasOwn(ASSETS,kind))return res.status(404).end();
  if(!makeResponse(null).body.christmasOpen)return res.status(403).json({error:"Esta sorpresa de Navidad aún no está disponible"});
  try{
    const {filename,type}=ASSETS[kind];
    const bytes=fs.readFileSync(path.join(process.cwd(),"private",filename));
    res.setHeader("Content-Type",type);res.setHeader("Content-Disposition","inline");
    res.setHeader("Accept-Ranges","bytes");
    let body=bytes,status=200;
    if(req.headers.range){
      const range=parseRange(req.headers.range,bytes.length);
      if(!range){res.setHeader("Content-Range","bytes */"+bytes.length);return res.status(416).end();}
      const {first,last}=range;body=bytes.subarray(first,last+1);status=206;
      res.setHeader("Content-Range","bytes "+first+"-"+last+"/"+bytes.length);
    }
    res.setHeader("Content-Length",body.length);
    res.status(status);
    return res.end(req.method==="HEAD"?undefined:body);
  }catch{return res.status(503).json({error:"No se pudo cargar el regalo"});}
};
module.exports.parseRange=parseRange;
