export type PracticeField = {name:string; label:string; type:'numbers'|'number'|'select'; help?:string; min?:number; max?:number; step?:number; options?:{value:string;label:string}[]};
export type Practice = {kind:string; title?:string; description?:string; fields?:PracticeField[]; defaultInputs:Record<string,unknown>; starterCode:string};
export type Exercise = {id:string; type:'choice'|'r'; prompt:string; hint?:string; options?:{id:string;text:string}[]; starterCode?:string};
export type Lesson = {id:string; chapterId:string; title:string; summary:string; content:string; objectives:string[]; revision:number; practice:Practice|null; exercises:Exercise[]; reference?:{label?:string;url?:string}};
export type LessonSummary = Pick<Lesson,'id'|'chapterId'|'title'|'summary'>;
export type Chapter = {id:string; chapter:number; title:string; description:string; lessons:LessonSummary[]; lessonCount:number};
export type Progress = {lessonId:string; revision:number; completed:boolean; exerciseResults:{exerciseId:string;passed:boolean}[]};
export type ProgressOverview = {lessons:Progress[]; completedLessons:number; totalLessons:number};
export type PracticeResult = {console:string; code:string; sessionId:string|null; tables:{title:string;columns:string[];rows:(number|string|null)[][]}[]; plots:{url:string}[]; interactiveUrl?:string};
export type HelpContext = {lessonId?:string; lessonTitle?:string; question?:string; code?:string; error?:string};

export function inputText(inputs:Record<string,unknown>) {
  return Object.fromEntries(Object.entries(inputs).map(([key,value])=>[key,Array.isArray(value) ? value.join(', ') : String(value ?? '')]));
}

export function practiceInputs(fields:PracticeField[], values:Record<string,string>) {
  return Object.fromEntries(fields.map(field=>{
    const raw=(values[field.name]??'').trim();
    if (field.type==='select') {
      if (!field.options?.some(option=>option.value===raw)) throw new Error(`Pilih ${field.label.toLowerCase()}.`);
      return [field.name,raw];
    }
    if (!raw) throw new Error(`${field.label} wajib diisi.`);
    const parts=field.type==='numbers' ? raw.split(/[\s,;]+/).filter(Boolean) : [raw];
    if(!parts.length)throw new Error(`${field.label} harus berisi angka.`);
    const numbers=parts.map(value=>Number(value));
    if (numbers.some(value=>!Number.isFinite(value))) throw new Error(`${field.label} harus berisi angka finite. Gunakan titik untuk desimal.`);
    if (field.type==='numbers' && numbers.length>5000) throw new Error(`${field.label} maksimal 5.000 angka.`);
    if (numbers.some(value=>(field.min!==undefined && value<field.min)||(field.max!==undefined && value>field.max))) throw new Error(`${field.label} di luar batas ${field.min??'−∞'} sampai ${field.max??'∞'}.`);
    return [field.name,field.type==='numbers' ? numbers : numbers[0]];
  }));
}

export function draftKey(uid:string|undefined, scope:string, revision:number|string) {
  return `rwikistat:draft:${encodeURIComponent(uid || 'guest')}:${encodeURIComponent(scope)}:${revision}`;
}

export function restoreDraft<T>(initial:T,saved:unknown):T {
  if(!saved||typeof saved!=='object'||Array.isArray(saved))return initial;
  const source=saved as Record<string,unknown>;
  return Object.fromEntries(Object.entries(initial as Record<string,unknown>).map(([key,fallback])=>{
    const value=source[key];
    if(Array.isArray(fallback))return [key,Array.isArray(value)?value.filter(item=>typeof item==='string'):fallback];
    if(fallback&&typeof fallback==='object')return [key,restoreDraft(fallback,value)];
    return [key,typeof value===typeof fallback?value:fallback];
  })) as T;
}

export function safeReturnPath(value?:string|string[]) {
  const path=Array.isArray(value) ? value[0] : value;
  return path && /^\/(main|Detail)(\/|$)/.test(path) && !path.includes('://') ? path : '/main/Materi';
}

export function cleanContext(value:HelpContext):HelpContext {
  return Object.fromEntries(Object.entries(value).filter(([key,item])=>['lessonId','lessonTitle','question','code','error'].includes(key)&&typeof item==='string'&&item.trim()).map(([key,item])=>[key,item!.trim()]));
}

export function forumCounts(post:{data:{likes?:number;bookmarks?:string[];commentsCount?:number};commentsCount?:number;commentCount?:number}) {
  return {likes:post.data.likes||0,bookmarks:post.data.bookmarks?.length||0,comments:post.commentsCount??post.commentCount??post.data.commentsCount??0};
}
