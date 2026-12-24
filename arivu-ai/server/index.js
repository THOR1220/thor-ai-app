import express from 'express';
import cors from 'cors';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import { GoogleGenAI } from '@google/genai';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
const app=express();app.use(cors({origin:true}));app.use(express.json({limit:'1mb'}));
app.use('/api/',rateLimit({windowMs:60000,limit:20,standardHeaders:true,legacyHeaders:false}));
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:100*1024*1024,files:1}});
const ai=process.env.GEMINI_API_KEY?new GoogleGenAI({apiKey:process.env.GEMINI_API_KEY}):null;
app.get('/api/status',(req,res)=>res.json({ok:true,service:'அறிவு AI',aiReady:!!ai}));
app.post('/api/chat',upload.single('file'),async(req,res)=>{
 if(!ai)return res.status(503).json({error:'Google AI சேவை அமைக்கப்படவில்லை.'});
 const question=String(req.body.question||'இந்த உள்ளடக்கத்தை ஆய்வு செய்து எளிய தமிழில் விளக்கவும்.').slice(0,12000);let tmp=null;
 try{
  const parts=[{text:question+'\n\nஎப்போதும் எளிய இயல்பான தமிழில் மட்டும் பதிலளி. பயனரை அப்பா என்று மரியாதையுடன் அழை. உண்மை, தவறு, உறுதிப்படுத்த முடியாத தகவல் ஆகியவற்றைத் தெளிவாக வேறுபடுத்து. வீடியோ அல்லது படத்தில் உள்ள கூற்றுகளை ஆதாரங்களுடன் சரிபார். ஆதாரம் இல்லாமல் உறுதியான முடிவு கூறாதே. ஆங்கிலச் சொற்களைத் தவிர்த்து தேவையானால் தமிழில் பொருள் கூறு.'}];
  if(req.file){tmp=path.join(os.tmpdir(),'arivu-'+Date.now()+'-'+req.file.originalname.replace(/[^a-zA-Z0-9._-]/g,'_'));await fs.writeFile(tmp,req.file.buffer);const f=await ai.files.upload({file:tmp,config:{mimeType:req.file.mimetype,displayName:req.file.originalname}});parts.push({fileData:{fileUri:f.uri,mimeType:f.mimeType||req.file.mimetype}});}
  const result=await ai.models.generateContent({model:process.env.GEMINI_MODEL||'gemini-2.5-flash',contents:[{role:'user',parts}],config:{tools:[{googleSearch:{}}],temperature:0.35}});
  const chunks=result.candidates?.[0]?.groundingMetadata?.groundingChunks||[];res.json({answer:result.text||'பதில் உருவாக்க முடியவில்லை.',sources:chunks.map(x=>x.web?.uri).filter(Boolean).slice(0,8)});
 }catch(e){console.error('ARIVU AI error',e);res.status(502).json({error:'தற்போது ஆய்வு செய்ய முடியவில்லை. பின்னர் முயற்சிக்கவும்.'});}
 finally{if(tmp)await fs.unlink(tmp).catch(()=>{});}
});
app.listen(Number(process.env.PORT||8080),'0.0.0.0',()=>console.log('ARIVU AI server running'));
