export type ForumPost={id:string;data:{uid:string;title:string;topics:string;deleting?:boolean;cleanupNotice?:string;createdAt?:{_seconds?:number;seconds?:number};likes:number;likedBy?:string[];bookmarks:string[];commentsCount?:number;images:string[]};user:{uid:string;displayName:string;photoURL?:string;verified?:boolean};commentsCount?:number;commentCount?:number};
export type ForumComment={id:string;data:{text:string;uid:string;createdAt?:{_seconds?:number;seconds?:number}};user:{displayName:string;photoURL?:string}};
export function dateLabel(timestamp?:{_seconds?:number;seconds?:number}|string){
  if(!timestamp)return '';const value=typeof timestamp==='string'?new Date(timestamp):new Date((timestamp._seconds??timestamp.seconds??0)*1000);
  return Number.isNaN(value.getTime())?'':value.toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'});
}
