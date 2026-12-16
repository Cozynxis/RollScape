import tracks from 'virtual:level-music';
export const musicTracks=tracks;
export function musicUrl(name:string|undefined,base:string):string|undefined{return name&&tracks.includes(name)?new URL('music/'+encodeURIComponent(name),base).href:undefined;}
