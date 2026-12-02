'use strict';
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');for(const dir of ['app','src','test','scripts'])for(const file of fs.readdirSync(dir)){const p=path.join(dir,file);if(/\.(cjs|js)$/.test(p))execFileSync(process.execPath,['--check',p],{stdio:'inherit'});if(file.endsWith('.json'))JSON.parse(fs.readFileSync(p));}const p=require('../package.json'),l=require('../package-lock.json');if(p.version!==l.version||p.version!==l.packages[''].version)throw Error('Version mismatch');console.log('Syntax and version checks passed');

