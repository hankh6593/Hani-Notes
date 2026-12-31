// node build.mjs <thư mục font của @fontsource/be-vietnam-pro> <node_modules có firebase và esbuild> [thư mục web] [--test | --artifact]
// Cấu hình Firebase (không phải bí mật) đọc từ firebase-config.json nếu có.
import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
const dir=path.dirname(new URL(import.meta.url).pathname),r=f=>fs.readFileSync(path.join(dir,f),'utf8'),fd=process.argv[2];
const U={vietnamese:'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB',latin:'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215'};
let css='/* Be Vietnam Pro, Nunito, Patrick Hand, Mali, Lora, Dancing Script: SIL Open Font License 1.1 */';
for(const s in U)css+=`@font-face{font-family:Nunito;font-weight:200 1000;src:url(data:font/woff2;base64,${fs.readFileSync(`${fd}/../../../@fontsource-variable/nunito/files/nunito-${s}-wght-normal.woff2`).toString('base64')}) format("woff2");unicode-range:${U[s]}}`;
for(const w of [400,600,700])for(const s in U)css+=`@font-face{font-family:"Be Vietnam Pro";font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(`${fd}/be-vietnam-pro-${s}-${w}-normal.woff2`).toString('base64')}) format("woff2");unicode-range:${U[s]}}`;
// Phông cho chữ gõ trên trang ghi chú (đều là SIL Open Font License 1.1)
for(const [n,p,w] of [['Patrick Hand','@fontsource/patrick-hand/files/patrick-hand-$-400-normal','400'],['Mali','@fontsource/mali/files/mali-$-500-normal','500'],['Lora','@fontsource-variable/lora/files/lora-$-wght-normal','400 700'],['Dancing Script','@fontsource-variable/dancing-script/files/dancing-script-$-wght-normal','400 700']])for(const s in U)css+=`@font-face{font-family:"${n}";font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(`${fd}/../../../${p.replace('$',s)}.woff2`).toString('base64')}) format("woff2");unicode-range:${U[s]}}`;
const art=process.argv.includes('--artifact'); // bản artifact của Claude: cùng mã nguồn, thay Firebase bằng kho và Claude của artifact
const js=['templates.js','store.js','calendar.js','sub.js','ink.js','hand.js','rich.js','source.js','notes.js','shelf.js','stickers.js','chart.js','flap.js','mind.js','dia.js','notepeek.js','plan.js','planner.js','repeat.js','focus.js','today.js','impact.js','capture.js','links.js','meet.js','audio.js','say.js','pic.js','meettask.js','calpen.js','pdftext.js','read.js','calc.js','eq.js','snap.js','wand.js','paste.js','words.js','contents.js','short.js','vocab.js','knowledge.js','grammar.js','reading.js','games.js','ask.js','sky.js','pin.js','past.js','mail.js','pages.js','find.js','send.js','learn.js','net.js','lookup.js','neon.js',...(art?['claude-adapter.js','claude.js']:[]),'sync.js','main.js'].map(r).join('\n');
const nm=path.resolve(process.argv[3]),test=process.argv.includes('--test'),web=path.resolve(process.argv[4]&&!process.argv[4].startsWith('--')?process.argv[4]:path.join(dir,'..'));
const cf=path.join(dir,'firebase-config.json'),cfg=art?null:test?{apiKey:'demo',projectId:'demo-lich',authDomain:'localhost',appId:'1:1:web:1',recaptcha:'thu',emulator:true,neon:process.env.NEON_TEST}:fs.existsSync(cf)?JSON.parse(fs.readFileSync(cf,'utf8')):null;
const neon=art?JSON.parse(process.env.NEON||'{}'):null; // {project,database}: không để trong repo
// Bo góc từ 9px và độ đậm chữ thành biến để giao diện Chuyên nghiệp (pro.css) chỉnh được cả app một lúc; ở giao diện Dễ thương giá trị không đổi
const skin=c=>c.replace(/border-radius:([^;}]+)/g,(m,v)=>v.includes('(')?m:'border-radius:'+v.replace(/([\d.]+)px/g,(x,n)=>+n<9?x:`calc(${n}px*var(--k))`)).replace(/font-weight:([6-9])00/g,'font-weight:var(--w$1)').replace(/font:([78])00 /g,'font:var(--w$1) ');
new Function('"use strict";{const ART=0,NEON=0,FIREBASE=0;'+js+'}'); // hai file trùng tên hàm thì dừng ở đây, không đóng gói ra bản hỏng
const page=c=>r('index.html').replace('/*CSS*/',()=>css+skin(r('style.css')+r('pin.css')+r('calc.css')+r('net.css'))+r('pro.css')).replace('/*JS*/',()=>'"use strict";{\nconst ART='+art+(art?',NEON='+JSON.stringify(neon):'')+',FIREBASE='+JSON.stringify(c).replaceAll('<','\\u003c')+';\n'+js+'\n}');

