import { CHOICE_KEY, TEMPLATES } from "./names";
import { TET_RANGES, XMAS_RANGE } from "./season";

/**
 * Inline script for <html data-template="…">. Runs synchronously while the HTML
 * parses, so the template palette is applied before first paint (no flash).
 * Same resolution order as getTemplate() in template-store.ts:
 * ?template= → this visit's pick → NEXT_PUBLIC_TEMPLATE → season by today's date.
 * Client-side changes are kept in sync by <TemplateAttribute>.
 */
export const TEMPLATE_INIT_SCRIPT = `(function(){
var a=${JSON.stringify(TEMPLATES)},ok=function(v){return a.indexOf(v)>=0},t=null;
try{t=new URLSearchParams(location.search).get("template")}catch(e){}
if(!ok(t)){try{t=sessionStorage.getItem(${JSON.stringify(CHOICE_KEY)})}catch(e){}}
if(!ok(t))t=${JSON.stringify(process.env.NEXT_PUBLIC_TEMPLATE ?? "")};
if(!ok(t)){
var n=new Date(),p=function(x){return(x<10?"0":"")+x},md=p(n.getMonth()+1)+"-"+p(n.getDate()),d=n.getFullYear()+"-"+md;
t="default";
if(md>=${JSON.stringify(XMAS_RANGE.from)}&&md<=${JSON.stringify(XMAS_RANGE.to)})t="xmas";
else if(${JSON.stringify(TET_RANGES)}.some(function(r){return d>=r[0]&&d<=r[1]}))t="tet";
}
document.documentElement.dataset.template=t})()`;
