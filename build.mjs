import {buildSync} from 'esbuild';import fs from 'fs';
const r=buildSync({entryPoints:['src/main.js'],bundle:true,minify:!process.argv.includes('--dev'),format:'esm',write:false,target:'es2022',charset:'utf8'});
const js=r.outputFiles[0].text.replace(/<\/script/g,'<\\/script');
fs.writeFileSync('index.html',fs.readFileSync('src/page.html','utf8').replace('/*JS*/',()=>js));console.log((fs.statSync('index.html').size/1024).toFixed(0)+' KB');
