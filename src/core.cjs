'use strict';
const D=require('./design.json');
const modes=['hidden','mini','advanced'];
const seed=[['microsoft','PowerToys','Windows utilities for productivity and customization.'],['papers-we-love','papers-we-love','A community of computer science papers and discussion.'],['fatedier','frp','A reverse proxy for exposing local services.'],['BurntSushi','ripgrep','A fast, recursive command-line search tool.'],['sharkdp','bat','A command-line file viewer with syntax highlighting.'],['jqlang','jq','A command-line JSON processor.'],['junegunn','fzf','A general-purpose command-line fuzzy finder.'],['neovim','neovim','An extensible text editor.']].map(([owner,name,description])=>({owner,name,description,stars:null,url:'https://github.com/'+owner+'/'+name,avatar:null}));
function bounds(area,mode,scale=1){const d=D[mode];if(!d)throw Error('Invalid mode');const width=Math.min(d.width,Math.max(1,Math.floor(area.width))),height=Math.min(Math.ceil(d.height*(mode==='advanced'?scale:1)),Math.max(1,Math.floor(area.height)));return {x:Math.round(area.x+(area.width-width)/2),y:Math.round(area.y),width,height};}
function safeRepo(r){if(!r||typeof r.owner!=='string'||typeof r.name!=='string'||!/^[-A-Za-z0-9_.]+$/.test(r.owner)||!/^[-A-Za-z0-9_.]+$/.test(r.name)||['.','..'].includes(r.owner)||['.','..'].includes(r.name))return null;const url='https://github.com/'+r.owner+'/'+r.name;let avatar=null;try{const a=new URL(r.avatar);if(a.origin==='https://avatars.githubusercontent.com'&&!a.username&&!a.password)avatar=a.href;}catch{}return {owner:r.owner,name:r.name,description:typeof r.description==='string'?r.description.slice(0,600):'',stars:Number.isSafeInteger(r.stars)&&r.stars>=0?r.stars:null,url,avatar};}
function normalize(items){const map=new Map();for(const item of Array.isArray(items)?items:[]){const r=safeRepo(item);if(r)map.set(r.url.toLowerCase(),r);}return [...map.values()].slice(0,100);}
function fromApi(items){return normalize((Array.isArray(items)?items:[]).map(r=>({owner:r?.owner?.login,name:r?.name,description:r?.description,stars:r?.stargazers_count,avatar:r?.owner?.avatar_url})));}
function page(items,index,count){if(!items.length)return [];return Array.from({length:Math.min(count,items.length)},(_,i)=>items[((index+i)%items.length+items.length)%items.length]);}
function nextIndex(index,count,length){return length?((index+count)%length+length)%length:0;}
function shouldRotate(mode,paused,interacting){return mode!=='advanced'&&!paused&&!interacting;}
module.exports={D,modes,seed,bounds,safeRepo,normalize,fromApi,page,nextIndex,shouldRotate};