const META='<meta name="claude:search" content="Ứng dụng lịch, việc cần làm và ghi chú bằng tiếng Việt, màu xanh mint. Có trang Hôm nay, lịch kéo thả, bảng dự án, sổ ghi chú gõ và viết tay, đọc PDF và EPUB, thành tích, link, ghi nhanh và nghe cuộc họp. Claude trong trang giúp xếp lịch, dịch từ, tóm tắt ghi chú. Productivity planner, calendar, to-do, notebook.">';
fs.mkdirSync(web+'/lib',{recursive:true});fs.writeFileSync(web+'/index.html',art?page(cfg).replace('</title>','</title>'+META):page(cfg));
if(!art)for(const f of ['manifest.webmanifest','sw.js','icon-192.png','icon-512.png'])fs.copyFileSync(path.join(dir,'web',f),`${web}/${f}`);
const {build}=createRequire(nm+'/')('esbuild');
if(!art)await build({entryPoints:[path.join(dir,'firebase-adapter.js')],bundle:true,minify:true,format:'iife',target:'es2021',outfile:web+'/firebase.js',nodePaths:[nm],define:{TEST:String(test)},legalComments:'none'});

await build({entryPoints:[path.join(dir,'epub-lib.js')],bundle:true,minify:true,format:'iife',target:'es2021',outfile:web+'/lib/epub.js',nodePaths:[nm],legalComments:'none'});
const pj=nm+'/pdfjs-dist';for(const f of ['pdf.min.mjs','pdf.worker.min.mjs'])fs.copyFileSync(`${pj}/legacy/build/${f}`,`${web}/lib/${art?f.replace('.mjs','.js'):f}`);
// Bản cho trình duyệt đời cũ: cùng PDF.js, hạ cú pháp và thêm phần bù; chỉ tải khi trình duyệt thiếu tính năng
for(const [f,o] of [['pdf','old-pdf'],['pdf.worker','old-worker']])await build({stdin:{contents:`import './old-lib.js';export * from ${JSON.stringify(`${pj}/legacy/build/${f}.mjs`)};`,resolveDir:dir},bundle:true,minify:true,format:'esm',target:'chrome80',outfile:`${web}/lib/${o}${art?'.js':'.mjs'}`,nodePaths:[nm],legalComments:'none',logLevel:'error'});
for(const d of [...(art?[]:['cmaps']),'standard_fonts','wasm'])fs.cpSync(`${pj}/${d}`,`${web}/lib/${d}`,{recursive:true});
fs.writeFileSync(web+'/lib/LICENSES.txt','PDF.js (Mozilla): Apache License 2.0, https://github.com/mozilla/pdf.js\nJSZip: MIT, https://stuk.github.io/jszip/\nDOMPurify: Apache License 2.0 hoặc MPL 2.0, https://github.com/cure53/DOMPurify\ncore-js: MIT, https://github.com/zloirock/core-js\n');
