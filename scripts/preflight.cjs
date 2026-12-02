'use strict';
const {spawnSync}=require('node:child_process'),fs=require('node:fs');if(process.versions.node!==fs.readFileSync('.node-version','utf8').trim())throw Error('Use pinned Node version');const npm=process.platform==='win32'?'npm.cmd':'npm';for(const args of [['test'],['run','check'],['run','smoke']]){const linux=process.platform==='linux'&&args[1]==='smoke';const r=spawnSync(linux?'xvfb-run':npm,linux?['-a',npm,...args,'--','--no-sandbox']:args,{stdio:'inherit',shell:process.platform==='win32'});if(r.status!==0)process.exit(r.status||1);}

