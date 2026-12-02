const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
(async()=>{const b=await chromium.launch();fs.mkdirSync('frames',{recursive:true});
for(const f of fs.readdirSync('.').filter(f=>f.endsWith('.html'))){const n=f.replace('.html','');
const p=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});await p.goto('file://'+path.resolve(f));
await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(200);
await p.screenshot({path:'frames/'+n+'.png',omitBackground:n.startsWith('ov-')});await p.close();}await b.close();})();
