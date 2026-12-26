'use strict';
const fs=require('node:fs'), path=require('node:path');
const out=process.argv[2]||'school-jrpg-test.html';
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const html=read('index.html')
 .replace('<link rel="stylesheet" href="style-noir.css">','<style>\n'+read('style-noir.css').replace(/<\\/style/gi,'<\\\\/style')+'\n</style>')
 .replace(/<script src="(game|ui)\.js"><\/script>/g,(_,name)=>'<script>\n'+read(name+'.js').replace(/<\/script/gi,'<\\/script')+'\n</script>');
fs.writeFileSync(out,html);
console.log(out);
